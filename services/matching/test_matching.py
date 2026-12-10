"""Tests unitaires pour le microservice de matching FiereLink (M2)."""

from fastapi.testclient import TestClient

from main import app

client = TestClient(app)


def _sample_shifts() -> list[dict]:
    return [
        {
            "id": "shift-1",
            "title": "Guichet entrée & remise des badges",
            "zone": "Zone Entrée",
            "time_slot": "samedi_matin",
            "required_skill": "accueil_badges",
            "spots_total": 4,
            "spots_remaining": 4,
            "public_facing": True,
            "tags": ["accueil", "public"],
        },
        {
            "id": "shift-2",
            "title": "Buvette centrale Vezzani",
            "zone": "Place du village",
            "time_slot": "samedi_aprem",
            "required_skill": "bar_buvette",
            "spots_total": 4,
            "spots_remaining": 2,
            "public_facing": True,
            "tags": ["convivialite", "boissons"],
        },
        {
            "id": "shift-3",
            "title": "Montage barnums & stands artisans",
            "zone": "Zone Padula",
            "time_slot": "vendredi_soir",
            "required_skill": "montage_barnums",
            "spots_total": 5,
            "spots_remaining": 1,
            "public_facing": False,
            "tags": ["logistique", "foret"],
        },
        {
            "id": "shift-4",
            "title": "Parking & filtrage véhicules",
            "zone": "Entrée village",
            "time_slot": "dimanche_matin",
            "required_skill": "parking_securite",
            "spots_total": 4,
            "spots_remaining": 0,
            "public_facing": True,
            "tags": ["circulation"],
        },
        {
            "id": "shift-5",
            "title": "Aide restauration & produits corses",
            "zone": "Espace Gastronomie",
            "time_slot": "dimanche_aprem",
            "required_skill": "cuisine",
            "spots_total": 4,
            "spots_remaining": 3,
            "public_facing": False,
            "tags": ["gastronomie", "terroir"],
        },
    ]


def test_health():
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json() == {"status": "ok", "service": "matching"}


def test_match_excludes_unavailable_and_full_shifts():
    payload = {
        "profile": {
            "first_name": "Ghjulia",
            "age": 24,
            "skills": ["accueil_badges", "parking_securite", "cuisine"],
            "availabilities": ["samedi_matin", "dimanche_matin"],
            "interests": [],
            "languages": ["fr"],
        },
        "shifts": _sample_shifts(),
    }
    res = client.post("/match", json=payload)
    assert res.status_code == 200
    data = res.json()
    ids = [m["shift_id"] for m in data["top_matches"]]
    # shift-4 (dimanche_matin) a 0 place restante -> exclu
    # shift-2, shift-3, shift-5 -> créneaux non disponibles -> exclus
    assert ids == ["shift-1"]
    assert data["top_matches"][0]["score"] == 80  # 45 (skill) + 35 (4/4 spots)


def test_match_scoring_and_top3_sorting():
    payload = {
        "profile": {
            "first_name": "Matteo",
            "age": 21,
            "skills": ["bar_buvette", "cuisine"],
            "availabilities": ["vendredi_soir", "samedi_matin", "samedi_aprem", "dimanche_aprem"],
            "interests": ["terroir"],
            "languages": ["fr", "co"],
        },
        "shifts": _sample_shifts(),
    }
    res = client.post("/match", json=payload)
    assert res.status_code == 200
    top = res.json()["top_matches"]
    assert len(top) == 3

    # shift-2: skill bar_buvette (+45) + urgency round(35*2/4)=18 + public_facing & 'co' (+20) = 83
    # shift-5: skill cuisine (+45) + urgency round(35*3/4)=26 + tag 'terroir' (+20) = 91
    # shift-1: no skill (0) + urgency 35 + public_facing & 'co' (+20) = 55
    # shift-3: no skill (0) + urgency round(35*1/5)=7 + no affinity (0) = 7 -> 4e, exclu du top 3
    assert [m["shift_id"] for m in top] == ["shift-5", "shift-2", "shift-1"]
    assert [m["score"] for m in top] == [91, 83, 55]

    for item in top:
        assert item["match_reason"]
        assert item["match_reason"].endswith(".")


def test_match_reason_mentions_expected_criteria():
    payload = {
        "profile": {
            "first_name": "Dumè",
            "age": 30,
            "skills": ["accueil_badges"],
            "availabilities": ["samedi_matin"],
            "languages": ["fr", "co"],
        },
        "shifts": [_sample_shifts()[0]],
    }
    res = client.post("/match", json=payload)
    assert res.status_code == 200
    match = res.json()["top_matches"][0]
    assert match["score"] == 100
    reason = match["match_reason"].lower()
    assert "samedi matin" in reason
    assert "accueil" in reason
    assert "prioritaire" in reason


def test_underage_volunteer_is_rejected():
    payload = {
        "profile": {
            "first_name": "Lisandru",
            "age": 17,
            "skills": ["animation"],
            "availabilities": ["samedi_matin"],
        },
        "shifts": _sample_shifts(),
    }
    res = client.post("/match", json=payload)
    assert res.status_code == 422


def test_adult_volunteer_succeeds():
    payload = {
        "profile": {
            "first_name": "Lisandru",
            "age": 18,
            "skills": ["accueil_badges"],
            "availabilities": ["samedi_matin"],
        },
        "shifts": _sample_shifts(),
    }
    res = client.post("/match", json=payload)
    assert res.status_code == 200
    assert len(res.json()["top_matches"]) == 1


def test_parite_avec_le_repli_typescript():
    """Mêmes cas et mêmes scores que le repli TypeScript (apps/api/src/modules/volunteers/service.test.ts)."""
    import json
    from pathlib import Path

    data = json.loads((Path(__file__).parent / "parity_cases.json").read_text(encoding="utf-8"))
    for case in data["cases"]:
        payload = {
            "profile": {"first_name": "Test", "age": 30, **case["profile"]},
            "shifts": data["shifts"],
        }
        response = client.post("/match", json=payload)
        assert response.status_code == 200, case["name"]
        got = [{"shift_id": m["shift_id"], "score": m["score"]} for m in response.json()["top_matches"]]
        assert got == case["expected"], case["name"]

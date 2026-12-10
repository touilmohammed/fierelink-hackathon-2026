"""Microservice FastAPI de matching bénévoles ↔ créneaux pour FiereLink (Bloc M2)."""

from __future__ import annotations

from typing import Literal

from fastapi import FastAPI
from pydantic import BaseModel, ConfigDict, Field

SkillType = Literal[
    "accueil_badges",
    "bar_buvette",
    "cuisine",
    "montage_barnums",
    "parking_securite",
    "animation",
]

TimeSlotType = Literal[
    "vendredi_soir",
    "samedi_matin",
    "samedi_aprem",
    "dimanche_matin",
    "dimanche_aprem",
]

LanguageType = Literal["fr", "co", "en", "it"]

TIME_SLOT_LABELS: dict[str, str] = {
    "vendredi_soir": "vendredi soir",
    "samedi_matin": "samedi matin",
    "samedi_aprem": "samedi après-midi",
    "dimanche_matin": "dimanche matin",
    "dimanche_aprem": "dimanche après-midi",
}

SKILL_REASON_PHRASES: dict[str, str] = {
    "accueil_badges": "l'accueil et la remise des badges",
    "bar_buvette": "le bar et la buvette",
    "cuisine": "la cuisine et la restauration",
    "montage_barnums": "le montage des barnums",
    "parking_securite": "le parking et la sécurité",
    "animation": "l'animation",
}


class VolunteerProfileInput(BaseModel):
    model_config = ConfigDict(extra="ignore")

    fair_id: str | None = None
    first_name: str = Field(min_length=2)
    age: int = Field(ge=18, le=99)
    skills: list[SkillType] = Field(min_length=1)
    availabilities: list[TimeSlotType] = Field(min_length=1)
    interests: list[str] = Field(default_factory=list)
    languages: list[LanguageType] = Field(default_factory=lambda: ["fr"])


class ShiftInput(BaseModel):
    model_config = ConfigDict(extra="ignore")

    id: str
    title: str
    zone: str
    time_slot: TimeSlotType
    required_skill: SkillType
    spots_total: int = Field(gt=0)
    spots_remaining: int = Field(ge=0)
    public_facing: bool = False
    tags: list[str] = Field(default_factory=list)


class MatchRequest(BaseModel):
    profile: VolunteerProfileInput
    shifts: list[ShiftInput]


class ShiftMatchItem(BaseModel):
    shift_id: str
    shift: ShiftInput
    score: int = Field(ge=0, le=100)
    match_reason: str


class MatchResponse(BaseModel):
    top_matches: list[ShiftMatchItem]


def _build_match_reason(
    shift: ShiftInput,
    has_skill: bool,
    urgency_pts: int,
    language_bonus: bool,
    interest_bonus: bool,
) -> str:
    slot_label = TIME_SLOT_LABELS.get(shift.time_slot, shift.time_slot)
    clauses: list[str] = [f"Tu es disponible {slot_label}"]

    if has_skill:
        skill_phrase = SKILL_REASON_PHRASES.get(shift.required_skill, shift.required_skill)
        clauses.append(f"tu maîtrises {skill_phrase}")

    if language_bonus:
        clauses.append("ton atout en langues est précieux face au public")
    elif interest_bonus:
        clauses.append("la mission correspond à tes centres d'intérêt")

    if urgency_pts >= 20:
        clauses.append("ce poste est prioritaire")
    elif urgency_pts > 0 and len(clauses) == 1:
        clauses.append("des places restent à pourvoir sur ce créneau")

    if len(clauses) == 1:
        return f"{clauses[0]}."
    if len(clauses) == 2:
        return f"{clauses[0]} et {clauses[1]}."
    return f"{', '.join(clauses[:-1])} et {clauses[-1]}."


def urgency_points(spots_remaining: int, spots_total: int) -> int:
    """Points d'urgence (0 à 35) = 35 × restantes / totales, arrondi au plus proche (0,5 vers le haut).

    Calcul en entiers, identique au repli TypeScript (urgencyPoints dans apps/api) : round() de Python
    arrondit 24,5 à 24 (arrondi bancaire) alors que Math.round de JavaScript donne 25.
    """
    if spots_total <= 0:
        return 0
    remaining = min(spots_total, max(0, spots_remaining))
    return (70 * remaining + spots_total) // (2 * spots_total)


def score_shift(profile: VolunteerProfileInput, shift: ShiftInput) -> ShiftMatchItem | None:
    """Calcule le score de compatibilité sur 100 points ou exclut le créneau (None)."""
    # 1. Filtre bloquant : créneau indisponible ou complet
    if shift.time_slot not in profile.availabilities or shift.spots_remaining <= 0:
        return None

    score = 0

    # 2. Compétence exacte (+45 pts)
    has_skill = shift.required_skill in profile.skills
    if has_skill:
        score += 45

    # 3. Urgence du poste (jusqu'à +35 pts)
    urgency_pts = urgency_points(shift.spots_remaining, shift.spots_total)
    score += urgency_pts

    # 4. Affinité / Langues (+20 pts)
    speaks_bonus_lang = shift.public_facing and any(lang in ("co", "en") for lang in profile.languages)
    profile_interests = {item.strip().lower() for item in profile.interests if item.strip()}
    shift_tags = {tag.strip().lower() for tag in shift.tags if tag.strip()}
    has_interest_match = bool(profile_interests & shift_tags)

    if speaks_bonus_lang or has_interest_match:
        score += 20

    score = min(100, score)
    reason = _build_match_reason(
        shift=shift,
        has_skill=has_skill,
        urgency_pts=urgency_pts,
        language_bonus=speaks_bonus_lang,
        interest_bonus=has_interest_match,
    )

    return ShiftMatchItem(
        shift_id=shift.id,
        shift=shift,
        score=score,
        match_reason=reason,
    )


def compute_top_matches(profile: VolunteerProfileInput, shifts: list[ShiftInput], limit: int = 3) -> list[ShiftMatchItem]:
    scored = [item for shift in shifts if (item := score_shift(profile, shift)) is not None]
    scored.sort(
        key=lambda item: (
            -item.score,
            -(item.shift.spots_remaining / item.shift.spots_total),
            item.shift.id,
        )
    )
    return scored[:limit]


app = FastAPI(title="FiereLink Matching Service", version="0.1.0")


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok", "service": "matching"}


@app.post("/match", response_model=MatchResponse)
def match(payload: MatchRequest) -> MatchResponse:
    top_matches = compute_top_matches(payload.profile, payload.shifts, limit=3)
    return MatchResponse(top_matches=top_matches)

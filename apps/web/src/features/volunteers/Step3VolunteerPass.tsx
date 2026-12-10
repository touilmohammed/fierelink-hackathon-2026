/**
 * Écran 3 (M2) — Pass Bénévole officiel consultable hors-ligne (localStorage)
 * avec aperçu de la carte M3 et consignes terrain.
 */
import {
  VOLUNTEER_SKILL_LABELS,
  VOLUNTEER_TIME_SLOT_LABELS,
  type VolunteerPass,
} from "@fierelink/shared";
import { useMemo } from "react";
import { FairMapView } from "../../components/FairMapView";
import { loadDemoFair } from "../../demoFair";
import { directionsUrl } from "../../lib";

interface Props {
  pass: VolunteerPass;
  onOpenMap: (siteId?: string) => void;
  onReset: () => void;
}

export function Step3VolunteerPass({ pass, onOpenMap, onReset }: Props) {
  const { volunteer, assignment, shift } = pass;
  const fair = useMemo(loadDemoFair, []);
  const site = fair.sites.find((s) => s.id === shift.siteId) ?? fair.sites[0];
  const siteStands = fair.stands.filter((s) => s.siteId === site.id);

  return (
    <div className="volunteer-form">
      <div className="offline-pill">📴 Pass enregistré hors-ligne sur cet appareil</div>

      <article className="card pass-card" style={{ margin: 0 }}>
        <div className="pass-banner">
          <div>
            <div className="muted small">Pass Bénévole · {fair.name}</div>
            <h2 style={{ margin: "0.15rem 0 0" }}>{volunteer.firstName}</h2>
          </div>
          <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}>
            <span className="score-badge">Bénévole Confirmé</span>
          </div>
        </div>

        <div className="pass-meta">
          <div className="match-head">
            <span className="slot-badge">{VOLUNTEER_TIME_SLOT_LABELS[shift.timeSlot]}</span>
            <span className="muted small">Compatibilité : {assignment.matchScore} %</span>
          </div>
          <h3 style={{ margin: "0.2rem 0 0" }}>{shift.title}</h3>
          <div>📍 <strong>{shift.zone}</strong></div>
          <div className="muted small">Rôle : {VOLUNTEER_SKILL_LABELS[shift.requiredSkill]}</div>
        </div>

        {shift.instructions && (
          <div className="demo">
            <strong>📋 Consignes terrain :</strong> {shift.instructions}
          </div>
        )}

        <div className="pass-map-preview" aria-label="Aperçu du plan de la foire">
          <FairMapView
            site={site}
            siteStands={siteStands}
            stands={siteStands}
            zones={fair.zones.filter((z) => z.siteId === site.id)}
            categories={fair.categories}
            pois={[]}
            lang="fr"
            selectedId={null}
            onSelect={() => {}}
          />
        </div>

        <div className="actions">
          <button
            type="button"
            className="btn-primary"
            onClick={() => onOpenMap(shift.siteId ?? site.id)}
          >
            🗺️ Ouvrir le plan complet (M3)
          </button>
          {typeof shift.lat === "number" && typeof shift.lng === "number" && (
            <a
              className="btn-secondary"
              style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", textDecoration: "none" }}
              href={directionsUrl({ lat: shift.lat, lng: shift.lng })}
              target="_blank"
              rel="noreferrer"
            >
              🧭 Itinéraire GPS
            </a>
          )}
        </div>

        <div className="muted small" style={{ wordBreak: "break-all" }}>
          Code pass : <code>{pass.accessToken}</code>
        </div>
      </article>

      <button type="button" className="btn-ghost" onClick={onReset}>
        Nouvelle inscription (démo)
      </button>
    </div>
  );
}

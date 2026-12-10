/**
 * Écran 3 (M2) — Pass Bénévole officiel consultable hors-ligne (localStorage)
 * avec aperçu de la carte M3 et consignes terrain.
 */
import type { Lang, VolunteerPass } from "@fierelink/shared";
import { useMemo } from "react";
import { FairMapView } from "../../components/FairMapView";
import { demoKeyForVolunteerFair, loadDemoFair } from "../../demoFair";
import { directionsUrl } from "../../lib";
import { SKILL_LABELS, VOL, slotLabel } from "./i18n";

interface Props {
  pass: VolunteerPass;
  lang: Lang;
  onOpenMap: (siteId?: string) => void;
  onReset: () => void;
}

export function Step3VolunteerPass({ pass, lang, onOpenMap, onReset }: Props) {
  const t = VOL[lang];
  const { volunteer, assignment, shift } = pass;
  const fair = useMemo(() => loadDemoFair(demoKeyForVolunteerFair(shift.fairId)), [shift.fairId]);
  const site = fair.sites.find((s) => s.id === shift.siteId) ?? fair.sites[0];
  const siteStands = fair.stands.filter((s) => s.siteId === site.id);

  return (
    <div className="volunteer-form">
      <div className="offline-pill">{t.passSaved}</div>

      <article className="card pass-card" style={{ margin: 0 }}>
        <div className="pass-banner">
          <div>
            <div className="muted small">{t.passOf} · {fair.name}</div>
            <h2 style={{ margin: "0.15rem 0 0" }}>{volunteer.firstName}</h2>
          </div>
          <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}>
            <span className="score-badge">{t.confirmed}</span>
          </div>
        </div>

        <div className="pass-meta">
          <div className="match-head">
            <span className="slot-badge">{slotLabel(shift.timeSlot, lang)}</span>
            <span className="muted small">{t.compat(assignment.matchScore)}</span>
          </div>
          <h3 style={{ margin: "0.2rem 0 0" }}>{shift.title}</h3>
          <div>📍 <strong>{shift.zone}</strong></div>
          <div className="muted small">{t.role} : {SKILL_LABELS[shift.requiredSkill][lang]}</div>
        </div>

        {shift.instructions && (
          <div className="demo">
            <strong>{t.instructions}</strong> {shift.instructions}
          </div>
        )}

        <div className="pass-map-preview" aria-label={t.mapPreview}>
          <FairMapView
            site={site}
            siteStands={siteStands}
            stands={siteStands}
            zones={fair.zones.filter((z) => z.siteId === site.id)}
            categories={fair.categories}
            pois={[]}
            lang={lang}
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
            {t.openMap}
          </button>
          {typeof shift.lat === "number" && typeof shift.lng === "number" && (
            <a
              className="btn-secondary"
              style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", textDecoration: "none" }}
              href={directionsUrl({ lat: shift.lat, lng: shift.lng })}
              target="_blank"
              rel="noreferrer"
            >
              {t.directions}
            </a>
          )}
        </div>

        <div className="muted small" style={{ wordBreak: "break-all" }}>
          {t.passCode} : <code>{pass.accessToken}</code>
        </div>
      </article>

      <button type="button" className="btn-ghost" onClick={onReset}>
        {t.newSignup}
      </button>
    </div>
  );
}

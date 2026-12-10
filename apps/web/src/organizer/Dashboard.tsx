/**
 * Tableau de bord : la foire ouverte en grand, les chiffres clés, les foires à venir sur le territoire
 * et les alertes du site. Chaque chiffre vient des données de l'application (rien d'inventé) :
 * la fréquentation n'est pas mesurée, on affiche le public potentiel estimé (hébergements touristiques).
 */
import { planningTotals, type FairSite, type Lang, type TouristIndex, type VolunteerPlanning } from "@fierelink/shared";
import { fairDates } from "../communication";
import type { DemoFair } from "../demoFair";
import { ORG } from "../i18n";
import type { CheckItem } from "../logistics";
import { daysUntil, fairStatus } from "./checks";
import { SHELL } from "./shellI18n";
import { TerritoryMap } from "./TerritoryMap";
import { Icon, NavCard } from "../components/Icon";

export type Section = "dashboard" | "map" | "fairs" | "team";

interface Props {
  fair: DemoFair;
  fairs: DemoFair[];
  site: FairSite;
  planning: { data?: VolunteerPlanning; error?: unknown };
  checks: CheckItem[];
  tourist: TouristIndex | null;
  now: Date;
  lang: Lang;
  onSection: (s: Section) => void;
  onOpenFair: (f: DemoFair) => void;
}

export function Dashboard({ fair, fairs, site, planning, checks, tourist, now, lang, onSection, onOpenFair }: Props) {
  const s = SHELL[lang];
  const t = ORG[lang];
  const staff = planning.data ? planningTotals(planning.data.rows) : null;
  const warn = checks.filter((c) => c.level === "warn");
  const upcoming = fairs.filter((f) => fairStatus(f.startDate, f.endDate, now) !== "past");
  const days = daysUntil(fair.startDate, fair.endDate, now);
  const nf = new Intl.NumberFormat(lang === "en" ? "en-GB" : "fr-FR");

  return (
    <div className="section-scroll dash stagger">
      <div>
        <h2 className="page-title">{s.navDashboard}</h2>
        <p className="sub">{s.dashSub}</p>
      </div>
      <section className="hero">
        <span className="countdown"><Icon name="cal" />{s.daysLeft(days)}</span>
        <h2 className="hero-title">{fair.name}</h2>
        <p>{fairDates(fair.startDate, fair.endDate, lang)} · {fair.sites.map((x) => x.name).join(" · ")}</p>
        <div className="hero-actions">
          <button className="big-btn" onClick={() => onSection("map")}>{s.openMap} <Icon name="arr" /></button>
          <button className="big-btn secondary" onClick={() => onSection("team")}>{s.inviteVolunteers} <Icon name="users" /></button>
        </div>
      </section>

      <div className="stats">
        <article className="stat">
          <span className="stat-label">{s.statAudience}</span>
          <strong className="stat-value">{tourist && tourist.touristBeds > 0 ? `≈ ${nf.format(tourist.potentialTourists)}` : s.statAudienceNone}</strong>
          <span className="stat-hint">{tourist && tourist.touristBeds > 0 ? `${s.statAudienceHint} · ${site.name}` : "—"}</span>
        </article>
        <article className="stat">
          <span className="stat-label">{s.statFairs}</span>
          <strong className="stat-value">{upcoming.length}</strong>
          <span className="stat-hint">{s.statFairsHint}</span>
        </article>
        <article className="stat">
          <span className="stat-label">{s.statVolunteers}</span>
          <strong className="stat-value">{staff ? <>{staff.filled}<small>/{staff.total}</small></> : "…"}</strong>
          <span className="stat-hint">{staff ? s.statVolunteersHint(staff.missing) : planning.error ? t.planningOffline : ""}</span>
          {staff && staff.total > 0 && <div className="meter" aria-hidden><span style={{ width: `${(100 * staff.filled) / staff.total}%` }} /></div>}
        </article>
        <article className={`stat${warn.length ? " alert" : ""}`}>
          <span className="stat-label">{s.statTasks}</span>
          <strong className="stat-value">{warn.length}</strong>
          <span className="stat-hint">{s.statTasksHint} · {site.name}</span>
        </article>
      </div>

      <h2>{s.manage}</h2>
      <div className="manage">
        <NavCard icon="map" title={s.navMap} sub={s.manageMap} onClick={() => onSection("map")} />
        <NavCard icon="cal" title={s.navFairs} sub={s.manageFairs} onClick={() => onSection("fairs")} />
        <NavCard icon="users" title={s.navTeam} sub={s.manageTeam} onClick={() => onSection("team")} />
      </div>

      <div className="dash-grid">
        <section className="panel-card">
          <header className="panel-head"><h2>{s.upcoming}</h2></header>
          <ul className="fair-list">
            {fairs.map((f) => {
              const st = fairStatus(f.startDate, f.endDate, now);
              return (
                <li key={f.key} className={f.key === fair.key ? "current" : ""}>
                  <button onClick={() => f.key === fair.key ? onSection("fairs") : onOpenFair(f)}>
                    <span className="fair-date">
                      <strong>{f.startDate.slice(8, 10)}</strong>
                      <small>{new Date(`${f.startDate}T12:00:00`).toLocaleDateString(lang === "en" ? "en-GB" : "fr-FR", { month: "short" })}</small>
                    </span>
                    <span className="fair-info">
                      <strong>{f.name}</strong>
                      <span className="muted small">{f.sites.map((x) => x.name).join(" · ")}</span>
                    </span>
                    <span className={`status ${st}`}>{f.key === fair.key ? s.current : st === "live" ? s.statusLive : st === "past" ? s.statusPast : s.statusUpcoming}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="panel-card territory">
          <header className="panel-head"><h2>{s.territory}</h2><span className="muted small">{s.territoryHint}</span></header>
          <TerritoryMap fairs={fairs} currentKey={fair.key} onPick={(f) => f.key === fair.key ? onSection("map") : onOpenFair(f)} />
        </section>

        <section className="panel-card alerts">
          <header className="panel-head"><h2>{s.alerts}</h2><span className="muted small">{site.name}</span></header>
          {warn.length === 0 ? <p className="muted">✅ {s.noAlerts}</p> : (
            <ul className="checks">
              {warn.slice(0, 5).map((c) => <li key={c.id} className="warn"><span>⚠️ {c.text}</span></li>)}
            </ul>
          )}
          <button className="link" onClick={() => onSection("map")}>{s.seeAll} →</button>
        </section>
      </div>
    </div>
  );
}

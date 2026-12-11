import { planningTotals, sortProgram, toLocalDateTime, type FairSite, type Lang, type VolunteerPlanning } from "@fierelink/shared";
import type { CSSProperties } from "react";
import type { VolunteerRoster } from "../api";
import { fairDates } from "../communication";
import { dayLabel, timeLabel } from "../components/ProgramView";
import type { DemoFair } from "../demoFair";
import { ORG, STRINGS } from "../i18n";
import type { CheckItem } from "../logistics";
import type { FairData } from "../store";
import { UI } from "../uiI18n";
import { alertSection } from "./AlertDialog";
import { daysUntil, fairStatus } from "./checks";
import type { OrganizerSection } from "./navigation";
import { SHELL } from "./shellI18n";
import { localeOf } from "../lib";

export type Section = "dashboard" | "map" | "fairs" | "team" | "artisans";

interface Props {
  fair: DemoFair;
  fairs: DemoFair[];
  site: FairSite;
  data: FairData;
  roster: { data?: VolunteerRoster; error?: unknown };
  planning: { data?: VolunteerPlanning; error?: unknown };
  checks: CheckItem[];
  now: Date;
  lang: Lang;
  onSection: (section: OrganizerSection) => void;
  onOpenFair: (fair: DemoFair) => void;
}

export function Dashboard({ fair, fairs, site, data, roster, planning, checks, now, lang, onSection, onOpenFair }: Props) {
  const s = SHELL[lang];
  const d = UI[lang];
  const t = ORG[lang];
  const staff = planning.data ? planningTotals(planning.data.rows) : null;
  const incomplete = planning.data?.rows.filter((row) => row.missing > 0).length ?? 0;
  const warn = checks.filter((check) => check.level === "warn");
  const sorted = sortProgram(data.program);
  const upcomingProgram = sorted.filter((item) => item.end > toLocalDateTime(now));
  const agenda = upcomingProgram.length ? upcomingProgram.slice(0, 4) : sorted.slice(-4);
  const metrics: { label: string; value: string | number; detail: string; ratio?: number }[] = [
    { label: d.stands, value: data.stands.length, detail: "" },
    { label: d.program, value: data.program.length, detail: "" },
    { label: d.registered, value: roster.data?.volunteers.length ?? (roster.error ? "—" : "…"), detail: roster.error ? t.planningOffline : "" },
    { label: d.staffing, value: staff ? `${staff.filled}/${staff.total}` : planning.error ? "—" : "…",
      detail: staff ? `${staff.missing} ${t.toFill} · ${incomplete} ${d.incompletePosts(incomplete)}` : planning.error ? t.planningOffline : "",
      ratio: staff && staff.total > 0 ? staff.filled / staff.total : undefined },
  ];
  const days = daysUntil(fair.startDate, fair.endDate, now);
  const upcomingFairs = fairs.filter((f) => fairStatus(f.startDate, f.endDate, now) !== "past");

  return (
    <main className="section-scroll dash">
      <section className="hero">
        <div className="hero-body">
          <h2 className="hero-title">{fair.name}</h2>
          <p className="hero-meta">
            <span className="countdown stamp">{s.daysLeft(days)}</span>
            {fairDates(fair.startDate, fair.endDate, lang)} · {fair.sites.map((value) => value.name).join(" · ")}
          </p>
          <div className="hero-actions">
            <button type="button" className="big-btn" onClick={() => onSection("map")}>{s.openMap}</button>
            <button type="button" className="text-link" onClick={() => onSection("program")}>{d.program}</button>
          </div>
        </div>
      </section>

      <dl className="stats">
        {metrics.map((metric) => (
          <div className="stat" key={metric.label}>
            <dt className="stat-label">{metric.label}</dt>
            <dd className="stat-value">{metric.value}</dd>
            {/* Postes : barre de progression simple (le ratio et le texte restent la source d'information). */}
            {metric.ratio !== undefined && (
              <dd className="stat-bar" aria-hidden="true"><span style={{ "--fill": metric.ratio } as CSSProperties} /></dd>
            )}
            {metric.detail && <dd className="stat-hint">{metric.detail}</dd>}
          </div>
        ))}
      </dl>

      <div className="dash-grid">
        <section className="panel-card alerts" id="organizer-alerts" tabIndex={-1}>
          <header className="panel-head"><h2>{s.statTasks}</h2><span className="muted small">{site.name}</span></header>
          {warn.length === 0 ? <p className="muted">{s.noAlerts}</p> : (
            <ul className="checks dash-checks">{warn.slice(0, 5).map((check) => (
              <li key={check.id} className="warn">
                <span className="stamp is-action">{s.severityWarning}</span>
                <span className="dash-check-text">{check.text}</span>
                <button type="button" className="text-link" onClick={() => onSection(alertSection(check))}>{s.openAlert}</button>
              </li>
            ))}</ul>
          )}
          <div className="table-actions">
            <button type="button" className="text-link" onClick={() => onSection("map")}>{t.checkTitle}</button>
            {incomplete > 0 && <button type="button" className="text-link" onClick={() => onSection("staffing")}>{d.staffing}</button>}
            <button type="button" className="text-link" onClick={() => onSection("team")}>{s.inviteVolunteers}</button>
          </div>
        </section>

        <section className="panel-card">
          <header className="panel-head"><h2>{upcomingProgram.length || !sorted.length ? d.upcoming : d.pastProgram}</h2></header>
          {agenda.length === 0 ? <p className="muted">{s.noProgram}</p> : (
            <ul className="agenda">
              {agenda.map((item) => (
                <li key={item.id}>
                  <span className="agenda-time">{timeLabel(item.start, lang)}</span>
                  <span><strong>{item.title}</strong><br />
                    <span className="muted small">{dayLabel(item.start.slice(0, 10), lang)} · {fair.sites.find((value) => value.id === item.siteId)?.name}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
          <header className="panel-head"><h2>{s.upcoming}</h2></header>
          <ul className="fair-list">
            {upcomingFairs.map((f) => {
              const st = fairStatus(f.startDate, f.endDate, now);
              return (
                <li key={f.key} className={f.key === fair.key ? "current" : ""}>
                  <button onClick={() => f.key === fair.key ? onSection("fairs") : onOpenFair(f)}>
                    <span className="fair-date">
                      <strong>{f.startDate.slice(8, 10)}</strong>
                      <small>{new Date(`${f.startDate}T12:00:00`).toLocaleDateString(localeOf(lang), { month: "short" })}</small>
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
          <button type="button" className="text-link" onClick={() => onSection("program")}>{STRINGS[lang].program}</button>
        </section>

      </div>
    </main>
  );
}

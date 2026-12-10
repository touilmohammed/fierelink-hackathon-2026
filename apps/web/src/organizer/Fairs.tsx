/**
 * Foires : les foires de l'espace (dates, lieux, statut) et la fiche de la foire ouverte :
 * sites, infos pratiques, programme jour par jour et supports à diffuser.
 */
import { programDays, sortProgram, type Lang, type ProgramItem } from "@fierelink/shared";
import { fairDates } from "../communication";
import { dayLabel, timeLabel } from "../components/ProgramView";
import { QrCode } from "../components/QrCode";
import { appUrl, type DemoFair } from "../demoFair";
import { downloadText } from "../export";
import { ORG, PROGRAM_KIND_LABELS } from "../i18n";
import { icsFileName, programIcs } from "../ics";
import { fairStatus } from "./checks";
import { SHELL } from "./shellI18n";

interface Props {
  fair: DemoFair;
  fairs: DemoFair[];
  program: ProgramItem[];
  standCount: (f: DemoFair) => number;
  now: Date;
  lang: Lang;
  onOpenFair: (f: DemoFair) => void;
  onShowSite: (siteId: string) => void;
  onManageProgram: () => void;
  onPrintPoster: () => void;
  toast: (msg: string) => void;
}

export function Fairs({ fair, fairs, program, standCount, now, lang, onOpenFair, onShowSite, onManageProgram, onPrintPoster, toast }: Props) {
  const s = SHELL[lang];
  const t = ORG[lang];
  const siteName = (id: string) => fair.sites.find((x) => x.id === id)?.name ?? "";
  const statusText = (f: DemoFair) => {
    const st = fairStatus(f.startDate, f.endDate, now);
    return st === "live" ? s.statusLive : st === "past" ? s.statusPast : s.statusUpcoming;
  };

  return (
    <div className="section-scroll fairs">
      <h2 className="page-title">{s.fairsTitle}</h2>
      <p className="sub">{s.fairsIntro}</p>
      <div className="fair-cards">
        {fairs.map((f) => (
          <article key={f.key} className={`fair-card${f.key === fair.key ? " current" : ""}`}>
            <div className="fair-card-top">
              <span className={`status ${fairStatus(f.startDate, f.endDate, now)}`}>{statusText(f)}</span>
              {f.key === fair.key && <span className="status current">{s.current}</span>}
            </div>
            <h2>{f.name}</h2>
            <p className="muted">{fairDates(f.startDate, f.endDate, lang)}</p>
            <p className="small">📍 {f.sites.map((x) => x.name).join(" · ")}</p>
            <p className="fair-figures">
              <span><strong>{standCount(f)}</strong> {s.stands}</span>
              <span><strong>{f.key === fair.key ? program.length : f.program.length}</strong> {s.events}</span>
              <span><strong>{f.sites.length}</strong> {s.sites}</span>
            </p>
            {f.key !== fair.key && <button className="big-btn secondary" onClick={() => onOpenFair(f)}>{s.open} →</button>}
          </article>
        ))}
      </div>

      <div className="section-grid">
        <section className="panel-card">
          <header className="panel-head"><h2>{s.program}</h2><span className="stat-pill"><strong>{program.length}</strong></span></header>
          {program.length === 0 && <p className="muted">{s.noProgram}</p>}
          {programDays(program).map((d) => (
            <div key={d} className="day-block">
              <h3>{dayLabel(d, lang)}</h3>
              <ul className="agenda">
                {sortProgram(program.filter((p) => p.start.startsWith(d))).map((p) => (
                  <li key={p.id}>
                    <span className="agenda-time">{timeLabel(p.start, lang)}</span>
                    <span>{PROGRAM_KIND_LABELS[p.kind].icon} {p.title} <span className="muted small">· {siteName(p.siteId)}</span></span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <div className="row"><button className="big-btn" onClick={onManageProgram}>🗺️ {s.manageProgram}</button></div>
        </section>

        <div className="stack">
          <section className="panel-card">
            <header className="panel-head"><h2>{s.sites}</h2></header>
            <ul className="site-list">
              {fair.sites.map((x) => (
                <li key={x.id}>
                  <span>{x.name}</span>
                  <button className="small-btn secondary" onClick={() => onShowSite(x.id)}>{s.showOnMap}</button>
                </li>
              ))}
            </ul>
          </section>

          <section className="panel-card">
            <header className="panel-head"><h2>{s.practical}</h2></header>
            <ul className="rules">{fair.rules.map((r) => <li key={r}>{r}</li>)}</ul>
          </section>

          <section className="panel-card">
            <header className="panel-head"><h2>{s.supports}</h2></header>
            <p className="muted small">{s.supportsHint}</p>
            <div className="supports">
              <div className="qr-box"><QrCode text={appUrl(window.location.href, "")} size={140} title={t.qr} /></div>
              <div className="supports-actions">
                <button className="big-btn secondary" onClick={onPrintPoster}>🖨️ {t.poster}</button>
                <button className="big-btn secondary" onClick={() => {
                  downloadText(programIcs(program, { fairName: fair.name, sites: fair.sites, url: appUrl(window.location.href, "programme") }), icsFileName(`programme ${fair.name}`), "text/calendar;charset=utf-8");
                  toast(t.exported);
                }}>📅 {t.icsExport}</button>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

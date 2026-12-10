/**
 * Foires : les foires de l'espace (dates, lieux, statut) et la fiche de la foire ouverte :
 * sites, infos pratiques, programme jour par jour et supports à diffuser.
 */
import { programDays, sortProgram, type Lang, type ProgramItem } from "@fierelink/shared";
import { fairDates } from "../communication";
import { dayLabel, timeLabel } from "../components/ProgramView";
import { DataTable } from "../components/DataTable";
import { UI } from "../uiI18n";
import { QrCode } from "../components/QrCode";
import { appUrl, type DemoFair } from "../demoFair";
import { downloadText } from "../export";
import { ORG } from "../i18n";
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
  const d = UI[lang];
  const siteName = (id: string) => fair.sites.find((x) => x.id === id)?.name ?? "";
  const statusText = (f: DemoFair) => {
    const st = fairStatus(f.startDate, f.endDate, now);
    return st === "live" ? s.statusLive : st === "past" ? s.statusPast : s.statusUpcoming;
  };

  return (
    <main className="section-scroll fairs">
      <DataTable label={s.fairsTitle} columns={[d.name, d.site, d.dates, d.status, d.stands, d.program, d.actions]}>
        {fairs.map((entry) => (
          <tr key={entry.key} className={entry.key === fair.key ? "current" : undefined}>
            <th scope="row">{entry.name}</th>
            <td>{entry.sites.map((site) => site.name).join(" · ")}</td>
            <td>{fairDates(entry.startDate, entry.endDate, lang)}</td>
            <td><span className={`status ${fairStatus(entry.startDate, entry.endDate, now)}`}>{statusText(entry)}</span></td>
            <td>{standCount(entry)}</td>
            <td>{entry.key === fair.key ? program.length : entry.program.length}</td>
            <td>{entry.key === fair.key ? <span className="small">{s.current}</span> :
              <button type="button" className="small-btn secondary" onClick={() => onOpenFair(entry)}>{s.open}</button>}</td>
          </tr>
        ))}
      </DataTable>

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
                    <span>{p.title} <span className="muted small">· {siteName(p.siteId)}</span></span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <div className="row"><button className="big-btn" onClick={onManageProgram}>{s.manageProgram}</button></div>
        </section>

        <div className="stack">
          <section className="panel-card">
            <header className="panel-head"><h2>{d.sites}</h2></header>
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
                <button className="big-btn secondary" onClick={onPrintPoster}>{t.poster}</button>
                <button className="big-btn secondary" onClick={() => {
                  downloadText(programIcs(program, { fairName: fair.name, sites: fair.sites, url: appUrl(window.location.href, "programme") }), icsFileName(`programme ${fair.name}`), "text/calendar;charset=utf-8");
                  toast(t.exported);
                }}>{t.icsExport}</button>
              </div>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}

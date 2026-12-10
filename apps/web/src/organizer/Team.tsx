/**
 * Équipe & communication : planning des bénévoles du site (prénoms seulement) et messages prêts à envoyer
 * (programme, appel aux bénévoles, appel aux exposants), en français, corse ou anglais.
 */
import { LANGS, planningTotals, type FairSite, type Lang, type ProgramItem, type VolunteerPlanning } from "@fierelink/shared";
import { useEffect, useRef, useState } from "react";
import { ApiError, type VolunteerRoster } from "../api";
import { MESSAGE_KINDS, buildMessage, type MessageKind } from "../communication";
import { appUrl } from "../demoFair";
import { downloadText } from "../export";
import { slotLabel } from "../features/volunteers/i18n";
import { ORG } from "../i18n";
import { PRO } from "../pro/i18n";
import { icsFileName, programIcs } from "../ics";
import { joinUrl, planningCsv, siteRows } from "../planning";
import { copyText, shareOrCopy } from "../share";
import { Choice } from "./parts";
import { DataTable } from "../components/DataTable";
import { QrCode } from "../components/QrCode";
import { UI } from "../uiI18n";
import { STRINGS } from "../i18n";
import { SHELL } from "./shellI18n";

interface Props {
  site: FairSite;
  sites: FairSite[];
  fairName: string;
  fairStart: string;
  fairEnd: string;
  program: ProgramItem[];
  volunteerFairId: string;
  planning: { data?: VolunteerPlanning; error?: unknown; loading: boolean };
  roster: { data?: VolunteerRoster; error?: unknown; loading: boolean };
  onRefresh: () => void;
  onSite: (id: string) => void;
  onPrint: (mode: "printing-planning" | "printing-poster") => void;
  /** Fait défiler jusqu'aux messages (raccourci « Communiquer »). */
  focusMessages?: boolean;
  toast: (msg: string) => void;
  lang: Lang;
}

export function Team({ site, sites, fairName, fairStart, fairEnd, program, volunteerFairId, planning, roster, onRefresh, onSite, onPrint, focusMessages, toast, lang }: Props) {
  const t = ORG[lang];
  const s = SHELL[lang];
  const d = UI[lang];
  const [tab, setTab] = useState<"roster" | "messages">(focusMessages ? "messages" : "roster");
  const [showQr, setShowQr] = useState(false);
  const callLabel = STRINGS[lang].call;
  const volunteerLink = joinUrl(window.location.href, volunteerFairId);
  const rows = planning.data ? siteRows(planning.data.rows, site.id) : [];
  const staff = planning.data ? planningTotals(rows) : null;

  const messageText = (msg: MessageKind, msgLang: Lang) => buildMessage(msg, {
    fairName, startDate: fairStart, endDate: fairEnd, sites, program,
    appUrl: appUrl(window.location.href, msg === "program" ? "programme" : ""),
    joinUrl: joinUrl(window.location.href, volunteerFairId),
    planning: planning.data?.rows ?? null,
  }, msgLang);
  const [msg, setMsg] = useState<MessageKind>("program");
  const [msgLang, setMsgLang] = useState<Lang>(lang);
  const [text, setText] = useState(() => messageText("program", lang));
  // Dernier texte généré : tant que l'organisateur ne l'a pas retouché, il suit les données.
  const generated = useRef(text);
  const compose = (k: MessageKind, l: Lang) => { setMsg(k); setMsgLang(l); generated.current = messageText(k, l); setText(generated.current); };
  // Le planning arrive (ou est actualisé) après l'ouverture : l'appel aux bénévoles se complète avec les places à pourvoir.
  useEffect(() => {
    if (!planning.data) return;
    const next = messageText(msg, msgLang);
    const before = generated.current;
    setText((cur) => (cur === before ? next : cur));
    generated.current = next;
  },
  // eslint-disable-next-line react-hooks/exhaustive-deps
  [planning.data]);
  useEffect(() => { if (focusMessages) setTab("messages"); }, [focusMessages]);

  const report = (r: "shared" | "copied" | "cancelled" | "failed", fallback?: string) => {
    if (r === "copied") toast(t.linkCopied);
    else if (r === "failed") toast(fallback ?? t.copyFailed);
  };
  const whatsappUrl = (phone: string) => {
    const digits = phone.replace(/[^\d+]/g, "");
    const normalized = digits.startsWith("0") ? `33${digits.slice(1)}` : digits.replace(/^\+/, "");
    return `https://wa.me/${normalized}`;
  };
  async function shareJoinLink() {
    const url = joinUrl(window.location.href, volunteerFairId);
    report(await shareOrCopy({ title: t.shareJoinTitle, text: t.shareJoinText, url }), url);
  }
  const big = (onClick: () => void, label: string, cls = "") => <button className={`big-btn ${cls}`} onClick={onClick}>{label}</button>;

  return (
    <main className="section-scroll team">
      <div className="tab-strip" role="group" aria-label={d.team}>
        <button type="button" aria-pressed={tab === "roster"} onClick={() => setTab("roster")}>{d.registered}</button>
        <button type="button" aria-pressed={tab === "messages"} onClick={() => setTab("messages")}>{d.communications}</button>
      </div>
      <section className="panel-card invitation">
        <header className="panel-head"><h2>{s.inviteVolunteers}</h2></header>
        <div className="table-actions">
          <button type="button" className="small-btn" onClick={shareJoinLink}>{t.shareJoin}</button>
          <button type="button" className="small-btn secondary" aria-expanded={showQr} onClick={() => setShowQr(!showQr)}>{d.inviteQr}</button>
        </div>
        {showQr && <div className="qr-box"><QrCode text={volunteerLink} size={160} title={t.shareJoinTitle} /></div>}
      </section>
      {tab === "roster" && (
        <section className="panel-card">
          <header className="panel-head">
            <h2>{t.volunteersTitle}</h2>
            {staff && <span className="stat-pill"><strong>{staff.filled}</strong>/{staff.total}</span>}
          </header>
          {sites.length > 1 && (
            <nav className="seg" aria-label={d.site}>
              {sites.map((item) => <button key={item.id} type="button" className={item.id === site.id ? "on" : ""} aria-pressed={item.id === site.id} onClick={() => onSite(item.id)}>{item.name}</button>)}
            </nav>
          )}
          {Boolean(planning.error) && <p className="error">{planning.error instanceof ApiError && planning.error.status === 401 ? PRO[lang].sessionExpired : t.planningOffline}</p>}
          {staff && (
            <>
              <p className="summary"><strong>{staff.filled}</strong>/{staff.total} {t.spotsFilled} · <strong>{staff.missing}</strong> {t.toFill}</p>
              <div className="table-actions">
                <button type="button" className="small-btn secondary" onClick={() => { if (planning.data) downloadText(planningCsv(planning.data.rows, lang), "planning-benevoles.csv"); toast(t.exported); }}>{t.exportPlanning}</button>
                <button type="button" className="small-btn secondary" onClick={() => onPrint("printing-planning")}>{t.printPlanning}</button>
              </div>
            </>
          )}
        </section>
      )}

      {tab === "roster" && (
        <section className="panel-card volunteer-roster" aria-labelledby="volunteer-roster-title">
          <header className="panel-head">
            <h2 id="volunteer-roster-title">{d.registered}{roster.data ? ` (${roster.data.volunteers.length})` : ""}</h2>
            <button type="button" className="small-btn secondary" onClick={onRefresh}>{t.refresh}</button>
          </header>
          {roster.loading && <p className="muted" role="status">{STRINGS[lang].loading}</p>}
          {Boolean(roster.error) && <p className="error" role="alert">{roster.error instanceof ApiError && roster.error.status === 401 ? PRO[lang].sessionExpired : t.planningOffline}</p>}
          {roster.data?.volunteers.length === 0 && <p className="muted">{d.noVolunteers}</p>}
          {Boolean(roster.data?.volunteers.length) && <DataTable label={d.registered} columns={[d.name, d.contacts, d.availability, d.actions]}>
            {roster.data?.volunteers.map((volunteer) => (
              <tr key={volunteer.id}>
                <th scope="row">{volunteer.firstName} {volunteer.lastName}</th>
                <td>{volunteer.phone}</td>
                <td>{volunteer.availabilities.map((slot) => slotLabel(slot, lang)).join(" · ")}</td>
                <td><div className="table-actions">
                  <a href={`tel:${volunteer.phone.replace(/\s+/g, "")}`}>{callLabel}</a>
                  <a href={whatsappUrl(volunteer.phone)} target="_blank" rel="noopener noreferrer">WhatsApp</a>
                </div></td>
              </tr>
            ))}
          </DataTable>}
        </section>
      )}

      {tab === "messages" && (
        <section className="panel-card" id="messages">
          <header className="panel-head"><h2>{t.communicate}</h2></header>
          <Choice label={t.msgKind} value={msg}
            options={MESSAGE_KINDS.map((k) => ({ value: k, text: { program: t.msgProgram, volunteers: t.msgVolunteers, exhibitors: t.msgExhibitors }[k] }))}
            onChange={(v) => compose(v, msgLang)} />
          <Choice label={t.msgLang} value={msgLang}
            options={LANGS.map((l) => ({ value: l, text: { fr: "Français", co: "Corsu", en: "English", it: "Italiano" }[l] }))}
            onChange={(v) => compose(msg, v)} />
          <label className="field">
            <span className="muted small">{s.generated}</span>
            <textarea className="message" rows={10} value={text} onChange={(e) => setText(e.target.value)} />
          </label>
          <div className="row">
            {big(async () => report(await shareOrCopy({ title: fairName, text })), `${t.share}`)}
            {big(async () => { const r = await copyText(text); toast(r === "copied" ? t.copied : t.copyFailed); }, `${t.copy}`, "secondary")}
          </div>
          <div className="row">
            {big(() => onPrint("printing-poster"), `${t.poster}`, "secondary")}
            {big(() => {
              downloadText(programIcs(program, { fairName, sites, url: appUrl(window.location.href, "programme") }), icsFileName(`programme ${fairName}`), "text/calendar;charset=utf-8");
              toast(t.exported);
            }, `${t.icsExport}`, "secondary")}
          </div>
        </section>
      )}
    </main>
  );
}

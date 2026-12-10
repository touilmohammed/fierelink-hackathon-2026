/**
 * Équipe & communication : planning des bénévoles du site (prénoms seulement) et messages prêts à envoyer
 * (programme, appel aux bénévoles, appel aux exposants), en français, corse ou anglais.
 */
import { LANGS, planningTotals, type FairSite, type Lang, type ProgramItem, type VolunteerPlanning, type VolunteerRoster } from "@fierelink/shared";
import { useEffect, useRef, useState } from "react";
import { ApiError } from "../api";
import { MESSAGE_KINDS, buildMessage, type MessageKind } from "../communication";
import { appUrl } from "../demoFair";
import { downloadText } from "../export";
import { slotLabel } from "../features/volunteers/i18n";
import { ORG } from "../i18n";
import { icsFileName, programIcs } from "../ics";
import { joinUrl, planningCsv, siteRows } from "../planning";
import { copyText, shareOrCopy } from "../share";
import { Choice, PlanningList } from "./parts";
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
  onPrint: (mode: "printing-planning" | "printing-poster") => void;
  onSite: (id: string) => void;
  /** Fait défiler jusqu'aux messages (raccourci « Communiquer »). */
  focusMessages?: boolean;
  toast: (msg: string) => void;
  lang: Lang;
}

export function Team({ site, sites, fairName, fairStart, fairEnd, program, volunteerFairId, planning, roster, onRefresh, onPrint, onSite, focusMessages, toast, lang }: Props) {
  const t = ORG[lang];
  const s = SHELL[lang];
  const rows = planning.data ? siteRows(planning.data.rows, site.id) : [];
  const staff = planningTotals(rows);
  const rosterTitle = lang === "en" ? "Registered volunteers" : lang === "co" ? "Vuluntarii iscritti" : "Bénévoles inscrits";
  const rosterEmpty = lang === "en" ? "No volunteers registered yet." : lang === "co" ? "Ancu nisun vuluntariu iscrittu." : "Aucun bénévole inscrit pour le moment.";
  const rosterLoading = lang === "en" ? "Loading…" : lang === "co" ? "Caricamentu…" : "Chargement…";
  const hasRosterError = Boolean(roster.error);
  const callLabel = lang === "en" ? "Call" : lang === "co" ? "Chjamà" : "Appeler";
  const whatsappLabel = lang === "en" ? "WhatsApp" : lang === "co" ? "WhatsApp" : "WhatsApp";
  const messagesRef = useRef<HTMLElement>(null);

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
  useEffect(() => { if (focusMessages) messagesRef.current?.scrollIntoView({ block: "start" }); }, [focusMessages]);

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
    <div className="section-scroll team">
      <div className="section-grid">
        <section className="panel-card">
          <header className="panel-head">
            <h2>🤝 {t.volunteersTitle}</h2>
            {planning.data && <span className="stat-pill"><strong>{staff.filled}</strong>/{staff.total}</span>}
          </header>
          {sites.length > 1 && (
            <nav className="seg" aria-label={s.site}>
              {sites.map((x) => <button key={x.id} className={x.id === site.id ? "on" : ""} onClick={() => onSite(x.id)}>{x.name}</button>)}
            </nav>
          )}
          {planning.error ? <p className="error">{planning.error instanceof ApiError && planning.error.status === 401 ? t.pinWrong : t.planningOffline}</p> : planning.data && (
            <>
              <p className="summary">
                <strong>{staff.filled}</strong>/{staff.total} {t.spotsFilled} · <strong>{staff.missing}</strong> {t.toFill}
              </p>
              {rows.length === 0 && <p className="muted">{t.noShifts}</p>}
              <PlanningList rows={rows} lang={lang} />
            </>
          )}
          <p className="muted small">🔒 {s.teamPrivacy}</p>
          <div className="row">{big(shareJoinLink, `📤 ${t.shareJoin}`)}</div>
          <div className="row">
            {big(() => { if (planning.data) { downloadText(planningCsv(planning.data.rows, lang), "planning-benevoles.csv"); toast(t.exported); } }, `📊 ${t.exportPlanning}`, "secondary")}
            {big(() => onPrint("printing-planning"), `🖨️ ${t.printPlanning}`, "secondary")}
          </div>
          <div className="row">{big(onRefresh, `🔄 ${t.refresh}`, "secondary")}</div>
          <section className="volunteer-roster" aria-labelledby="volunteer-roster-title">
            <header className="panel-head">
              <h3 id="volunteer-roster-title">{rosterTitle}{roster.data ? ` (${roster.data.volunteers.length})` : ""}</h3>
            </header>
            {roster.loading && <p className="muted small">{rosterLoading}</p>}
            {hasRosterError && <p className="error">{roster.error instanceof ApiError && roster.error.status === 401 ? t.pinWrong : t.planningOffline}</p>}
            {!roster.loading && !hasRosterError && roster.data?.volunteers.length === 0 && <p className="muted small">{rosterEmpty}</p>}
            {roster.data?.volunteers.map((volunteer) => (
              <article key={volunteer.id} className="card" style={{ margin: "0.5rem 0" }}>
                <div className="match-head">
                  <strong>{volunteer.firstName} {volunteer.lastName}</strong>
                  <span className="muted small">{volunteer.age}</span>
                </div>
                <div className="small">{volunteer.phone}</div>
                {volunteer.mission && (
                  <div className="small">🎯 {volunteer.mission.title} · {volunteer.mission.zone} · {slotLabel(volunteer.mission.timeSlot, lang)}</div>
                )}
                <div className="chips chips-grid">
                  {volunteer.availabilities.map((slot) => (
                    <span key={slot} className="slot-badge">{slotLabel(slot, lang)}</span>
                  ))}
                </div>
                <div className="row">
                  <a className="big-btn" href={`tel:${volunteer.phone.replace(/\s+/g, "")}`}>📞 {callLabel}</a>
                  <a className="big-btn secondary" href={whatsappUrl(volunteer.phone)} target="_blank" rel="noopener noreferrer">💬 {whatsappLabel}</a>
                </div>
              </article>
            ))}
          </section>
        </section>

        <section className="panel-card" ref={messagesRef} id="messages">
          <header className="panel-head"><h2>📣 {t.communicate}</h2></header>
          <Choice label={t.msgKind} value={msg}
            options={MESSAGE_KINDS.map((k) => ({ value: k, text: { program: t.msgProgram, volunteers: t.msgVolunteers, exhibitors: t.msgExhibitors }[k] }))}
            onChange={(v) => compose(v, msgLang)} />
          <Choice label={t.msgLang} value={msgLang}
            options={LANGS.map((l) => ({ value: l, text: l === "co" ? "Corsu" : l === "en" ? "English" : "Français" }))}
            onChange={(v) => compose(msg, v)} />
          <label className="field">
            <span className="muted small">✨ {s.generated}</span>
            <textarea className="message" rows={10} value={text} onChange={(e) => setText(e.target.value)} />
          </label>
          <div className="row">
            {big(async () => report(await shareOrCopy({ title: fairName, text })), `📤 ${t.share}`)}
            {big(async () => { const r = await copyText(text); toast(r === "copied" ? t.copied : t.copyFailed); }, `📋 ${t.copy}`, "secondary")}
          </div>
          <div className="row">
            {big(() => onPrint("printing-poster"), `🖨️ ${t.poster}`, "secondary")}
            {big(() => {
              downloadText(programIcs(program, { fairName, sites, url: appUrl(window.location.href, "programme") }), icsFileName(`programme ${fairName}`), "text/calendar;charset=utf-8");
              toast(t.exported);
            }, `📅 ${t.icsExport}`, "secondary")}
          </div>
        </section>
      </div>
    </div>
  );
}

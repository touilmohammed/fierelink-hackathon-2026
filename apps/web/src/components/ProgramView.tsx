/**
 * Onglet « Programme » du visiteur : ce qui se passe maintenant, la suite, puis le programme jour par jour.
 * Chaque créneau renvoie au plan (stand ou zone concerné), y compris sur l'autre site.
 */
import { nowAndNext, programDays, sortProgram, type FairSite, type Lang, type ProgramItem } from "@fierelink/shared";
import { useState } from "react";
import { appUrl } from "../demoFair";
import { downloadText } from "../export";
import { PROGRAM_KIND_LABELS, STRINGS } from "../i18n";
import { icsFileName, programIcs } from "../ics";
import { hourOf, localeOf } from "../lib";
import { Dialog } from "./Dialog";
import { Icon } from "./Icon";
import { DIALOG_TEXT } from "./motionI18n";

interface Props {
  items: ProgramItem[];
  sites: FairSite[];
  fairName: string;
  lang: Lang;
  /** Heure courante au format du programme (AAAA-MM-JJTHH:mm). */
  now: string;
  onShow: (item: ProgramItem) => void;
}

const locale = localeOf;
export const dayLabel = (day: string, lang: Lang) =>
  new Date(`${day}T12:00:00`).toLocaleDateString(locale(lang), { weekday: "long", day: "numeric", month: "long" });
export const timeLabel = (iso: string, lang: Lang) => hourOf(iso.slice(11, 16), lang);

export function ProgramView({ items, sites, fairName, lang: l, now, onShow }: Props) {
  const t = STRINGS[l];
  const days = programDays(items);
  const today = now.slice(0, 10);
  const [selectedDay, setDay] = useState<string>();
  /** Rendez-vous à confirmer avant de créer le fichier d'agenda. */
  const [toConfirm, setToConfirm] = useState<ProgramItem | null>(null);
  const dt = DIALOG_TEXT[l];
  const day = selectedDay && days.includes(selectedDay) ? selectedDay : days.includes(today) ? today : days[0];
  const { now: current, next } = nowAndNext(items, now);
  const siteName = (id: string) => sites.find((s) => s.id === id)?.name ?? "";
  /** Fichier .ics : le téléphone propose de l'ajouter à son agenda. */
  const toCalendar = (list: ProgramItem[], name: string) =>
    downloadText(programIcs(list, { fairName, sites, url: appUrl(window.location.href, "programme") }), icsFileName(name), "text/calendar;charset=utf-8");

  const card = (item: ProgramItem, live = false) => {
    const kind = PROGRAM_KIND_LABELS[item.kind];
    return (
      <article key={item.id} className={`card program-item${live ? " live" : ""}`}>
        <div className="program-time">
          <strong>{timeLabel(item.start, l)}</strong>
          <span className="muted small">{timeLabel(item.end, l)}</span>
        </div>
        <div className="program-body">
          <div className="program-description">
            <span className="muted small">{kind[l]}</span>
            <h3>{item.title}</h3>
            {item.description && <p>{item.description}</p>}
            <p className="muted small">{siteName(item.siteId)}{item.placeLabel ? ` · ${item.placeLabel}` : ""}</p>
          </div>
          <div className="row-inline program-actions">
            <button type="button" className="quiet-btn" onClick={() => onShow(item)}><Icon name="pin" />{t.seeOnMap}</button>
            <button type="button" className="quiet-btn" aria-haspopup="dialog" onClick={() => setToConfirm(item)}><Icon name="calendarAdd" />{t.addToCalendar}</button>
          </div>
        </div>
      </article>
    );
  };

  return (
    <div className="list program">
      {(current.length > 0 || next.length > 0) && (
        <section className="program-now">
          {current.length > 0 && <h2>{t.happeningNow}</h2>}
          {current.map((i) => card(i, true))}
          {next.length > 0 && <h2>{t.upNext}</h2>}
          {next.map((i) => card(i))}
        </section>
      )}
      <div className="chips" role="group" aria-label={t.program}>
        {days.map((d) => (
          <button key={d} className={d === day ? "on" : ""} aria-pressed={d === day} onClick={() => setDay(d)}>{dayLabel(d, l)}</button>
        ))}
      </div>
      {items.length > 0 && (
        <button type="button" className="link program-ics" onClick={() => toCalendar(items, `programme ${fairName}`)}><Icon name="calendarAdd" />{t.addAllToCalendar}</button>
      )}
      <section className="program-day">
        {sortProgram(items.filter((i) => i.start.startsWith(day ?? ""))).map((i) => card(i))}
        {!items.some((i) => i.start.startsWith(day ?? "")) && <p className="muted">{t.noProgram}</p>}
      </section>
      {toConfirm && (
        <Dialog title={toConfirm.title} onClose={() => setToConfirm(null)} actions={(close) => (<>
          <button type="button" className="big-btn secondary" onClick={close}>{dt.cancel}</button>
          <button type="button" className="big-btn" data-autofocus onClick={() => {
            toCalendar([toConfirm], toConfirm.title);
            close();
          }}><Icon name="calendarAdd" />{dt.agendaAdd}</button>
        </>)}>
          <dl className="fl-dialog-facts">
            <dt>{dt.date}</dt>
            <dd>{dayLabel(toConfirm.start.slice(0, 10), l)}, {timeLabel(toConfirm.start, l)} – {timeLabel(toConfirm.end, l)}</dd>
            <dt>{dt.place}</dt>
            <dd>{siteName(toConfirm.siteId)}{toConfirm.placeLabel ? ` · ${toConfirm.placeLabel}` : ""}</dd>
          </dl>
          <p className="muted small">{dt.agendaHint}</p>
        </Dialog>
      )}
    </div>
  );
}

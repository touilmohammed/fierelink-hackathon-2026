/** Éléments partagés par les sections du centre de contrôle : planning, impressions, choix par gros boutons. */
import { programDays, sortProgram, VOLUNTEER_TIME_SLOTS, type FairSite, type Lang, type PlanningRow, type ProgramItem } from "@fierelink/shared";
import { dayLabel, timeLabel } from "../components/ProgramView";
import { QrCode } from "../components/QrCode";
import { fairDates } from "../communication";
import { appUrl } from "../demoFair";
import { ORG, PROGRAM_KIND_LABELS, STRINGS } from "../i18n";
import { SLOT_LABELS } from "../planning";

/** Postes d'un site, regroupés par créneau : places pourvues, prénoms, manques. */
export function PlanningList({ rows, lang }: { rows: PlanningRow[]; lang: Lang }) {
  const t = ORG[lang];
  return (
    <div className="planning">
      {VOLUNTEER_TIME_SLOTS.filter((slot) => rows.some((r) => r.shift.timeSlot === slot)).map((slot) => (
        <section key={slot}>
          <h3>{SLOT_LABELS[slot][lang]}</h3>
          {rows.filter((r) => r.shift.timeSlot === slot).map((r) => (
            <article key={r.shift.id} className={`planning-row${r.missing > 0 ? " missing" : ""}`} data-shift={r.shift.id}>
              <div className="planning-head">
                <strong>{r.shift.title}</strong>
                <span className="planning-count">{r.filled}/{r.shift.spotsTotal}</span>
              </div>
              <span className="muted small">{r.shift.zone}</span>
              <div className="bar" aria-hidden><span style={{ width: `${(100 * r.filled) / r.shift.spotsTotal}%` }} /></div>
              <p className="names">
                {r.volunteers.map((v) => <span key={v.acceptedAt + v.firstName} className="name-chip">{v.firstName}</span>)}
                {r.offApp > 0 && <span className="muted small">+{r.offApp} {t.offApp}</span>}
              </p>
              {r.missing > 0 && <p className="planning-missing">{r.missing} {t.toFill}</p>}
            </article>
          ))}
        </section>
      ))}
    </div>
  );
}

/** Feuille A4 du planning (toute la foire), imprimée seulement via « Imprimer le planning ». Cases vides à remplir à la main. */
export function PrintPlanning({ rows, lang }: { rows: PlanningRow[]; lang: Lang }) {
  const t = ORG[lang];
  return (
    <div className="print-planning">
      <h2>{t.volunteersTitle}</h2>
      <table>
        <thead><tr><th>{t.printSlot}</th><th>{t.printPost}</th><th>{t.progAt}</th><th>{t.printVolunteers}</th></tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.shift.id}>
              <td>{SLOT_LABELS[r.shift.timeSlot][lang]}</td>
              <td><strong>{r.shift.title}</strong><br />{r.filled}/{r.shift.spotsTotal}</td>
              <td>{r.shift.zone}</td>
              <td>
                {r.volunteers.map((v) => v.firstName).join(", ")}
                {r.offApp > 0 && ` (+${r.offApp} ${t.offApp})`}
                {Array.from({ length: r.missing }, (_, i) => <span key={i} className="blank">☐ {t.freeSpot} ________</span>)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Affiche A4 : titre, dates, lieux, programme jour par jour, plan du site et QR code vers l'application. */
export function PrintPoster({ fairName, fairStart, fairEnd, sites, program, lang }: {
  fairName: string; fairStart: string; fairEnd: string; sites: FairSite[]; program: ProgramItem[]; lang: Lang;
}) {
  const t = ORG[lang];
  const siteName = (id: string) => sites.find((s) => s.id === id)?.name ?? "";
  return (
    <div className="print-poster">
      <h1>{fairName}</h1>
      <p className="poster-when">{fairDates(fairStart, fairEnd, lang)} · {sites.map((s) => s.name).join(" · ")}</p>
      <h2>{t.posterProgram}</h2>
      <div className="poster-days">
        {programDays(program).map((d) => (
          <section key={d}>
            <h3>{dayLabel(d, lang)}</h3>
            <ul>
              {sortProgram(program.filter((p) => p.start.startsWith(d))).map((p) => (
                <li key={p.id}><strong>{timeLabel(p.start, lang)}</strong> {PROGRAM_KIND_LABELS[p.kind].icon} {p.title} <span>· {siteName(p.siteId)}</span></li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <div className="poster-qr">
        <QrCode text={appUrl(window.location.href, "programme")} size={150} title={STRINGS[lang].program} />
        <p>{t.posterScan}</p>
      </div>
    </div>
  );
}

/** Choix par gros boutons plutôt qu'une liste déroulante. */
export function Choice<T extends string | number>({ label: text, value, options, onChange }: {
  label: string; value: T | null; options: { value: T; text: string }[]; onChange: (v: T) => void;
}) {
  return (
    <fieldset className="choice">
      <legend>{text}</legend>
      {options.map((o) => (
        <button type="button" key={String(o.value)} className={o.value === value ? "on" : ""} onClick={() => onChange(o.value)}>{o.text}</button>
      ))}
    </fieldset>
  );
}

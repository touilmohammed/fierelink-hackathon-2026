import { PROGRAM_KINDS, type Lang, type ProgramItem } from "@fierelink/shared";
import { dayLabel, timeLabel } from "../components/ProgramView";
import { ORG, PROGRAM_KIND_LABELS } from "../i18n";
import { UI } from "../uiI18n";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { draftFromItem, draftToInput, PROGRAM_DURATIONS, PROGRAM_HOURS, PROGRAM_MINUTES, type ProgramDraft } from "./programDraft";

export type ProgramFlow = {
  kind: "program";
  step: "list" | "kind" | "place" | "details" | "item";
  draft: ProgramDraft;
  moveOnly?: boolean;
  confirmDelete?: boolean;
};

interface Props {
  flow: ProgramFlow;
  setFlow: (flow: ProgramFlow) => void;
  items: ProgramItem[];
  days: string[];
  siteId: string;
  lang: Lang;
  error: string | null;
  save: (draft: ProgramDraft) => void;
  remove: () => void;
  onClose: () => void;
  standalone: boolean;
}

function preserveValue(options: number[], value?: number) {
  return value === undefined || options.includes(value) ? options : [...options, value].sort((a, b) => a - b);
}

export function ProgramPanel({ flow, setFlow, items: siteProgram, days, siteId, lang, error, save: saveProgram, remove, onClose, standalone }: Props) {
  const t = ORG[lang];
  const d = UI[lang];
  const big = (onClick: () => void, text: string, cls = "") => <button type="button" className={`big-btn ${cls}`} onClick={onClick}>{text}</button>;
  const backToList = () => standalone ? onClose() : setFlow({ kind: "program", step: "list", draft: {} });
  const timeRange = (draft: ProgramDraft) => {
    const item = draftToInput(draft, siteId);
    return item ? `${timeLabel(item.start, lang)} – ${timeLabel(item.end, lang)}` : "";
  };

  return (
    <>
      {flow.step === "list" && (
        <>
          <h2>{t.programBtn}</h2>
          {siteProgram.length === 0 && <p className="muted">{t.noProgramSite}</p>}
          <ul className="program-list">
            {siteProgram.map((p) => (
              <li key={p.id}>
                <button onClick={() => setFlow({ kind: "program", step: "item", draft: draftFromItem(p) })}>
                  <span className="muted small">{dayLabel(p.start.slice(0, 10), lang)} · {timeLabel(p.start, lang)}</span>
                  <span>{p.title}</span>
                </button>
              </li>
            ))}
          </ul>
          <div className="row">
            {big(onClose, t.back, "secondary")}
            {big(() => setFlow({ kind: "program", step: "kind", draft: {} }), t.addProgram)}
          </div>
        </>
      )}

      {flow.step === "kind" && (
        <>
          <h2>{t.stepProgramKind}</h2>
          <div className="tiles">
            {PROGRAM_KINDS.map((k) => (
              <button key={k} className="tile" onClick={() => setFlow({ ...flow, step: "place", draft: { ...flow.draft, kind: k } })}>
                {PROGRAM_KIND_LABELS[k][lang]}
              </button>
            ))}
          </div>
          {big(backToList, t.cancel, "secondary")}
        </>
      )}

      {flow.step === "details" && (
        <form className="program-form" onSubmit={(e) => { e.preventDefault(); saveProgram(flow.draft); }}>
          <div className="program-form-fields">
            <label className="field">
              {t.progTitle}
              <input
                autoFocus value={flow.draft.title ?? ""} maxLength={120} required aria-invalid={Boolean(error)} aria-describedby={error ? "program-error" : undefined}
                onChange={(e) => { setFlow({ ...flow, draft: { ...flow.draft, title: e.target.value } }); }}
              />
            </label>
            {error && <p id="program-error" className="error" role="alert">{error}</p>}
            <label className="field">{d.description}
              <textarea rows={3} maxLength={500} value={flow.draft.description ?? ""}
                onChange={(e) => setFlow({ ...flow, draft: { ...flow.draft, description: e.target.value } })} />
            </label>
            <label className="field">{d.category}
              <select value={flow.draft.kind} onChange={(e) => {
                const kind = PROGRAM_KINDS.find((value) => value === e.target.value);
                if (kind) setFlow({ ...flow, draft: { ...flow.draft, kind } });
              }}>
                {PROGRAM_KINDS.map((kind) => <option key={kind} value={kind}>{PROGRAM_KIND_LABELS[kind][lang]}</option>)}
              </select>
            </label>
            <p className="muted small">{t.progAt} : {flow.draft.placeLabel ?? t.progFree}</p>
            <div className="program-fields">
              <label className="field">{t.progDay}
                <select name="day" value={flow.draft.day ?? ""} onChange={(event) =>
                  setFlow({ ...flow, draft: { ...flow.draft, day: event.target.value } })}>
                  {[...new Set([...days, ...(flow.draft.day ? [flow.draft.day] : [])])].map((day) =>
                    <option key={day} value={day}>{dayLabel(day, lang)}</option>)}
                </select>
              </label>
              <label className="field">{t.progHour}
                <select name="hour" value={flow.draft.hour ?? ""} onChange={(event) =>
                  setFlow({ ...flow, draft: { ...flow.draft, hour: Number(event.target.value) } })}>
                  {preserveValue(PROGRAM_HOURS, flow.draft.hour).map((hour) =>
                    <option key={hour} value={hour}>{hour} h</option>)}
                </select>
              </label>
              <label className="field">{t.progMinute}
                <select name="minute" value={flow.draft.minute ?? ""} onChange={(event) =>
                  setFlow({ ...flow, draft: { ...flow.draft, minute: Number(event.target.value) } })}>
                  {preserveValue(PROGRAM_MINUTES, flow.draft.minute).map((minute) =>
                    <option key={minute} value={minute}>:{String(minute).padStart(2, "0")}</option>)}
                </select>
              </label>
              <label className="field">{t.progDuration}
                <select name="duration" value={flow.draft.duration ?? ""} onChange={(event) =>
                  setFlow({ ...flow, draft: { ...flow.draft, duration: Number(event.target.value) } })}>
                  {preserveValue(PROGRAM_DURATIONS, flow.draft.duration).map((minutes) =>
                    <option key={minutes} value={minutes}>{minutes} min</option>)}
                </select>
              </label>
            </div>
          </div>
          <div className="row program-form-actions">
            <button type="button" className="big-btn secondary" onClick={() => setFlow({ ...flow, step: flow.draft.id ? "item" : "place", moveOnly: false })}>{t.back}</button>
            <button type="submit" className="big-btn">{t.save}</button>
          </div>
        </form>
      )}

      {flow.step === "item" && !flow.confirmDelete && (
        <>
          <h2>{flow.draft.title}</h2>
          {flow.draft.description && <p>{flow.draft.description}</p>}
          <p className="muted">
            {flow.draft.day ? dayLabel(flow.draft.day, lang) : ""} · {timeRange(flow.draft)}
            {" · "}{flow.draft.placeLabel ?? t.progFree}
          </p>
          <div className="row">
            {big(() => setFlow({ ...flow, step: "details", moveOnly: false }), t.edit)}
            {big(() => setFlow({ ...flow, step: "place", moveOnly: true }), t.move, "secondary")}
          </div>
          <div className="row">
            {big(() => setFlow({ ...flow, confirmDelete: true }), t.delete, "danger")}
            {big(backToList, t.back, "secondary")}
          </div>
        </>
      )}

      {flow.step === "item" && flow.confirmDelete && (
        <ConfirmDialog title={t.confirmDeleteProgram} detail={flow.draft.title} cancelLabel={t.no} confirmLabel={t.yes}
          onCancel={() => setFlow({ ...flow, confirmDelete: false })} onConfirm={remove} />
      )}
    </>
  );
}

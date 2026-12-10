import { VOLUNTEER_TIME_SLOTS, planningTotals, type FairSite, type Lang, type VolunteerPlanning } from "@fierelink/shared";
import { useState } from "react";
import { ApiError } from "../api";
import { DataTable } from "../components/DataTable";
import { SiteSelector } from "../components/SiteSelector";
import { downloadText } from "../export";
import { ORG, STRINGS } from "../i18n";
import { PRO } from "../pro/i18n";
import { SLOT_LABELS, planningCsv, siteRows } from "../planning";
import { UI } from "../uiI18n";

interface Props {
  lang: Lang;
  site: FairSite;
  sites: FairSite[];
  planning: { data?: VolunteerPlanning; error?: unknown; loading: boolean };
  mode: "staffing" | "planning";
  onSite: (siteId: string) => void;
  onRefresh: () => void;
  onPrint: () => void;
  toast: (message: string) => void;
}

export function VolunteerPlanningView({ lang, site, sites, planning, mode, onSite, onRefresh, onPrint, toast }: Props) {
  const d = UI[lang];
  const t = ORG[lang];
  const [missingOnly, setMissingOnly] = useState(false);
  const [slot, setSlot] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const rows = planning.data ? siteRows(planning.data.rows, site.id) : [];
  const visible = rows.filter((row) => (!slot || row.shift.timeSlot === slot) && (!missingOnly || row.missing > 0));
  const selected = visible.find((row) => row.shift.id === selectedId);
  const staff = planningTotals(rows);

  const isSchedule = mode === "planning";
  const changeSite = (siteId: string) => {
    setSelectedId(null);
    onSite(siteId);
  };
  const summary = planning.data && (
    <p className="summary planning-summary">
      <strong>{staff.filled}/{staff.total}</strong> {t.spotsFilled} · <strong>{staff.missing}</strong> {t.toFill}
    </p>
  );

  return (
    <main className={`section-scroll team planning-workspace${isSchedule ? " planning-workspace--schedule" : ""}`}>
      {summary}
      {sites.length > 1 && <SiteSelector label={d.selectSite} sites={sites} value={site.id} onChange={changeSite} />}
      <div className="control-bar">
        <label className="field planning-slot-filter">{t.printSlot}
          <select value={slot} onChange={(e) => setSlot(e.target.value)}>
            <option value="">{d.all}</option>
            {VOLUNTEER_TIME_SLOTS.map((value) => <option key={value} value={value}>{SLOT_LABELS[value][lang]}</option>)}
          </select>
        </label>
        <label className="check-input"><input type="checkbox" checked={missingOnly} onChange={(e) => setMissingOnly(e.target.checked)} />{t.toFill}</label>
        {isSchedule ? (
          <div className="planning-actions">
            <button type="button" className="big-btn" onClick={onRefresh}>{t.refresh}</button>
            <button type="button" className="big-btn secondary" disabled={!planning.data} onClick={() => {
              if (!planning.data) return;
              downloadText(planningCsv(planning.data.rows, lang), "planning-benevoles.csv");
              toast(t.exported);
            }}>{t.exportPlanning}</button>
            <button type="button" className="big-btn secondary" disabled={!planning.data} onClick={onPrint}>{t.printPlanning}</button>
          </div>
        ) : <button type="button" className="big-btn" onClick={onRefresh}>{t.refresh}</button>}
      </div>
      {planning.loading && <p role="status">{STRINGS[lang].loading}</p>}
      {Boolean(planning.error) && <p className="error" role="alert">
        {planning.error instanceof ApiError && planning.error.status === 401 ? PRO[lang].sessionExpired : t.planningOffline}
      </p>}
      {planning.data && <>
        {!visible.length ? <p className="muted" role="status">{rows.length ? d.noResults : t.noShifts}</p> : (
          <DataTable label={mode === "staffing" ? d.staffing : d.planning}
            columns={[t.printSlot, t.printPost, d.zone, d.needed, d.assigned, t.toFill, d.status]}>
            {visible.map((row) => (
              <tr className={`planning-row${row.missing ? " missing" : ""}`} data-shift={row.shift.id} key={row.shift.id}>
                <td>{SLOT_LABELS[row.shift.timeSlot][lang]}</td>
                <th scope="row">
                  <button type="button" className="link" aria-expanded={selectedId === row.shift.id}
                    onClick={() => setSelectedId(selectedId === row.shift.id ? null : row.shift.id)}>{row.shift.title}</button>
                </th>
                <td>{row.shift.zone}</td>
                <td>{row.shift.spotsTotal}</td>
                <td>
                  <strong className="planning-count">{row.filled}/{row.shift.spotsTotal}</strong>
                  {mode === "staffing" && <progress className="staff-meter" value={row.filled} max={row.shift.spotsTotal} aria-label={t.spotsFilled} />}
                  {mode === "planning" && <div className="names">
                    {row.volunteers.map((volunteer, index) => <span className="name-chip" key={index}>{volunteer.firstName}</span>)}
                    {row.offApp > 0 && <span className="muted small">+{row.offApp} {t.offApp}</span>}
                  </div>}
                </td>
                <td>{row.missing}</td>
                <td className={row.missing === 0 ? "planning-complete" : undefined}>{row.missing > 0 ? t.toFill : d.complete}</td>
              </tr>
            ))}
          </DataTable>
        )}
        {selected && <section className="panel-card shift-detail">
          <header className="panel-head"><h2>{selected.shift.title}</h2>
            <button type="button" className="small-btn secondary" onClick={() => setSelectedId(null)}>{STRINGS[lang].close}</button>
          </header>
          <p>{site.name} · {selected.shift.zone} · {SLOT_LABELS[selected.shift.timeSlot][lang]}</p>
          {selected.shift.instructions && <p>{selected.shift.instructions}</p>}
          <p>{selected.filled}/{selected.shift.spotsTotal} {t.spotsFilled} · {selected.missing} {t.toFill}</p>
          {selected.volunteers.length > 0 && <p>{selected.volunteers.map((volunteer) => volunteer.firstName).join(", ")}</p>}
          {selected.offApp > 0 && <p className="muted small">{selected.offApp} {t.offApp}</p>}
        </section>}
      </>}
    </main>
  );
}

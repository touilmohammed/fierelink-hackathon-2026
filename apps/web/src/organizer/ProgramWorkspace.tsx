import { getTemplate, PROGRAM_KINDS, programDays, sortProgram, type FairSite, type Lang, type ProgramItem } from "@fierelink/shared";
import { useRef, useState } from "react";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { DataTable } from "../components/DataTable";
import { dayLabel, timeLabel } from "../components/ProgramView";
import type { DemoFair } from "../demoFair";
import { ORG, PROGRAM_KIND_LABELS } from "../i18n";
import { normalize } from "../search";
import type { FairData, useFairData } from "../store";
import { UI } from "../uiI18n";
import { NEW_FAIR } from "./newFairI18n";
import { Organizer } from "./Organizer";

interface Props {
  fair: DemoFair;
  data: FairData;
  store: ReturnType<typeof useFairData>;
  site: FairSite;
  onSite: (id: string) => void;
  toast: (message: string) => void;
  lang: Lang;
}

type Editor = { siteId: string; item: ProgramItem | null; action: "add" | "edit" | "view" };

export function ProgramWorkspace({ fair, data, store, site, onSite, toast, lang }: Props) {
  const t = ORG[lang];
  const d = UI[lang];
  const [day, setDay] = useState("");
  const [kind, setKind] = useState("");
  const [siteFilter, setSiteFilter] = useState("");
  const [query, setQuery] = useState("");
  const [editor, setEditor] = useState<Editor | null>(null);
  const [pendingDelete, setPendingDelete] = useState<ProgramItem | null>(null);
  const origin = useRef<HTMLButtonElement>(null);
  const days = programDays(data.program);
  const activeDay = days.includes(day) ? day : "";
  const search = normalize(query);
  const editorSite = fair.sites.find((value) => value.id === editor?.siteId) ?? site;
  const filtered = sortProgram(data.program.filter((item) =>
    (!activeDay || item.start.startsWith(activeDay)) && (!kind || item.kind === kind) &&
    (!siteFilter || item.siteId === siteFilter) &&
    normalize(item.title).includes(search),
  ));

  function openEditor(next: Editor, button: HTMLButtonElement) {
    origin.current = button;
    setEditor(next);
    onSite(next.siteId);
  }
  function closeEditor(message?: string) {
    setEditor(null);
    if (message) toast(message);
    origin.current?.focus();
  }

  return (
    <main className="section-scroll">
      <div className="control-bar">
        <label className="field">{d.site}
          <select value={siteFilter} onChange={(e) => {
            setSiteFilter(e.target.value);
            if (e.target.value) onSite(e.target.value);
          }}>
            <option value="">{d.all}</option>
            {fair.sites.map((value) => <option key={value.id} value={value.id}>{value.name}</option>)}
          </select>
        </label>
        <label className="field">{d.day}
          <select value={activeDay} onChange={(e) => setDay(e.target.value)}>
            <option value="">{d.all}</option>
            {days.map((value) => <option key={value} value={value}>{dayLabel(value, lang)}</option>)}
          </select>
        </label>
        <label className="field">{d.category}
          <select value={kind} onChange={(e) => setKind(e.target.value)}>
            <option value="">{d.all}</option>
            {PROGRAM_KINDS.map((value) => <option key={value} value={value}>{PROGRAM_KIND_LABELS[value][lang]}</option>)}
          </select>
        </label>
        <label className="field">{d.search}
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
        <button type="button" className="big-btn" onClick={(event) =>
          openEditor({ action: "add", item: null, siteId: siteFilter || site.id }, event.currentTarget)}>{t.addProgram}</button>
      </div>

      {editor && (
        <section className="panel-card program-edit-panel" aria-label={editor.item?.title ?? t.addProgram}>
          <div className="panel-head">
            <h2>{editor.item?.title ?? t.addProgram}</h2>
            <button type="button" className="small-btn secondary" onClick={() => closeEditor()} autoFocus>{t.cancel}</button>
          </div>
          <label className="field">{d.site}
            <select value={editorSite.id} disabled={Boolean(editor.item)} onChange={(e) => {
              setEditor({ ...editor, siteId: e.target.value });
              onSite(e.target.value);
            }}>
              {fair.sites.map((value) => <option key={value.id} value={value.id}>{value.name}</option>)}
            </select>
          </label>
          <div className="content org-map program-editor" key={editorSite.id + ":" + editor.action + ":" + (editor.item?.id ?? "")}>
            <Organizer site={editorSite} categories={fair.categories} zoneTypes={getTemplate(fair.templateId)?.zoneTypes}
              data={data} store={store} fairStart={fair.startDate} fairEnd={fair.endDate} lang={lang}
              programSession={{ ...editor, onClose: closeEditor }} />
          </div>
        </section>
      )}

      {data.program.length === 0 ? (
        // Foire neuve : un état vide qui mène directement à l'ajout.
        <div className="empty-state" role="status">
          <p>{NEW_FAIR[lang].emptyProgram}</p>
          <button type="button" className="text-link" onClick={(event) => openEditor({ action: "add", item: null, siteId: siteFilter || site.id }, event.currentTarget)}>
            {NEW_FAIR[lang].addFirstEvent}
          </button>
        </div>
      ) : filtered.length === 0 ? <p className="muted" role="status">{d.noResults}</p> : (
        <DataTable label={d.program} columns={[d.day, d.time, d.activity, d.category, t.progAt, d.actions]}>
          {filtered.map((item) => (
            <tr key={item.id}>
              <td>{dayLabel(item.start.slice(0, 10), lang)}</td>
              <td>{timeLabel(item.start, lang)} – {timeLabel(item.end, lang)}</td>
              <th scope="row">
                <button type="button" className="link" onClick={(event) =>
                  openEditor({ action: "view", item, siteId: item.siteId }, event.currentTarget)}>{item.title}</button>
                {item.description && <div className="muted">{item.description}</div>}
              </th>
              <td>{PROGRAM_KIND_LABELS[item.kind][lang]}</td>
              <td>{fair.sites.find((value) => value.id === item.siteId)?.name}
                {item.placeLabel && <div className="muted">{item.placeLabel}</div>}</td>
              <td><div className="table-actions">
                <button type="button" className="small-btn secondary" onClick={(event) =>
                  openEditor({ action: "edit", item, siteId: item.siteId }, event.currentTarget)}>{t.edit}</button>
                <button type="button" className="small-btn danger" onClick={() => setPendingDelete(item)}>{t.delete}</button>
              </div></td>
            </tr>
          ))}
        </DataTable>
      )}

      {pendingDelete && <ConfirmDialog title={t.confirmDeleteProgram} detail={pendingDelete.title}
        cancelLabel={t.no} confirmLabel={t.yes} onCancel={() => setPendingDelete(null)} onConfirm={() => {
          store.removeProgram(pendingDelete.id);
          setEditor((current) => current?.item?.id === pendingDelete.id ? null : current);
          setPendingDelete(null);
          toast(t.deleted);
        }} />}
    </main>
  );
}

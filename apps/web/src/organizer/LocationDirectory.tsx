import { label, type CategoryDef, type Lang, type Stand, type Zone } from "@fierelink/shared";
import { useState } from "react";
import { compareSlots } from "../export";
import { STRINGS, ZONE_LABELS } from "../i18n";
import { searchStands } from "../search";
import { UI } from "../uiI18n";

interface Props {
  stands: Stand[];
  zones: Zone[];
  categories: CategoryDef[];
  lang: Lang;
  onStand: (stand: Stand) => void;
  onZone: (zone: Zone) => void;
}

export function LocationDirectory({ stands, zones, categories, lang, onStand, onZone }: Props) {
  const d = UI[lang];
  const [view, setView] = useState<"stands" | "zones">("stands");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const visibleStands = stands.filter((stand) => !category || stand.category === category);
  const hits = query.trim()
    ? searchStands(visibleStands, categories, query, lang, visibleStands.length).map((hit) => hit.stand)
    : visibleStands.sort((a, b) => compareSlots(a.slot, b.slot) || a.name.localeCompare(b.name, lang));

  return (
    <details className="location-directory" open>
      <summary>{d.locations}</summary>
      <div className="tab-strip" aria-label={d.locations} role="group">
        <button type="button" aria-pressed={view === "stands"} onClick={() => setView("stands")}>{d.stands} ({stands.length})</button>
        <button type="button" aria-pressed={view === "zones"} onClick={() => setView("zones")}>{d.zones} ({zones.length})</button>
      </div>
      {view === "stands" ? <>
        <label className="field">{d.search}
          <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} />
        </label>
        <label className="field">{d.category}
          <select value={category} onChange={(event) => setCategory(event.target.value)}>
            <option value="">{d.all}</option>
            {categories.filter((value) => stands.some((stand) => stand.category === value.key))
              .map((value) => <option key={value.key} value={value.key}>{label(value.labels, lang)}</option>)}
          </select>
        </label>
        {!hits.length && <p className="muted" role="status">{STRINGS[lang].noResult}</p>}
        <ul className="locations-list">{hits.map((stand) => (
          <li key={stand.id}><button type="button" onClick={() => onStand(stand)}>{stand.slot ? `${stand.slot} · ` : ""}{stand.name}</button></li>
        ))}</ul>
      </> : <>
        {!zones.length && <p className="muted" role="status">{d.noResults}</p>}
        <ul className="locations-list">{zones.map((zone) => (
          <li key={zone.id}><button type="button" onClick={() => onZone(zone)}>{zone.label ?? ZONE_LABELS[zone.type][lang]}</button></li>
        ))}</ul>
      </>}
    </details>
  );
}

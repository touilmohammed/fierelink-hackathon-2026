/** Barre de recherche du plan visiteur : on tape, on touche un résultat, le plan se centre sur le stand. */
import { label, type CategoryDef, type FairSite, type Lang, type Stand } from "@fierelink/shared";
import { useMemo, useState } from "react";
import { STRINGS } from "../i18n";
import { categoryColor, shortSlot } from "../lib";
import { searchStands } from "../search";
import { Icon } from "./Icon";

interface Props {
  stands: Stand[];
  categories: CategoryDef[];
  sites: FairSite[];
  siteId: string;
  lang: Lang;
  onPick: (stand: Stand) => void;
}

export function StandSearch({ stands, categories, sites, siteId, lang, onPick }: Props) {
  const t = STRINGS[lang];
  const [q, setQ] = useState("");
  const hits = useMemo(() => searchStands(stands, categories, q, lang), [stands, categories, q, lang]);
  const siteName = (id: string) => sites.find((s) => s.id === id)?.name ?? "";

  return (
    <div className="search">
      <Icon name="search" />
      <input
        type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.searchPh}
        aria-label={t.searchPh} enterKeyHint="search" autoComplete="off"
      />
      {q.trim() && (
        <ul className="search-results" aria-label={t.searchPh}>
          {hits.length === 0 && <li className="muted">{t.noResult}</li>}
          {hits.map(({ stand: s }) => {
            const cat = categories.find((c) => c.key === s.category);
            return (
              <li key={s.id}>
                <button onClick={() => { onPick(s); setQ(""); }}>
                  <span className="slot" style={{ background: categoryColor(cat?.color) }}>{shortSlot(s.slot) || "•"}</span>
                  <span>
                    <strong>{s.name}</strong>
                    <small>{cat ? label(cat.labels, lang) : ""}{s.siteId !== siteId ? ` · ${siteName(s.siteId)}` : ""}</small>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

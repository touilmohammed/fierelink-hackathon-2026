/**
 * Espace exposant (maquette « Mon stand ») branché sur le vrai plan : l'exposant retrouve son stand,
 * voit son emplacement et ses rendez-vous, et complète sa fiche (nom, démonstration, description).
 * Prototype : la fiche est enregistrée sur cet appareil, comme le plan ; pas encore de compte exposant.
 */
import { label, type CategoryDef, type FairSite, type Lang, type ProgramItem, type Stand } from "@fierelink/shared";
import { useState } from "react";
import { Icon, NavCard } from "../components/Icon";
import { StandSearch } from "../components/StandSearch";
import { dayLabel, timeLabel } from "../components/ProgramView";
import { PROGRAM_KIND_LABELS } from "../i18n";
import { shortSlot } from "../lib";
import { VIS } from "./visitorI18n";

interface Props {
  storageKey: string;
  stands: Stand[];
  categories: CategoryDef[];
  sites: FairSite[];
  siteId: string;
  program: ProgramItem[];
  rules: string[];
  lang: Lang;
  onSave: (stand: Stand) => void;
  onShowStand: (stand: Stand) => void;
  toast: (msg: string) => void;
}

export function Exhibitor({ storageKey, stands, categories, sites, siteId, program, rules, lang, onSave, onShowStand, toast }: Props) {
  const v = VIS[lang];
  const [standId, setStandId] = useState<string | null>(() => localStorage.getItem(storageKey));
  const [editing, setEditing] = useState(false);
  const stand = stands.find((s) => s.id === standId) ?? null;
  const [draft, setDraft] = useState({ name: "", demonstration: "", description: "" });
  const choose = (id: string | null) => {
    setStandId(id);
    if (id) localStorage.setItem(storageKey, id); else localStorage.removeItem(storageKey);
  };

  if (!stand) {
    return (
      <div className="page exhibitor stagger">
        <div>
          <h2 className="page-title">{v.myStand}</h2>
          <p className="sub">{v.pickStandSub}</p>
        </div>
        <StandSearch stands={stands} categories={categories} sites={sites} siteId={siteId} lang={lang} onPick={(s) => choose(s.id)} />
      </div>
    );
  }

  const cat = categories.find((c) => c.key === stand.category);
  const site = sites.find((x) => x.id === stand.siteId);
  const events = program.filter((p) => p.standId === stand.id);

  if (editing) {
    return (
      <form className="page exhibitor stagger" onSubmit={(e) => {
        e.preventDefault();
        const name = draft.name.trim();
        if (!name) return;
        onSave({ ...stand, name, demonstration: draft.demonstration.trim() || null, description: draft.description.trim() || null });
        setEditing(false);
        toast(v.saved);
      }}>
        <div>
          <h2 className="page-title">{v.editStand}</h2>
          <p className="sub">{v.standSub}</p>
        </div>
        <div>
          <label className="lab" htmlFor="ex-name">{v.standName}</label>
          <input id="ex-name" className="in" value={draft.name} maxLength={120} required onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
          <label className="lab" htmlFor="ex-demo">{v.standDemo}</label>
          <input id="ex-demo" className="in" value={draft.demonstration} maxLength={300} onChange={(e) => setDraft({ ...draft, demonstration: e.target.value })} />
          <label className="lab" htmlFor="ex-desc">{v.standDesc}</label>
          <textarea id="ex-desc" className="in" value={draft.description} maxLength={1000} onChange={(e) => setDraft({ ...draft, description: e.target.value })} />
        </div>
        <button type="submit" className="cta">{v.save} <Icon name="check" /></button>
        <button type="button" className="cta o" onClick={() => setEditing(false)}>{v.cancel}</button>
      </form>
    );
  }

  return (
    <div className="page exhibitor stagger">
      <div>
        <h2 className="page-title">{v.myStand}</h2>
        <p className="sub">{v.standSub}</p>
      </div>
      <div className="hero">
        <span className="kick g"><Icon name="store" />{v.slot.toUpperCase()} {shortSlot(stand.slot) || "–"}</span>
        <h2>{stand.name}</h2>
        <p>{cat ? label(cat.labels, lang) : stand.category}{site ? ` · ${site.name}` : ""}</p>
        {stand.demonstration && <p className="demo">🔨 {stand.demonstration}</p>}
        <button className="cta" onClick={() => { setDraft({ name: stand.name, demonstration: stand.demonstration ?? "", description: stand.description ?? "" }); setEditing(true); }}>
          {v.editStand} <Icon name="pen" />
        </button>
      </div>
      <NavCard icon="pin" title={v.myPlace} sub={`${site?.name ?? ""}${stand.slot ? ` · ${v.slot} ${stand.slot}` : ""}`} onClick={() => onShowStand(stand)} />
      <div className="box">
        <p className="kick">{v.myEvents}</p>
        {events.length === 0 ? <p>{v.noEvents}</p> : (
          <ul className="agenda">
            {events.map((p) => (
              <li key={p.id}><span className="agenda-time">{timeLabel(p.start, lang)}</span><span>{PROGRAM_KIND_LABELS[p.kind].icon} {p.title} <span className="muted small">· {dayLabel(p.start.slice(0, 10), lang)}</span></span></li>
            ))}
          </ul>
        )}
      </div>
      <div className="box">
        <p className="kick">{v.practical}</p>
        <ul className="rules">{rules.map((r) => <li key={r}>{r}</li>)}</ul>
      </div>
      <button className="text-link" onClick={() => choose(null)}><Icon name="back" /><span>{v.changeStand}</span></button>
    </div>
  );
}

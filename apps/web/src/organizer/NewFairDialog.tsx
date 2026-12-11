/**
 * « Nouvelle foire » : formulaire court (nom, dates, lieu, description facultative) dans la boîte de dialogue commune.
 * La foire est créée par l'API (identifiant généré côté serveur), puis ouverte sur son tableau de bord.
 */
import { NEW_FAIR_LIMITS, type CreatedFair, type Lang } from "@fierelink/shared";
import { useState, type FormEvent } from "react";
import { api } from "../api";
import { Dialog } from "../components/Dialog";
import { NEW_FAIR } from "./newFairI18n";

interface Props {
  lang: Lang;
  onClose: () => void;
  onCreated: (fair: CreatedFair) => void;
}

type Field = "name" | "startDate" | "endDate" | "place";

export function NewFairDialog({ lang, onClose, onCreated }: Props) {
  const t = NEW_FAIR[lang];
  const [form, setForm] = useState({ name: "", startDate: "", endDate: "", place: "", description: "" });
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const set = (key: keyof typeof form) => (value: string) => setForm((f) => ({ ...f, [key]: value }));

  function validate() {
    const e: Partial<Record<Field, string>> = {};
    for (const key of ["name", "startDate", "endDate", "place"] as const) if (form[key].trim().length < (key === "name" || key === "place" ? 2 : 1)) e[key] = t.required;
    if (!e.startDate && !e.endDate) {
      if (form.endDate < form.startDate) e.endDate = t.endBeforeStart;
      else if ((Date.parse(form.endDate) - Date.parse(form.startDate)) / 86_400_000 >= NEW_FAIR_LIMITS.days) e.endDate = t.tooLong;
    }
    return e;
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    const e = validate();
    setErrors(e);
    setFailed(false);
    if (Object.keys(e).length > 0) {
      document.getElementById(`new-fair-${Object.keys(e)[0]}`)?.focus();
      return;
    }
    setBusy(true);
    try {
      const { fair } = await api.createFair({ ...form, name: form.name.trim(), place: form.place.trim(), description: form.description.trim() });
      onCreated(fair);
    } catch {
      setFailed(true);
      setBusy(false);
    }
  }

  const field = (key: Field, label: string, input: { type: string; maxLength?: number; autoComplete?: string }, hint?: string) => (
    <div className="field">
      <label htmlFor={`new-fair-${key}`}>{label}</label>
      {hint && <span className="muted small" id={`new-fair-${key}-hint`}>{hint}</span>}
      <input id={`new-fair-${key}`} {...input} required data-autofocus={key === "name" ? true : undefined} value={form[key]} onChange={(e) => set(key)(e.target.value)}
        aria-invalid={errors[key] ? true : undefined}
        aria-describedby={[hint ? `new-fair-${key}-hint` : "", errors[key] ? `new-fair-${key}-error` : ""].filter(Boolean).join(" ") || undefined} />
      {errors[key] && <p className="error small" id={`new-fair-${key}-error`}>{errors[key]}</p>}
    </div>
  );

  return (
    <Dialog title={t.newFair} className="new-fair-dialog" onClose={onClose}
      actions={(close) => (
        <>
          <button type="submit" form="new-fair-form" className="big-btn" disabled={busy}>{busy ? t.creating : t.create}</button>
          <button type="button" className="text-link no-arrow" onClick={close}>{t.cancel}</button>
        </>
      )}>
      <form id="new-fair-form" className="new-fair-form" noValidate onSubmit={(e) => void submit(e)}>
        {field("name", t.name, { type: "text", maxLength: NEW_FAIR_LIMITS.name })}
        <div className="new-fair-dates">
          {field("startDate", t.start, { type: "date" })}
          {field("endDate", t.end, { type: "date" })}
        </div>
        {field("place", t.place, { type: "text", maxLength: NEW_FAIR_LIMITS.place, autoComplete: "address-level2" }, t.placeHint)}
        <div className="field">
          <label htmlFor="new-fair-description">{t.description} <span className="muted small">({t.optional})</span></label>
          <textarea id="new-fair-description" rows={3} maxLength={NEW_FAIR_LIMITS.description} value={form.description}
            onChange={(e) => set("description")(e.target.value)} />
        </div>
        {failed && <p className="error" role="alert">{t.failed}</p>}
      </form>
    </Dialog>
  );
}

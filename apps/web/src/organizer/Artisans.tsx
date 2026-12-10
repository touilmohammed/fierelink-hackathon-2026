/**
 * Section Artisans du centre de contrôle : valider les comptes créés par les artisans,
 * leur envoyer des formulaires (dans leur espace + par e-mail), lire les réponses.
 */
import { FORM_FIELD_TYPES, type Account, type ArtisanFormWithResponses, type FormFieldType, type Lang } from "@fierelink/shared";
import { useEffect, useState } from "react";
import { api } from "../api";
import { appUrl } from "../demoFair";
import { localeOf } from "../lib";
import { PRO, proError } from "../pro/i18n";

interface Props {
  lang: Lang;
  toast: (msg: string) => void;
}

type Draft = { title: string; message: string; fields: { label: string; type: FormFieldType }[]; recipientIds: string[] };
const emptyDraft = (): Draft => ({ title: "", message: "", fields: [{ label: "", type: "text" }], recipientIds: [] });

/** Repli manuel par mailto pour les artisans auxquels Resend n'a pas pu envoyer le message. */
export function mailtoLink(emails: string[], subject: string, body: string): string {
  return `mailto:?bcc=${emails.map(encodeURIComponent).join(",")}&subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export function Artisans({ lang, toast }: Props) {
  const t = PRO[lang];
  const [artisans, setArtisans] = useState<Account[] | null>(null);
  const [forms, setForms] = useState<ArtisanFormWithResponses[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [draftError, setDraftError] = useState<string | null>(null);
  const [lastMail, setLastMail] = useState<string | null>(null);
  const [openForm, setOpenForm] = useState<string | null>(null);

  const load = async () => {
    try {
      const [a, f] = await Promise.all([api.artisans(), api.forms()]);
      setArtisans(a.artisans); setForms(f.forms); setError(null);
    } catch (e) { setError(proError(e, lang)); }
  };
  useEffect(() => { void load(); }, []);

  const active = (artisans ?? []).filter((a) => a.status === "active");
  const pending = (artisans ?? []).filter((a) => a.status === "pending");
  const statusLabel = (a: Account) => ({ pending: t.statusPending, active: t.statusActive, suspended: t.statusSuspended })[a.status];
  const typeLabel: Record<FormFieldType, string> = { text: t.typeText, long: t.typeLong, yesno: t.typeYesNo, number: t.typeNumber };
  const date = (iso: string) => new Date(iso).toLocaleDateString(localeOf(lang), { day: "numeric", month: "short" });

  async function setStatus(a: Account, status: Account["status"]) {
    try {
      await api.setArtisanStatus(a.id, status);
      toast(status === "active" ? t.validated : t.suspendedToast);
      await load();
    } catch (e) { toast(proError(e, lang)); }
  }

  async function createForm() {
    if (!draft) return;
    const fields = draft.fields.filter((f) => f.label.trim());
    if (!draft.title.trim() || !fields.length || !draft.recipientIds.length) { setDraftError(t.formErr); return; }
    try {
      const { form, delivery } = await api.createForm({ ...draft, fields, lang });
      setLastMail(null);
      setDraft(null);
      setDraftError(null);
      if (delivery.failedRecipientIds.length > 0) {
        const failed = new Set(delivery.failedRecipientIds);
        const url = appUrl(window.location.href, "#pro", { form: form.id });
        const emails = form.recipients.filter((recipient) => failed.has(recipient.id)).map((recipient) => recipient.email);
        setLastMail(mailtoLink(emails, form.title, t.emailBody(form.message, url)));
        toast(delivery.failureReason === "not_configured"
          ? t.emailNotConfigured(delivery.failedRecipientIds.length)
          : t.emailPartial(delivery.failedRecipientIds.length));
      } else {
        toast(t.formCreated);
      }
      await load();
    } catch (e) { setDraftError(proError(e, lang)); }
  }

  const toggleRecipient = (id: string) =>
    setDraft((d) => d && ({ ...d, recipientIds: d.recipientIds.includes(id) ? d.recipientIds.filter((x) => x !== id) : [...d.recipientIds, id] }));

  return (
    <div className="section-scroll artisans">
      {error && <div className="error-box" role="alert">⚠️ {error}</div>}
      <div className="section-grid">

      <section className="panel-card" id="artisan-accounts">
        <header className="panel-head">
          <h2>🧰 {t.accountsTitle}</h2>
          {pending.length > 0 && <span className="score-badge">{t.pendingCount(pending.length)}</span>}
        </header>
        {artisans?.length === 0 && <p className="muted">{t.noArtisans}</p>}
        {artisans?.map((a) => (
          <article key={a.id} className={`card artisan-row ${a.status}`} data-email={a.email}>
            <div className="match-head">
              <strong>{a.business ?? a.name}</strong>
              <span className={a.status === "active" ? "slot-badge" : "score-badge"}>{statusLabel(a)}</span>
            </div>
            <div className="small">{a.name} · {a.craft} · {a.town}</div>
            <div className="small muted">{a.email} · {a.phone}</div>
            <div className="row">
              {a.status !== "active" && <button type="button" className="big-btn" onClick={() => void setStatus(a, "active")}>✓ {a.status === "pending" ? t.validate : t.reactivate}</button>}
              {a.status !== "suspended" && <button type="button" className="big-btn secondary" onClick={() => void setStatus(a, "suspended")}>{t.suspend}</button>}
            </div>
          </article>
        ))}
      </section>

      <section className="panel-card" id="artisan-forms">
        <header className="panel-head">
          <h2>📨 {t.formsTitle}</h2>
        </header>

        {lastMail && (
          <div className="demo mail-ready">
            <a className="big-btn" href={lastMail}>{t.sendByEmail}</a>
            <p className="small">{t.emailHint}</p>
          </div>
        )}

        {!draft && (
          <button type="button" className="big-btn secondary" onClick={() => { setDraft(emptyDraft()); setLastMail(null); }} disabled={!active.length}>
            ＋ {t.newForm}
          </button>
        )}
        {!draft && artisans && !active.length && <p className="muted small">{t.noActive}</p>}

        {draft && (
          <div className="form-editor">
            <div className="field">
              <label htmlFor="form-title">{t.formTitle}</label>
              <input id="form-title" type="text" placeholder={t.formTitlePh} value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
            </div>
            <div className="field">
              <label htmlFor="form-message">{t.formMessage}</label>
              <textarea id="form-message" className="message" rows={2} placeholder={t.formMessagePh} value={draft.message} onChange={(e) => setDraft({ ...draft, message: e.target.value })} />
            </div>
            <span className="field-label">{t.questions}</span>
            {draft.fields.map((f, i) => (
              <div className="question" key={i}>
                <input type="text" aria-label={`${t.questionPh} ${i + 1}`} placeholder={t.questionPh} value={f.label}
                  onChange={(e) => setDraft({ ...draft, fields: draft.fields.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)) })} />
                <div className="seg">
                  {FORM_FIELD_TYPES.map((type) => (
                    <button type="button" key={type} className={f.type === type ? "on" : ""}
                      onClick={() => setDraft({ ...draft, fields: draft.fields.map((x, j) => (j === i ? { ...x, type } : x)) })}>{typeLabel[type]}</button>
                  ))}
                  {draft.fields.length > 1 && (
                    <button type="button" className="small-btn danger" onClick={() => setDraft({ ...draft, fields: draft.fields.filter((_, j) => j !== i) })}>✕ {t.removeQuestion}</button>
                  )}
                </div>
              </div>
            ))}
            <button type="button" className="btn-ghost" onClick={() => setDraft({ ...draft, fields: [...draft.fields, { label: "", type: "text" }] })}>{t.addQuestion}</button>

            <fieldset className="choice recipients">
              <legend>{t.recipients}</legend>
              <button type="button" className={draft.recipientIds.length === active.length ? "on" : ""}
                onClick={() => setDraft({ ...draft, recipientIds: draft.recipientIds.length === active.length ? [] : active.map((a) => a.id) })}>{t.allActive}</button>
              {active.map((a) => (
                <button type="button" key={a.id} className={draft.recipientIds.includes(a.id) ? "on" : ""} onClick={() => toggleRecipient(a.id)}>{a.business ?? a.name}</button>
              ))}
            </fieldset>
            {draftError && <div className="error-box" role="alert">⚠️ {draftError}</div>}
            <button type="button" className="btn-primary" onClick={() => void createForm()}>{t.createForm}</button>
            <button type="button" className="btn-ghost" onClick={() => { setDraft(null); setDraftError(null); }}>{t.close}</button>
          </div>
        )}

        {forms?.length === 0 && !draft && <p className="muted small">{t.noForms}</p>}
        {forms?.map((form) => (
          <article key={form.id} className="card sent-form" data-form={form.id}>
            <div className="match-head">
              <strong>{form.title}</strong>
              <span className="slot-badge">{t.responses(form.responses.length, form.recipients.length)}</span>
            </div>
            <div className="small muted">{date(form.createdAt)} · {form.recipients.map((r) => r.business ?? r.name).join(", ")}</div>
            <button type="button" className="btn-ghost" onClick={() => setOpenForm(openForm === form.id ? null : form.id)}>{openForm === form.id ? t.close : t.open}</button>
            {openForm === form.id && form.recipients.map((r) => {
              const resp = form.responses.find((x) => x.artisanId === r.id);
              return (
                <div key={r.id} className="response">
                  <strong>{r.business ?? r.name}</strong>
                  {!resp ? <p className="muted small">{t.noResponse}</p> : (
                    <dl>
                      {form.fields.map((f) => (
                        <div key={f.id}><dt>{f.label}</dt><dd>{f.type === "yesno" ? (resp.answers[f.id] === "oui" ? t.yes : resp.answers[f.id] === "non" ? t.no : "—") : resp.answers[f.id] || "—"}</dd></div>
                      ))}
                    </dl>
                  )}
                </div>
              );
            })}
          </article>
        ))}
      </section>
      </div>
    </div>
  );
}

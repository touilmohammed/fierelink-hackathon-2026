/**
 * Espace artisan : état du compte (en attente / validé) et formulaires envoyés par l'organisateur.
 */
import type { Account, ArtisanInboxItem, FormField, Lang } from "@fierelink/shared";
import { useEffect, useState } from "react";
import { api } from "../api";
import { AppearanceControls } from "../components/AppearanceControls";
import { localeOf } from "../lib";
import { PRO, proError } from "./i18n";
import { PUSH } from "../features/push/i18n";

interface Props {
  account: Account;
  unverified: boolean;
  lang: Lang;
  onLang: (l: Lang) => void;
  onSignOut: () => void;
  onPublic: () => void;
  onRefreshAccount: () => Promise<void>;
  initialFormId: string | null;
}

export function ArtisanSpace({ account, unverified, lang, onLang, onSignOut, onPublic, onRefreshAccount, initialFormId }: Props) {
  const t = PRO[lang];
  const [forms, setForms] = useState<ArtisanInboxItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(initialFormId);
  const active = account.status === "active";

  const load = async () => {
    if (!active) return;
    try { setForms((await api.inbox()).forms); setError(null); }
    catch (e) { setError(proError(e, lang)); }
  };
  // Le statut et les formulaires peuvent avoir changé (validation, envoi par l'admin) : relus à l'ouverture
  // et quand l'artisan revient sur l'onglet.
  const [tick, setTick] = useState(0);
  useEffect(() => {
    void onRefreshAccount();
    const onVisible = () => { if (document.visibilityState === "visible") { void onRefreshAccount(); setTick((n) => n + 1); } };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, []);
  useEffect(() => { void load(); }, [active, tick]);

  const date = (iso: string) => new Date(iso).toLocaleDateString(localeOf(lang), { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });

  return (
    <div className="app">
      <header className="top topo">
        <div className="brand">
          <img src="/emblem-ink.png" alt="FiereLink" width={44} height={44} />
          <div>
            <h1>{t.artisanSpace}</h1>
            <p className="muted small">{account.business ?? account.name} · {account.craft}</p>
          </div>
        </div>
        <div className="top-actions">
          <button type="button" className="back-btn" onClick={onPublic}>{t.publicBack}</button>
          <button type="button" className="back-btn" onClick={onSignOut}>{t.logout}</button>
          <AppearanceControls lang={lang} onLang={onLang} />
        </div>
      </header>

      {unverified && <div className="offline" role="status">{t.errOffline}</div>}

      <main className="volunteer-scroll artisan-space">
        {account.status === "pending" && (
          <div className="card pending-card" role="status">
            <strong>{t.pendingTitle}</strong>
            <span>{t.pendingText}</span>
          </div>
        )}
        {account.status === "rejected" && (
          <div className="card" role="status">
            <strong>{PUSH[lang].rejectedTitle}</strong>
            <span>{PUSH[lang].rejectedText}</span>
          </div>
        )}

        {active && (
          <section className="artisan-inbox">
            <h2>{t.inboxTitle}</h2>
            {error && <div className="error-box" role="alert">{error}</div>}
            {forms?.length === 0 && <p className="muted">{t.inboxEmpty}</p>}
            {forms?.map((form) => (
              <article key={form.id} className="card form-card" data-form={form.id}>
                <div className="match-head">
                  <strong>{form.title}</strong>
                  {form.response ? <span className="slot-badge">✓ {t.answeredOn(date(form.response.submittedAt))}</span> : <span className="score-badge">{t.toAnswer}</span>}
                </div>
                {form.message && <p className="form-message">{form.message}</p>}
                {openId === form.id ? (
                  <FormAnswer form={form} lang={lang} onDone={async () => { setOpenId(null); await load(); }} onCancel={() => setOpenId(null)} />
                ) : (
                  <button type="button" className="big-btn secondary" onClick={() => setOpenId(form.id)}>
                    {form.response ? t.editAnswers : t.open}
                  </button>
                )}
              </article>
            ))}
          </section>
        )}
      </main>
    </div>
  );
}

function FormAnswer({ form, lang, onDone, onCancel }: { form: ArtisanInboxItem; lang: Lang; onDone: () => void; onCancel: () => void }) {
  const t = PRO[lang];
  const [answers, setAnswers] = useState<Record<string, string>>(() => ({ ...(form.response?.answers ?? {}) }));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (id: string, v: string) => setAnswers((a) => ({ ...a, [id]: v }));

  async function send() {
    setBusy(true);
    try { await api.answerForm(form.id, answers); onDone(); }
    catch (e) { setError(proError(e, lang)); }
    finally { setBusy(false); }
  }

  const input = (f: FormField) => {
    const id = `ans-${f.id}`;
    if (f.type === "yesno") {
      return (
        <fieldset className="choice" key={f.id}>
          <legend>{f.label}</legend>
          {(["oui", "non"] as const).map((v) => (
            <button type="button" key={v} className={answers[f.id] === v ? "on" : ""} onClick={() => set(f.id, v)}>{v === "oui" ? t.yes : t.no}</button>
          ))}
        </fieldset>
      );
    }
    return (
      <div className="field" key={f.id}>
        <label htmlFor={id}>{f.label}</label>
        {f.type === "long"
          ? <textarea id={id} className="message" rows={3} value={answers[f.id] ?? ""} onChange={(e) => set(f.id, e.target.value)} />
          : <input id={id} type={f.type === "number" ? "number" : "text"} inputMode={f.type === "number" ? "decimal" : undefined} value={answers[f.id] ?? ""} onChange={(e) => set(f.id, e.target.value)} />}
      </div>
    );
  };

  return (
    <div className="form-answer">
      {form.fields.map(input)}
      {error && <div className="error-box" role="alert">{error}</div>}
      <button type="button" className="btn-primary" disabled={busy} onClick={() => void send()}>{busy ? t.sending : t.sendAnswers}</button>
      <button type="button" className="btn-ghost" onClick={onCancel}>{t.close}</button>
    </div>
  );
}

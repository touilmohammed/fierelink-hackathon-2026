/**
 * Entrée de l'espace pro : connexion (admin, artisan) ou création d'un compte artisan.
 * Le bénévole et le public n'ont pas de compte : lien direct vers l'inscription bénévole.
 */
import { ArtisanSignupInputSchema, LANGS, LoginInputSchema, type Account, type Lang } from "@fierelink/shared";
import { useState, type FormEvent } from "react";
import { api } from "../api";
import { PRO, proError } from "./i18n";

/**
 * Identifiants de démo affichés sous le formulaire. En production (VITE_DEMO_ACCOUNTS=0 au build),
 * la condition est connue à la compilation : les identifiants ne figurent même pas dans le code envoyé.
 */
const DEMO_ACCOUNTS = import.meta.env.VITE_DEMO_ACCOUNTS !== "0"
  ? { admin: "admin@fierelink.demo / FiereLink2027", artisan: "artisan@fierelink.demo / Artisan2027" }
  : null;

interface Props {
  lang: Lang;
  onLang: (l: Lang) => void;
  onSignedIn: (a: Account) => void;
  onVolunteer: () => void;
  onPublic: () => void;
}

export function ProGate({ lang, onLang, onSignedIn, onVolunteer, onPublic }: Props) {
  const t = PRO[lang];
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [f, setF] = useState({ email: "", password: "", name: "", business: "", craft: "", town: "", phone: "" });
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => { setF((x) => ({ ...x, [k]: e.target.value })); setError(null); };

  async function submit(e: FormEvent) {
    e.preventDefault();
    const parsed = mode === "login" ? LoginInputSchema.safeParse(f) : ArtisanSignupInputSchema.safeParse(f);
    // Messages de validation rédigés en français : dans les autres langues, message générique traduit.
    if (!parsed.success) { setError(lang === "fr" ? parsed.error.issues[0]?.message ?? t.errGeneric : t.errGeneric); return; }
    setBusy(true);
    setError(null);
    try {
      const { account } = mode === "login" ? await api.login(LoginInputSchema.parse(f)) : await api.signupArtisan(ArtisanSignupInputSchema.parse(f));
      onSignedIn(account);
    } catch (err) {
      setError(proError(err, lang));
    } finally {
      setBusy(false);
    }
  }

  const field = (k: keyof typeof f, label: string, type = "text", extra: Record<string, string> = {}) => (
    <div className="field">
      <label htmlFor={`pro-${k}`}>{label}</label>
      <input id={`pro-${k}`} type={type} value={f[k]} onChange={set(k)} required {...extra} />
    </div>
  );

  return (
    <div className="pro-gate topo">
      <div className="pro-gate-top">
        <button type="button" className="back-btn" onClick={onPublic}>{t.publicBack}</button>
        <div className="langs" role="group" aria-label="Langue">
          {LANGS.map((l) => <button key={l} type="button" className={l === lang ? "on" : ""} onClick={() => onLang(l)}>{l.toUpperCase()}</button>)}
        </div>
      </div>
      <img className="pro-logo" src="/logo-full.png" alt="FiereLink" width={260} height={201} />
      <h2>🔐 {t.proTitle}</h2>
      <p className="muted">{t.proIntro}</p>

      <div className="seg" role="tablist">
        <button type="button" role="tab" aria-selected={mode === "login"} className={mode === "login" ? "on" : ""} onClick={() => { setMode("login"); setError(null); }}>{t.tabLogin}</button>
        <button type="button" role="tab" aria-selected={mode === "signup"} className={mode === "signup" ? "on" : ""} onClick={() => { setMode("signup"); setError(null); }}>{t.tabSignup}</button>
      </div>

      <form className="volunteer-form pro-form" onSubmit={submit} noValidate>
        {mode === "signup" && <p className="muted small">{t.signupIntro}</p>}
        {mode === "signup" && (
          <>
            {field("name", t.name, "text", { autoComplete: "name" })}
            <div className="field-names">
              {field("business", t.business, "text", { autoComplete: "organization" })}
              {field("craft", t.craft, "text", { placeholder: t.craftPh })}
            </div>
            <div className="field-names">
              {field("town", t.town, "text", { autoComplete: "address-level2" })}
              {field("phone", t.phone, "tel", { autoComplete: "tel", inputMode: "tel", placeholder: "06 12 34 56 78" })}
            </div>
          </>
        )}
        {field("email", t.email, "email", { autoComplete: "email", inputMode: "email" })}
        {field("password", t.password, "password", {
          autoComplete: mode === "login" ? "current-password" : "new-password",
          ...(mode === "signup" ? { placeholder: t.passwordHint } : {}),
        })}
        {error && <div className="error-box" role="alert">⚠️ {error}</div>}
        <button type="submit" className="btn-primary" disabled={busy}>
          {mode === "login" ? (busy ? t.loggingIn : t.loginBtn) : (busy ? t.signingUp : t.signupBtn)}
        </button>
        {mode === "login" && DEMO_ACCOUNTS && (
          <p className="muted small demo-hint">{t.demoHint.replace("{admin}", DEMO_ACCOUNTS.admin).replace("{artisan}", DEMO_ACCOUNTS.artisan)}</p>
        )}
      </form>

      <div className="card pro-volunteer">
        <strong>🤝 {t.volunteerCard}</strong>
        <button type="button" className="big-btn secondary" onClick={onVolunteer}>{t.volunteerCta}</button>
      </div>
    </div>
  );
}

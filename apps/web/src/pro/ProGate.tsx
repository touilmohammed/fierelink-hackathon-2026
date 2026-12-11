import { ArtisanSignupInputSchema, LoginInputSchema, type Account, type ArtisanSignupInput, type Lang } from "@fierelink/shared";
import { useRef, useState, type FormEvent, type InputHTMLAttributes } from "react";
import { api } from "../api";
import { Icon } from "../components/Icon";
import { AppearanceControls } from "../components/AppearanceControls";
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
  onLang: (lang: Lang) => void;
  onSignedIn: (account: Account) => void;
  onVolunteer: () => void;
  onPublic: () => void;
}

type Mode = "login" | "signup";
type FieldName = keyof ArtisanSignupInput;

const initialValues: ArtisanSignupInput = {
  email: "", password: "", name: "", business: "", craft: "", town: "", phone: "",
};

export function ProGate({ lang, onLang, onSignedIn, onVolunteer, onPublic }: Props) {
  const t = PRO[lang];
  const [mode, setMode] = useState<Mode>("login");
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<unknown>(null);
  const [invalidFields, setInvalidFields] = useState<FieldName[]>([]);
  const [values, setValues] = useState(initialValues);
  const formRef = useRef<HTMLFormElement>(null);
  const signingUp = mode === "signup";

  function changeMode(next: Mode) {
    if (busy || next === mode) return;
    setMode(next);
    setShowPassword(false);
    setInvalidFields([]);
    setServerError(null);
  }

  function fieldError(field: FieldName) {
    switch (field) {
      case "email": return t.invalidEmail;
      case "password": return signingUp ? t.invalidPassword : t.passwordRequired;
      case "phone": return t.invalidPhone;
      default: return t.textRequired;
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;

    const attempt = signingUp
      ? { mode: "signup" as const, result: ArtisanSignupInputSchema.safeParse(values) }
      : { mode: "login" as const, result: LoginInputSchema.safeParse(values) };
    setServerError(null);

    if (!attempt.result.success) {
      const fields = attempt.result.error.issues.map((issue) => issue.path[0] as FieldName);
      setInvalidFields(fields);
      const firstInvalid = [...(formRef.current?.querySelectorAll("input") ?? [])]
        .find((input) => fields.includes(input.name as FieldName));
      requestAnimationFrame(() => firstInvalid?.focus());
      return;
    }

    setInvalidFields([]);
    setBusy(true);
    try {
      const { account } = attempt.mode === "signup"
        ? await api.signupArtisan(attempt.result.data)
        : await api.login(attempt.result.data);
      onSignedIn(account);
    } catch (err) {
      setServerError(err);
    } finally {
      setBusy(false);
    }
  }

  function field(name: FieldName, label: string, attributes: InputHTMLAttributes<HTMLInputElement> = {}) {
    const id = `pro-${name}`;
    const message = invalidFields.includes(name) ? fieldError(name) : undefined;
    const hint = signingUp && name === "password" && !message;
    const describedBy = message ? `${id}-error` : hint ? "pro-password-hint" : undefined;

    return (
      <div className="field pro-field">
        <label htmlFor={id}>{label}</label>
        <div className={name === "password" ? "pro-password" : undefined}>
          <input {...attributes} id={id} name={name} value={values[name]} required
            aria-invalid={Boolean(message)} aria-describedby={describedBy}
            onChange={(event) => {
              const { value } = event.target;
              setValues((current) => ({ ...current, [name]: value }));
              if (message) setInvalidFields((current) => current.filter((field) => field !== name));
              setServerError(null);
            }} />
          {name === "password" && (
            <button type="button" className="icon-btn pro-password-toggle"
              aria-controls={id} aria-label={showPassword ? t.hidePassword : t.showPassword}
              title={showPassword ? t.hidePassword : t.showPassword}
              onClick={() => setShowPassword(!showPassword)}>
              <Icon name={showPassword ? "eyeOff" : "eye"} />
            </button>
          )}
        </div>
        {message && <span id={`${id}-error`} className="pro-field-error">{message}</span>}
        {hint && <span id="pro-password-hint" className="muted small">{t.passwordHint}</span>}
      </div>
    );
  }

  return (
    <div className="pro-gate">
      <header className="pro-gate-top">
        <div className="pro-brand">
          <img src="/emblem-ink.png" alt="" width={36} height={36} />
          <span>FiereLink</span>
        </div>
        <div className="pro-top-actions">
          <button type="button" className="back-btn" onClick={onPublic}>{t.publicBack}</button>
          <AppearanceControls lang={lang} onLang={onLang} />
        </div>
      </header>

      <main className={`pro-access${signingUp ? " pro-access--signup" : ""}`}>
        <section className="pro-panel" aria-labelledby="pro-heading">
          <div className="seg pro-modes" role="group" aria-label={t.proTitle}>
            <button type="button" aria-pressed={!signingUp} className={!signingUp ? "on" : ""} disabled={busy}
              onClick={() => changeMode("login")}>{t.tabLogin}</button>
            <button type="button" aria-pressed={signingUp} className={signingUp ? "on" : ""} disabled={busy}
              onClick={() => changeMode("signup")}>{t.tabSignup}</button>
          </div>

          <div className="pro-heading">
            <h1 id="pro-heading">{signingUp ? t.signupHeading : t.loginHeading}</h1>
            <p className="muted">{signingUp ? t.signupIntro : t.proIntro}</p>
          </div>

          <form className="pro-form" ref={formRef} onSubmit={submit} noValidate aria-busy={busy}>
            {signingUp && (
              <fieldset className="pro-fieldset">
                <legend>{t.artisanDetails}</legend>
                <div className="pro-field-grid">
                  {field("name", t.name, { autoComplete: "name", maxLength: 80 })}
                  {field("business", t.business, { autoComplete: "organization", maxLength: 80 })}
                  {field("craft", t.craft, { placeholder: t.craftPh, maxLength: 80 })}
                  {field("town", t.town, { autoComplete: "address-level2", maxLength: 80 })}
                  {field("phone", t.phone, { type: "tel", autoComplete: "tel", inputMode: "tel", maxLength: 20 })}
                </div>
              </fieldset>
            )}
            <fieldset className="pro-fieldset">
              {signingUp && <legend>{t.accountDetails}</legend>}
              <div className={signingUp ? "pro-field-grid" : "pro-field-stack"}>
                {field("email", t.email, {
                  type: "email", autoComplete: "username", inputMode: "email", autoCapitalize: "none", maxLength: 120,
                })}
                {field("password", t.password, {
                  type: showPassword ? "text" : "password",
                  autoComplete: signingUp ? "new-password" : "current-password",
                  maxLength: 200,
                })}
              </div>
            </fieldset>

            {serverError !== null && <div className="error-box" role="alert">{proError(serverError, lang)}</div>}
            <button type="submit" className="btn-primary" disabled={busy}>
              {signingUp ? (busy ? t.signingUp : t.signupBtn) : (busy ? t.loggingIn : t.loginBtn)}
            </button>
          </form>

          {!signingUp && DEMO_ACCOUNTS && (
            <details className="pro-demo">
              <summary>{t.demoAccess}</summary>
              <p>{t.demoHint.replace("{admin}", DEMO_ACCOUNTS.admin).replace("{artisan}", DEMO_ACCOUNTS.artisan)}</p>
            </details>
          )}
        </section>

        <aside className="pro-context" aria-label={t.proTitle}>
          <div className="pro-context-content">
            <h2>{t.proTitle}</h2>
            <ul className="pro-roles">
              <li>
                <span className="pro-role-icon"><Icon name="dashboard" /></span>
                <div><strong>{t.organiserRole}</strong><p>{t.organiserAccess}</p></div>
              </li>
              <li>
                <span className="pro-role-icon"><Icon name="artisans" /></span>
                <div><strong>{t.artisanRole}</strong><p>{t.artisanAccess}</p></div>
              </li>
            </ul>
          </div>
          <div className="pro-volunteer">
            <p>{t.volunteerCard}</p>
            <button type="button" className="btn-secondary" onClick={onVolunteer}>{t.volunteerCta}</button>
          </div>
        </aside>
      </main>
    </div>
  );
}

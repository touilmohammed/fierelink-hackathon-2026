/**
 * Formulaire d'inscription bénévole (M2) :
 * Nom, prénom, âge (18 ans minimum), numéro de téléphone et créneaux de disponibilité.
 */
import {
  type Lang,
  VOLUNTEER_TIME_SLOTS,
  VolunteerRegistrationInputSchema,
  type VolunteerRegistrationInput,
  type VolunteerTimeSlot,
} from "@fierelink/shared";
import { useRef, useState, type FormEvent } from "react";
import { VOL, slotLabel } from "./i18n";

interface Props {
  fairId: string;
  lang: Lang;
  submitting: boolean;
  online: boolean;
  serverError?: string | null;
  onSubmit: (input: VolunteerRegistrationInput) => void;
}

function toggleItem<T>(list: T[], item: T): T[] {
  return list.includes(item) ? list.filter((x) => x !== item) : [...list, item];
}

export function Step1ProfileForm({ fairId, lang, submitting, online, serverError, onSubmit }: Props) {
  const [lastName, setLastName] = useState("");
  const [firstName, setFirstName] = useState("");
  const [ageStr, setAgeStr] = useState("");
  const [phone, setPhone] = useState("");
  const [availabilities, setAvailabilities] = useState<VolunteerTimeSlot[]>([]);
  const [invalidFields, setInvalidFields] = useState<string[]>([]);
  const form = useRef<HTMLFormElement>(null);
  const t = VOL[lang];

  const parsedAge = ageStr.trim() === "" ? NaN : Number(ageStr);
  const isUnderage = Number.isInteger(parsedAge) && parsedAge < 18;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setInvalidFields([]);

    const candidate = {
      fairId,
      lastName,
      firstName,
      age: parsedAge,
      phone,
      availabilities,
    };

    const result = VolunteerRegistrationInputSchema.safeParse(candidate);
    if (!result.success) {
      const invalid = result.error.issues.map((issue) => String(issue.path[0]));
      setInvalidFields(invalid);
      const firstInvalid = form.current?.querySelector<HTMLElement>(`[data-volunteer-field="${invalid[0]}"]`);
      firstInvalid?.focus();
      return;
    }

    onSubmit(result.data);
  };

  const errorFor = (field: string, message: string) => invalidFields.includes(field) &&
    <span id={`error-${field}`} className="error small">{message}</span>;

  return (
    <form ref={form} className="volunteer-form" onSubmit={handleSubmit} noValidate>
      <div>
        <h2>{t.joinTitle}</h2>
        <p className="muted small">
          {t.joinIntro}
        </p>
      </div>

      <div className="field-names">
        <div className="field">
          <label htmlFor="vol-lastname">{t.lastName}</label>
          <input
            id="vol-lastname" data-volunteer-field="lastName"
            aria-invalid={invalidFields.includes("lastName")} aria-describedby={invalidFields.includes("lastName") ? "error-lastName" : undefined}
            type="text"
            autoComplete="family-name"
            maxLength={80}
            value={lastName}
            onChange={(e) => {
              setLastName(e.target.value);
              setInvalidFields([]);
            }}
            required
          />
          {errorFor("lastName", t.errName)}
        </div>

        <div className="field">
          <label htmlFor="vol-firstname">{t.firstName}</label>
          <input
            id="vol-firstname" data-volunteer-field="firstName"
            aria-invalid={invalidFields.includes("firstName")} aria-describedby={invalidFields.includes("firstName") ? "error-firstName" : undefined}
            type="text"
            autoComplete="given-name"
            placeholder={t.firstNamePh} maxLength={80}
            value={firstName}
            onChange={(e) => {
              setFirstName(e.target.value);
              setInvalidFields([]);
            }}
            required
          />
          {errorFor("firstName", t.errName)}
        </div>
      </div>

      <div className="field-names">
        <div className="field">
          <label htmlFor="vol-age">{t.age}</label>
          <input
            id="vol-age" data-volunteer-field="age"
            aria-invalid={invalidFields.includes("age")} aria-describedby={invalidFields.includes("age") ? "error-age" : undefined}
            type="number"
            inputMode="numeric"
            min={18}
            max={99}
            placeholder="22"
            value={ageStr}
            onChange={(e) => {
              setAgeStr(e.target.value);
              setInvalidFields([]);
            }}
            required
          />
          {errorFor("age", t.errAge)}
        </div>

        <div className="field">
          <label htmlFor="vol-phone">{t.phone}</label>
          <input
            id="vol-phone" data-volunteer-field="phone"
            aria-invalid={invalidFields.includes("phone")} aria-describedby={invalidFields.includes("phone") ? "error-phone" : undefined}
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="06 12 34 56 78"
            value={phone}
            onChange={(e) => {
              setPhone(e.target.value);
              setInvalidFields([]);
            }}
            required
          />
          {errorFor("phone", t.errPhone)}
        </div>
      </div>

      {isUnderage && (
        <div className="age-alert" role="alert">
          <strong>{t.ageMinTitle}</strong>
          <span className="small">{t.ageMinText}</span>
        </div>
      )}

      <div className="field">
        <span className="field-label">{t.availabilities}</span>
        <div className="chips chips-grid" role="group" aria-label={t.availabilities}
          aria-describedby={invalidFields.includes("availabilities") ? "error-availabilities" : undefined}>
          {VOLUNTEER_TIME_SLOTS.map((slot) => {
            const active = availabilities.includes(slot);
            return (
              <button
                key={slot} data-volunteer-field="availabilities"
                type="button"
                className={active ? "on" : ""}
                aria-pressed={active}
                onClick={() => {
                  setAvailabilities((prev) => toggleItem(prev, slot));
                  setInvalidFields([]);
                }}
              >
                {slotLabel(slot, lang)}
              </button>
            );
          })}
        </div>
        {errorFor("availabilities", t.errAvailability)}
      </div>

      {serverError && (
        <div className="error-box" role="alert">
          {serverError}
        </div>
      )}

      <button type="submit" className="btn-primary" disabled={submitting || !online || isUnderage}>
        {submitting ? t.submitting : t.submit}
      </button>
    </form>
  );
}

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
import { useState, type FormEvent } from "react";
import { VOL, slotLabel } from "./i18n";

interface Props {
  fairId: string;
  lang: Lang;
  submitting: boolean;
  serverError?: string | null;
  onSubmit: (input: VolunteerRegistrationInput) => void;
}

function toggleItem<T>(list: T[], item: T): T[] {
  return list.includes(item) ? list.filter((x) => x !== item) : [...list, item];
}

export function Step1ProfileForm({ fairId, lang, submitting, serverError, onSubmit }: Props) {
  const [lastName, setLastName] = useState("");
  const [firstName, setFirstName] = useState("");
  const [ageStr, setAgeStr] = useState("");
  const [phone, setPhone] = useState("");
  const [availabilities, setAvailabilities] = useState<VolunteerTimeSlot[]>([]);
  const [validationError, setValidationError] = useState<string | null>(null);
  const t = VOL[lang];

  const parsedAge = ageStr.trim() === "" ? NaN : Number(ageStr);
  const isUnderage = Number.isInteger(parsedAge) && parsedAge < 18;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setValidationError(null);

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
      setValidationError(t.errGeneric);
      return;
    }

    onSubmit(result.data);
  };

  const errorMessage = validationError ?? serverError;

  return (
    <form className="volunteer-form" onSubmit={handleSubmit} noValidate>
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
            id="vol-lastname"
            type="text"
            autoComplete="family-name"
            placeholder="Ex : Albertini"
            value={lastName}
            onChange={(e) => {
              setLastName(e.target.value);
              setValidationError(null);
            }}
            required
          />
        </div>

        <div className="field">
          <label htmlFor="vol-firstname">{t.firstName}</label>
          <input
            id="vol-firstname"
            type="text"
            autoComplete="given-name"
            placeholder={t.firstNamePh}
            value={firstName}
            onChange={(e) => {
              setFirstName(e.target.value);
              setValidationError(null);
            }}
            required
          />
        </div>
      </div>

      <div className="field-names">
        <div className="field">
          <label htmlFor="vol-age">{t.age}</label>
          <input
            id="vol-age"
            type="number"
            inputMode="numeric"
            min={18}
            max={99}
            placeholder="22"
            value={ageStr}
            onChange={(e) => {
              setAgeStr(e.target.value);
              setValidationError(null);
            }}
            required
          />
        </div>

        <div className="field">
          <label htmlFor="vol-phone">{t.phone}</label>
          <input
            id="vol-phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="06 12 34 56 78"
            value={phone}
            onChange={(e) => {
              setPhone(e.target.value);
              setValidationError(null);
            }}
            required
          />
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
        <div className="chips chips-grid" role="group" aria-label={t.availabilities}>
          {VOLUNTEER_TIME_SLOTS.map((slot) => {
            const active = availabilities.includes(slot);
            return (
              <button
                key={slot}
                type="button"
                className={active ? "on" : ""}
                aria-pressed={active}
                onClick={() => {
                  setAvailabilities((prev) => toggleItem(prev, slot));
                  setValidationError(null);
                }}
              >
                {slotLabel(slot, lang)}
              </button>
            );
          })}
        </div>
      </div>

      {errorMessage && (
        <div className="error-box" role="alert">
          ⚠️ {errorMessage}
        </div>
      )}

      <button type="submit" className="btn-primary" disabled={submitting || isUnderage}>
        {submitting ? t.submitting : t.submit}
      </button>
    </form>
  );
}

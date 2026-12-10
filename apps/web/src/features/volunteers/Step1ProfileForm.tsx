/**
 * Écran 1 (M2) — Profil rapide du bénévole (< 60s).
 * Inscription réservée aux bénévoles majeurs (18 ans et plus).
 */
import {
  VOLUNTEER_LANGUAGES,
  VOLUNTEER_SKILLS,
  VOLUNTEER_TIME_SLOTS,
  VolunteerProfileInputSchema,
  type Lang,
  type VolunteerLanguage,
  type VolunteerProfileInput,
  type VolunteerSkill,
  type VolunteerTimeSlot,
} from "@fierelink/shared";
import { useState, type FormEvent } from "react";
import { SKILL_LABELS, SPOKEN_LABELS, VOL, slotLabel } from "./i18n";

interface Props {
  fairId: string;
  lang: Lang;
  initialValues?: Partial<VolunteerProfileInput>;
  submitting: boolean;
  serverError?: string | null;
  onSubmit: (input: VolunteerProfileInput) => void;
}

function toggleItem<T>(list: T[], item: T): T[] {
  return list.includes(item) ? list.filter((x) => x !== item) : [...list, item];
}

export function Step1ProfileForm({ fairId, lang, initialValues, submitting, serverError, onSubmit }: Props) {
  const [firstName, setFirstName] = useState(initialValues?.firstName ?? "");
  const [ageStr, setAgeStr] = useState(initialValues?.age ? String(initialValues.age) : "");
  const [skills, setSkills] = useState<VolunteerSkill[]>(initialValues?.skills ?? []);
  const [availabilities, setAvailabilities] = useState<VolunteerTimeSlot[]>(initialValues?.availabilities ?? []);
  const [languages, setLanguages] = useState<VolunteerLanguage[]>(initialValues?.languages ?? ["fr"]);
  const [validationError, setValidationError] = useState<string | null>(null);
  const t = VOL[lang];

  const parsedAge = ageStr.trim() === "" ? NaN : Number(ageStr);
  const isUnderage = Number.isInteger(parsedAge) && parsedAge < 18;

  const handleAgeChange = (val: string) => {
    setAgeStr(val);
    setValidationError(null);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    const candidate = {
      fairId,
      firstName,
      age: parsedAge,
      skills,
      availabilities,
      interests: initialValues?.interests ?? [],
      languages: languages.length > 0 ? languages : (["fr"] as VolunteerLanguage[]),
    };

    const result = VolunteerProfileInputSchema.safeParse(candidate);
    if (!result.success) {
      const field = result.error.issues[0]?.path[0];
      setValidationError(
        field === "firstName" ? t.errFirstName : field === "age" ? t.errAge : field === "skills" ? t.errSkills : field === "availabilities" ? t.errSlots : t.errGeneric,
      );
      return;
    }

    onSubmit(result.data);
  };

  const errorMessage = validationError ?? serverError;

  return (
    <form className="volunteer-form" onSubmit={handleSubmit} noValidate>
      <div>
        <h2>{t.joinTitle}</h2>
        <p className="muted small">{t.joinIntro}</p>
      </div>

      <div className="field-row">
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
            onChange={(e) => handleAgeChange(e.target.value)}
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
        <span className="field-label">{t.skills}</span>
        <div className="chips chips-grid" role="group" aria-label={t.skills}>
          {VOLUNTEER_SKILLS.map((skill) => {
            const active = skills.includes(skill);
            return (
              <button
                key={skill}
                type="button"
                className={active ? "on" : ""}
                aria-pressed={active}
                onClick={() => {
                  setSkills((prev) => toggleItem(prev, skill));
                  setValidationError(null);
                }}
              >
                {SKILL_LABELS[skill][lang]}
              </button>
            );
          })}
        </div>
      </div>

      <div className="field">
        <span className="field-label">{t.slots}</span>
        <div className="chips chips-grid" role="group" aria-label={t.slots}>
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

      <div className="field">
        <span className="field-label">{t.spoken}</span>
        <div className="chips chips-grid" role="group" aria-label={t.spoken}>
          {VOLUNTEER_LANGUAGES.map((l) => {
            const active = languages.includes(l);
            return (
              <button
                key={l}
                type="button"
                className={active ? "on" : ""}
                aria-pressed={active}
                onClick={() => setLanguages((prev) => toggleItem(prev, l))}
              >
                {SPOKEN_LABELS[l][lang]}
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

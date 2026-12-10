/**
 * Écran 1 (M2) — Profil rapide du bénévole (< 60s).
 * Inscription réservée aux bénévoles majeurs (18 ans et plus).
 */
import {
  VOLUNTEER_LANGUAGES,
  VOLUNTEER_LANGUAGE_LABELS,
  VOLUNTEER_SKILLS,
  VOLUNTEER_SKILL_LABELS,
  VOLUNTEER_TIME_SLOTS,
  VOLUNTEER_TIME_SLOT_LABELS,
  VolunteerProfileInputSchema,
  type VolunteerLanguage,
  type VolunteerProfileInput,
  type VolunteerSkill,
  type VolunteerTimeSlot,
} from "@fierelink/shared";
import { useState, type FormEvent } from "react";

interface Props {
  fairId: string;
  initialValues?: Partial<VolunteerProfileInput>;
  submitting: boolean;
  serverError?: string | null;
  onSubmit: (input: VolunteerProfileInput) => void;
}

function toggleItem<T>(list: T[], item: T): T[] {
  return list.includes(item) ? list.filter((x) => x !== item) : [...list, item];
}

export function Step1ProfileForm({ fairId, initialValues, submitting, serverError, onSubmit }: Props) {
  const [firstName, setFirstName] = useState(initialValues?.firstName ?? "");
  const [ageStr, setAgeStr] = useState(initialValues?.age ? String(initialValues.age) : "");
  const [skills, setSkills] = useState<VolunteerSkill[]>(initialValues?.skills ?? []);
  const [availabilities, setAvailabilities] = useState<VolunteerTimeSlot[]>(initialValues?.availabilities ?? []);
  const [languages, setLanguages] = useState<VolunteerLanguage[]>(initialValues?.languages ?? ["fr"]);
  const [validationError, setValidationError] = useState<string | null>(null);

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
      setValidationError(result.error.issues[0]?.message ?? "Vérifie les informations saisies.");
      return;
    }

    onSubmit(result.data);
  };

  const errorMessage = validationError ?? serverError;

  return (
    <form className="volunteer-form" onSubmit={handleSubmit} noValidate>
      <div>
        <h2>Rejoindre l'équipe bénévole</h2>
        <p className="muted small">Moins de 90 secondes : dis-nous qui tu es et quand tu es libre (18 ans min.).</p>
      </div>

      <div className="field-row">
        <div className="field">
          <label htmlFor="vol-firstname">Prénom</label>
          <input
            id="vol-firstname"
            type="text"
            autoComplete="given-name"
            placeholder="Ex : Ghjulia"
            value={firstName}
            onChange={(e) => {
              setFirstName(e.target.value);
              setValidationError(null);
            }}
            required
          />
        </div>

        <div className="field">
          <label htmlFor="vol-age">Âge</label>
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
          <strong>Âge minimum : 18 ans</strong>
          <span className="small">L'inscription bénévole est réservée aux personnes majeures.</span>
        </div>
      )}

      <div className="field">
        <span className="field-label">Ce que tu sais ou aimes faire</span>
        <div className="chips chips-grid" role="group" aria-label="Compétences">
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
                {VOLUNTEER_SKILL_LABELS[skill]}
              </button>
            );
          })}
        </div>
      </div>

      <div className="field">
        <span className="field-label">Tes disponibilités</span>
        <div className="chips chips-grid" role="group" aria-label="Disponibilités">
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
                {VOLUNTEER_TIME_SLOT_LABELS[slot]}
              </button>
            );
          })}
        </div>
      </div>

      <div className="field">
        <span className="field-label">Langues parlées (optionnel)</span>
        <div className="chips chips-grid" role="group" aria-label="Langues parlées">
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
                {VOLUNTEER_LANGUAGE_LABELS[l]}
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
        {submitting ? "Recherche des meilleures missions…" : "Voir mes 3 missions recommandées →"}
      </button>
    </form>
  );
}

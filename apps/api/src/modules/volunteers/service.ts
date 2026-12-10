/**
 * Service métier M2 (bénévoles & matching).
 * Interroge le microservice Python FastAPI (/match) avec bascule automatique
 * sur un calcul TypeScript strictement équivalent si le service est indisponible
 * ou dépasse le délai de 2 secondes.
 */
import {
  VOLUNTEER_TIME_SLOT_LABELS,
  type AcceptMissionInput,
  type Shift,
  type ShiftMatch,
  type VolunteerAssignment,
  type VolunteerPass,
  type VolunteerProfile,
  type VolunteerProfileInput,
  type VolunteerRosterEntry,
  type VolunteerSkill,
} from "@fierelink/shared";
import { buildPlanning, type VolunteerPlanning } from "@fierelink/shared";
import { randomUUID } from "node:crypto";
import { getOrInitFairShifts, type VolunteerStore } from "./mockData";

const MATCHING_TIMEOUT_MS = 2000;

const SKILL_REASON_PHRASES: Record<VolunteerSkill, string> = {
  accueil_badges: "l'accueil et la remise des badges",
  bar_buvette: "le bar et la buvette",
  cuisine: "la cuisine et la restauration",
  montage_barnums: "le montage des barnums",
  parking_securite: "le parking et la sécurité",
  animation: "l'animation",
};

interface PythonMatchResponse {
  top_matches?: Array<{
    shift_id: string;
    score: number;
    match_reason: string;
  }>;
}

function buildMatchReason(
  shift: Shift,
  hasSkill: boolean,
  urgencyPts: number,
  languageBonus: boolean,
  interestBonus: boolean,
): string {
  const slotLabel = (VOLUNTEER_TIME_SLOT_LABELS[shift.timeSlot] ?? shift.timeSlot).toLowerCase();
  const clauses: string[] = [`Tu es disponible ${slotLabel}`];

  if (hasSkill) {
    clauses.push(`tu maîtrises ${SKILL_REASON_PHRASES[shift.requiredSkill] ?? shift.requiredSkill}`);
  }
  if (languageBonus) {
    clauses.push("ton atout en langues est précieux face au public");
  } else if (interestBonus) {
    clauses.push("la mission correspond à tes centres d'intérêt");
  }

  if (urgencyPts >= 20) {
    clauses.push("ce poste est prioritaire");
  } else if (urgencyPts > 0 && clauses.length === 1) {
    clauses.push("des places restent à pourvoir sur ce créneau");
  }

  if (clauses.length === 1) return `${clauses[0]}.`;
  if (clauses.length === 2) return `${clauses[0]} et ${clauses[1]}.`;
  return `${clauses.slice(0, -1).join(", ")} et ${clauses[clauses.length - 1]}.`;
}

/**
 * Points d'urgence (0 à 35) = 35 × places restantes / places totales, arrondi au plus proche (0,5 vers le haut).
 * Calcul en entiers : identique au service Python (urgency_points dans main.py). Les arrondis flottants
 * divergeaient (Python arrondit 24,5 à 24, JavaScript à 25).
 */
export function urgencyPoints(spotsRemaining: number, spotsTotal: number): number {
  if (spotsTotal <= 0) return 0;
  const remaining = Math.min(spotsTotal, Math.max(0, spotsRemaining));
  return Math.floor((70 * remaining + spotsTotal) / (2 * spotsTotal));
}

/** Calcul de fallback en TypeScript utilisant exactement les mêmes règles que services/matching/main.py. */
export function computeTopMatchesFallback(
  profile: Pick<VolunteerProfileInput, "skills" | "availabilities" | "interests" | "languages">,
  shifts: Shift[],
  limit = 3,
): ShiftMatch[] {
  const profileInterests = new Set(
    (profile.interests ?? []).map((i) => i.trim().toLowerCase()).filter(Boolean),
  );
  const speaksBonusLang = profile.languages.some((l) => l === "co" || l === "en");

  const scored: ShiftMatch[] = [];

  for (const shift of shifts) {
    // 1. Filtre bloquant : créneau indisponible ou complet
    if (!profile.availabilities.includes(shift.timeSlot) || shift.spotsRemaining <= 0) {
      continue;
    }

    let score = 0;

    // 2. Compétence exacte (+45 pts)
    const hasSkill = profile.skills.includes(shift.requiredSkill);
    if (hasSkill) score += 45;

    // 3. Urgence du poste (jusqu'à +35 pts)
    const urgencyPts = urgencyPoints(shift.spotsRemaining, shift.spotsTotal);
    score += urgencyPts;

    // 4. Affinité / Langues (+20 pts)
    const languageBonus = shift.publicFacing && speaksBonusLang;
    const interestBonus = shift.tags.some((t) => profileInterests.has(t.trim().toLowerCase()));
    if (languageBonus || interestBonus) {
      score += 20;
    }

    score = Math.min(100, score);

    scored.push({
      shift,
      score,
      matchReason: buildMatchReason(shift, hasSkill, urgencyPts, languageBonus, interestBonus),
    });
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    const ratioDiff = b.shift.spotsRemaining / b.shift.spotsTotal - a.shift.spotsRemaining / a.shift.spotsTotal;
    if (ratioDiff !== 0) return ratioDiff;
    return a.shift.id.localeCompare(b.shift.id);
  });

  return scored.slice(0, limit);
}

/** Appelle le microservice Python FastAPI (/match) avec timeout de 2s, sinon fallback TS. */
export async function matchVolunteerToShifts(
  profile: VolunteerProfile,
  shifts: Shift[],
  matchingUrl = process.env.MATCHING_SERVICE_URL ?? "http://localhost:8000",
): Promise<{ matches: ShiftMatch[]; source: "python" | "fallback_ts" }> {
  const endpoint = `${matchingUrl.replace(/\/$/, "")}/match`;
  const payload = {
    profile: {
      fair_id: profile.fairId,
      first_name: profile.firstName,
      age: profile.age,
      skills: profile.skills,
      availabilities: profile.availabilities,
      interests: profile.interests ?? [],
      languages: profile.languages,
    },
    shifts: shifts.map((s) => ({
      id: s.id,
      title: s.title,
      zone: s.zone,
      time_slot: s.timeSlot,
      required_skill: s.requiredSkill,
      spots_total: s.spotsTotal,
      spots_remaining: s.spotsRemaining,
      public_facing: s.publicFacing,
      tags: s.tags,
    })),
  };

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(MATCHING_TIMEOUT_MS),
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} du service matching`);
    }

    const data = (await res.json()) as PythonMatchResponse;
    if (!Array.isArray(data.top_matches)) {
      throw new Error("Réponse invalide du service matching");
    }

    const shiftMap = new Map(shifts.map((s) => [s.id, s]));
    const matches: ShiftMatch[] = [];
    for (const item of data.top_matches) {
      const shift = shiftMap.get(item.shift_id);
      if (!shift) continue;
      matches.push({
        shift,
        score: Math.min(100, Math.max(0, Math.round(item.score))),
        matchReason: item.match_reason,
      });
    }

    return { matches, source: "python" };
  } catch (err) {
    console.warn("[matching] Bascule sur le fallback TypeScript :", (err as Error).message);
    return {
      matches: computeTopMatchesFallback(profile, shifts),
      source: "fallback_ts",
    };
  }
}

export async function registerAndMatch(
  store: VolunteerStore,
  input: VolunteerProfileInput,
  matchingUrl?: string,
): Promise<{ volunteer: VolunteerProfile; matches: ShiftMatch[]; source: "python" | "fallback_ts" }> {
  const volunteer: VolunteerProfile = {
    ...input,
    interests: input.interests ?? [],
    id: randomUUID(),
    accessToken: randomUUID(),
    createdAt: new Date().toISOString(),
  };

  store.volunteersByToken.set(volunteer.accessToken, volunteer);
  const shifts = getOrInitFairShifts(store, input.fairId);
  const { matches, source } = await matchVolunteerToShifts(volunteer, shifts, matchingUrl);
  store.matchesByVolunteerId.set(volunteer.id, matches);

  return { volunteer, matches, source };
}

export class VolunteerConflictError extends Error {}
export class VolunteerNotFoundError extends Error {}
/** Mission qui n'a pas été proposée à ce bénévole par le matching. */
export class VolunteerNotProposedError extends Error {}

export function acceptMission(store: VolunteerStore, input: AcceptMissionInput): VolunteerPass {
  const volunteer = store.volunteersByToken.get(input.accessToken);
  if (!volunteer || volunteer.id !== input.volunteerId || volunteer.fairId !== input.fairId) {
    throw new VolunteerNotFoundError("Profil bénévole introuvable");
  }

  const shifts = getOrInitFairShifts(store, input.fairId);
  const shift = shifts.find((s) => s.id === input.shiftId);
  if (!shift) {
    throw new VolunteerNotFoundError("Créneau introuvable");
  }

  const previous = store.assignmentsByVolunteerId.get(volunteer.id);
  if (previous && previous.shiftId === shift.id && previous.status === "accepted") {
    return { volunteer, assignment: previous, shift, accessToken: volunteer.accessToken };
  }

  if (shift.spotsRemaining <= 0) {
    throw new VolunteerConflictError("Plus aucune place disponible sur ce créneau");
  }

  // Le score et la raison viennent du matching fait ici, pas de la requête : un client ne peut ni
  // les falsifier ni choisir une mission qui ne lui a pas été proposée.
  const proposed = store.matchesByVolunteerId.get(volunteer.id)?.find((m) => m.shift.id === shift.id);
  if (!proposed) {
    throw new VolunteerNotProposedError("Cette mission ne vous a pas été proposée");
  }

  // Si le bénévole change de mission avant confirmation finale, libérer l'ancien créneau
  if (previous && previous.status === "accepted") {
    const prevShift = shifts.find((s) => s.id === previous.shiftId);
    if (prevShift && prevShift.spotsRemaining < prevShift.spotsTotal) {
      prevShift.spotsRemaining += 1;
    }
  }

  shift.spotsRemaining -= 1;

  const assignment: VolunteerAssignment = {
    id: randomUUID(),
    fairId: input.fairId,
    volunteerId: volunteer.id,
    shiftId: shift.id,
    status: "accepted",
    matchScore: proposed.score,
    matchReason: proposed.matchReason,
    createdAt: new Date().toISOString(),
  };

  store.assignmentsByVolunteerId.set(volunteer.id, assignment);

  return {
    volunteer,
    assignment,
    shift: { ...shift },
    accessToken: volunteer.accessToken,
  };
}

export function getPassByAccessToken(store: VolunteerStore, accessToken: string): VolunteerPass {
  const volunteer = store.volunteersByToken.get(accessToken);
  if (!volunteer) {
    throw new VolunteerNotFoundError("Pass bénévole introuvable");
  }

  const assignment = store.assignmentsByVolunteerId.get(volunteer.id);
  if (!assignment) {
    throw new VolunteerNotFoundError("Aucune mission acceptée pour ce bénévole");
  }

  const shifts = getOrInitFairShifts(store, volunteer.fairId);
  const shift = shifts.find((s) => s.id === assignment.shiftId);
  if (!shift) {
    throw new VolunteerNotFoundError("Créneau associé introuvable");
  }

  return {
    volunteer,
    assignment,
    shift: { ...shift },
    accessToken: volunteer.accessToken,
  };
}

/**
 * Planning de l'organisateur : postes, places pourvues et prénoms des inscrits.
 * Volontairement minimal : ni âge, ni jeton d'accès, ni compétences déclarées.
 */
export function getPlanning(store: VolunteerStore, fairId: string): VolunteerPlanning {
  const shifts = getOrInitFairShifts(store, fairId);
  const volunteers = new Map([...store.volunteersByToken.values()].map((v) => [v.id, v]));
  const accepted = [...store.assignmentsByVolunteerId.values()]
    .filter((a) => a.fairId === fairId && a.status === "accepted")
    .flatMap((a) => {
      const v = volunteers.get(a.volunteerId);
      return v ? [{ shiftId: a.shiftId, firstName: v.firstName, acceptedAt: a.createdAt }] : [];
    });
  return { fairId, rows: buildPlanning(shifts, accepted) };
}

/**
 * Liste des inscrits d'une foire pour l'organisateur (du plus récent au plus ancien) :
 * coordonnées pour l'appeler ou l'ajouter au groupe WhatsApp, et mission acceptée s'il y en a une.
 * Le jeton d'accès au pass n'est jamais renvoyé.
 */
export function listVolunteers(store: VolunteerStore, fairId: string): VolunteerRosterEntry[] {
  const shifts = new Map(getOrInitFairShifts(store, fairId).map((s) => [s.id, s]));
  return [...store.volunteersByToken.values()]
    .filter((v) => v.fairId === fairId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map(({ accessToken: _token, ...volunteer }) => {
      const assignment = store.assignmentsByVolunteerId.get(volunteer.id);
      const shift = assignment?.status === "accepted" ? shifts.get(assignment.shiftId) : undefined;
      return shift
        ? { ...volunteer, mission: { id: shift.id, title: shift.title, zone: shift.zone, timeSlot: shift.timeSlot } }
        : volunteer;
    });
}

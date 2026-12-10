/**
 * Types, constantes et schémas Zod partagés du module M2 (bénévoles & matching).
 * Utilisés par le front (apps/web) et l'API (apps/api).
 */
import { z } from "zod";

// ---------- Compétences ----------

export const VOLUNTEER_SKILLS = [
  "accueil_badges",
  "bar_buvette",
  "cuisine",
  "montage_barnums",
  "parking_securite",
  "animation",
] as const;

export const VolunteerSkillSchema = z.enum(VOLUNTEER_SKILLS);
export type VolunteerSkill = z.infer<typeof VolunteerSkillSchema>;

export const VOLUNTEER_SKILL_LABELS: Record<VolunteerSkill, string> = {
  accueil_badges: "Accueil & badges",
  bar_buvette: "Bar & buvette",
  cuisine: "Cuisine & restauration",
  montage_barnums: "Montage & barnums",
  parking_securite: "Parking & sécurité",
  animation: "Animation",
};

// ---------- Créneaux ----------

export const VOLUNTEER_TIME_SLOTS = [
  "vendredi_soir",
  "samedi_matin",
  "samedi_aprem",
  "dimanche_matin",
  "dimanche_aprem",
] as const;

export const VolunteerTimeSlotSchema = z.enum(VOLUNTEER_TIME_SLOTS);
export type VolunteerTimeSlot = z.infer<typeof VolunteerTimeSlotSchema>;

export const VOLUNTEER_TIME_SLOT_LABELS: Record<VolunteerTimeSlot, string> = {
  vendredi_soir: "Vendredi soir",
  samedi_matin: "Samedi matin",
  samedi_aprem: "Samedi après-midi",
  dimanche_matin: "Dimanche matin",
  dimanche_aprem: "Dimanche après-midi",
};

// ---------- Langues ----------

export const VOLUNTEER_LANGUAGES = ["fr", "co", "en", "it"] as const;

export const VolunteerLanguageSchema = z.enum(VOLUNTEER_LANGUAGES);
export type VolunteerLanguage = z.infer<typeof VolunteerLanguageSchema>;

export const VOLUNTEER_LANGUAGE_LABELS: Record<VolunteerLanguage, string> = {
  fr: "Français",
  co: "Corse",
  en: "Anglais",
  it: "Italien",
};

// ---------- Profil Bénévole ----------

const VolunteerProfileBaseSchema = z.object({
  fairId: z.string().trim().min(1),
  lastName: z.string().trim().min(2, "Le nom doit contenir au moins 2 caractères").max(80),
  firstName: z.string().trim().min(2, "Le prénom doit contenir au moins 2 caractères").max(80),
  /** Pour que l'organisateur appelle le bénévole ou l'ajoute au groupe WhatsApp de dispatch. */
  phone: z
    .string()
    .trim()
    .regex(/^[+\d][\d\s.-]{8,19}$/, "Numéro de téléphone invalide (ex : 06 12 34 56 78)"),
  age: z
    .number()
    .int()
    .min(18, "Vous devez être majeur (18 ans minimum) pour être bénévole")
    .max(99, "L'âge maximum est de 99 ans"),
  skills: z.array(VolunteerSkillSchema).min(1, "Sélectionne au moins une compétence"),
  availabilities: z.array(VolunteerTimeSlotSchema).min(1, "Sélectionne au moins un créneau"),
  interests: z.array(z.string().trim().min(1)).optional().default([]),
  languages: z.array(VolunteerLanguageSchema).default(["fr"]),
});

export const VolunteerProfileInputSchema = VolunteerProfileBaseSchema;
export type VolunteerProfileInput = z.infer<typeof VolunteerProfileInputSchema>;

export const VolunteerProfileSchema = VolunteerProfileBaseSchema.extend({
  id: z.string(),
  accessToken: z.string(),
  createdAt: z.string(),
});
export type VolunteerProfile = z.infer<typeof VolunteerProfileSchema>;

// ---------- Créneaux / Postes (Shifts) ----------

export const ShiftSchema = z.object({
  id: z.string(),
  fairId: z.string(),
  siteId: z.string().optional(),
  title: z.string().min(1),
  zone: z.string().min(1),
  timeSlot: VolunteerTimeSlotSchema,
  requiredSkill: VolunteerSkillSchema,
  spotsTotal: z.number().int().positive(),
  spotsRemaining: z.number().int().min(0),
  publicFacing: z.boolean(),
  tags: z.array(z.string()).default([]),
  instructions: z.string().optional(),
  lat: z.number().optional(),
  lng: z.number().optional(),
});
export type Shift = z.infer<typeof ShiftSchema>;

// ---------- Matching ----------

export const ShiftMatchSchema = z.object({
  shift: ShiftSchema,
  score: z.number().int().min(0).max(100),
  matchReason: z.string().min(1),
});
export type ShiftMatch = z.infer<typeof ShiftMatchSchema>;

export const RegisterAndMatchResponseSchema = z.object({
  volunteer: VolunteerProfileSchema,
  matches: z.array(ShiftMatchSchema),
  source: z.enum(["python", "fallback_ts"]).optional(),
});
export type RegisterAndMatchResponse = z.infer<typeof RegisterAndMatchResponseSchema>;

// ---------- Affectations & Pass ----------

export const ASSIGNMENT_STATUSES = ["accepted", "reassigned", "cancelled"] as const;
export const AssignmentStatusSchema = z.enum(ASSIGNMENT_STATUSES);
export type AssignmentStatus = z.infer<typeof AssignmentStatusSchema>;

export const AcceptMissionInputSchema = z.object({
  fairId: z.string().trim().min(1),
  volunteerId: z.string().trim().min(1),
  accessToken: z.string().trim().min(1),
  shiftId: z.string().trim().min(1),
  matchScore: z.number().int().min(0).max(100),
  matchReason: z.string().trim().min(1),
});
export type AcceptMissionInput = z.infer<typeof AcceptMissionInputSchema>;

export const VolunteerAssignmentSchema = z.object({
  id: z.string(),
  fairId: z.string(),
  volunteerId: z.string(),
  shiftId: z.string(),
  status: AssignmentStatusSchema,
  matchScore: z.number().int().min(0).max(100),
  matchReason: z.string(),
  createdAt: z.string(),
});
export type VolunteerAssignment = z.infer<typeof VolunteerAssignmentSchema>;

export const VolunteerPassSchema = z.object({
  volunteer: VolunteerProfileSchema,
  assignment: VolunteerAssignmentSchema,
  shift: ShiftSchema,
  accessToken: z.string(),
});
export type VolunteerPass = z.infer<typeof VolunteerPassSchema>;

// ---------- Liste des inscrits (organisateur) ----------

/** Un inscrit vu par l'organisateur : coordonnées et mission acceptée, jamais le jeton d'accès au pass. */
export type VolunteerRosterEntry = Omit<VolunteerProfile, "accessToken"> & {
  mission?: Pick<Shift, "id" | "title" | "zone" | "timeSlot">;
};

export interface VolunteerRoster {
  fairId: string;
  volunteers: VolunteerRosterEntry[];
}

/**
 * Types, constantes et schémas Zod partagés du module M2 (inscription bénévoles).
 * Utilisés par le front (apps/web) et l'API (apps/api).
 */
import { z } from "zod";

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

// ---------- Créneaux de disponibilité ----------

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

// ---------- Inscription Bénévole ----------

export const VolunteerRegistrationInputSchema = z.object({
  fairId: z.string().trim().min(1),
  lastName: z.string().trim().min(2, "Le nom doit contenir au moins 2 caractères").max(80),
  firstName: z.string().trim().min(2, "Le prénom doit contenir au moins 2 caractères").max(80),
  age: z
    .number()
    .int()
    .min(18, "Vous devez être majeur (18 ans minimum) pour être bénévole")
    .max(99, "L'âge maximum est de 99 ans"),
  phone: z
    .string()
    .trim()
    .regex(/^[+\d][\d\s.-]{8,19}$/, "Numéro de téléphone invalide (ex : 06 12 34 56 78)"),
  availabilities: z.array(VolunteerTimeSlotSchema).min(1, "Sélectionne au moins un créneau"),
});
export type VolunteerRegistrationInput = z.infer<typeof VolunteerRegistrationInputSchema>;

export const VolunteerRegistrationSchema = VolunteerRegistrationInputSchema.extend({
  id: z.string(),
  createdAt: z.string(),
});
export type VolunteerRegistration = z.infer<typeof VolunteerRegistrationSchema>;

// ---------- Créneaux / Postes (planning organisateur) ----------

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

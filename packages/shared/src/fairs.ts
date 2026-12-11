/**
 * Foires créées par l'organisateur (en plus de la Festa de démonstration).
 * Version minimale : nom, dates, lieu principal, description courte. Le reste (site, modèle de stands)
 * prend des valeurs par défaut ; la foire démarre vide.
 */
import { z } from "zod";

/** Date au format AAAA-MM-JJ, réelle (pas de 31 février), entre 2000 et 2100. */
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((s) => {
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s && d.getUTCFullYear() >= 2000 && d.getUTCFullYear() <= 2100;
}, "date_invalide");

export const NEW_FAIR_LIMITS = { name: 80, place: 80, description: 280, days: 31 } as const;

export const NewFairInputSchema = z.object({
  name: z.string().trim().min(2).max(NEW_FAIR_LIMITS.name),
  startDate: isoDate,
  endDate: isoDate,
  place: z.string().trim().min(2).max(NEW_FAIR_LIMITS.place),
  description: z.string().trim().max(NEW_FAIR_LIMITS.description).optional().default(""),
}).strict()
  .refine((f) => f.endDate >= f.startDate, { path: ["endDate"], message: "fin_avant_debut" })
  .refine((f) => (Date.parse(f.endDate) - Date.parse(f.startDate)) / 86_400_000 < NEW_FAIR_LIMITS.days, { path: ["endDate"], message: "trop_long" });
export type NewFairInput = z.input<typeof NewFairInputSchema>;

export interface CreatedFair {
  /** Identifiant unique généré par le serveur (lettres, chiffres, tirets). */
  key: string;
  name: string;
  startDate: string;
  endDate: string;
  place: string;
  description: string;
  /** Coordonnées du lieu principal (géocodage du lieu, sinon centre de la Corse). */
  lat: number;
  lng: number;
  createdAt: string;
}

/** Modèle de stands appliqué aux foires créées (celui de la Festa). */
export const DEFAULT_FAIR_TEMPLATE = "foire-rurale-corse";

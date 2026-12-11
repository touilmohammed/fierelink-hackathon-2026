/**
 * Demande de visuel : liste blanche stricte (aucun champ libre, aucun texte saisi).
 * Les textes affichés viennent tous des données de la foire, côté serveur.
 */
import { LANGS } from "@fierelink/shared";
import { z } from "zod";

export const VISUAL_FORMATS = { carre: { width: 1080, height: 1080 }, story: { width: 1080, height: 1920 } } as const;
export type VisualFormat = keyof typeof VISUAL_FORMATS;

export const VisualRequestSchema = z
  .object({
    format: z.enum(["carre", "story"]),
    lang: z.enum(LANGS),
    /** Identifiants de créneaux du programme (1 à 3) ; absent : les 3 premiers. */
    highlights: z.array(z.string().regex(/^[A-Za-z0-9_-]{1,80}$/)).min(1).max(3).optional(),
    /** Cible du QR code : inscription bénévole (par défaut) ou page publique de la foire. */
    target: z.enum(["benevole", "public"]).default("benevole"),
  })
  .strict();
export type VisualRequest = z.infer<typeof VisualRequestSchema>;

/** Longueurs maximales des textes posés sur l'image (au-delà : coupés avec « … »). */
export const MAX = { fairName: 70, place: 48, title: 56, sites: 80, caption: 1200 } as const;

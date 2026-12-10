/**
 * Programme de la foire (module 1) : démonstrations, concerts, animations, repas, cérémonies.
 * Les horaires sont en heure locale de la foire, au format « AAAA-MM-JJTHH:mm » (sans fuseau) :
 * c'est l'heure affichée sur l'affiche, et elle se compare comme une chaîne.
 */
import { z } from "zod";

export const PROGRAM_KINDS = ["demonstration", "concert", "animation", "repas", "ceremonie"] as const;
export type ProgramKind = (typeof PROGRAM_KINDS)[number];

const localDateTime = z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, "Format attendu : AAAA-MM-JJTHH:mm");

export const ProgramItemInputSchema = z
  .object({
    siteId: z.string().uuid(),
    title: z.string().trim().min(1).max(120),
    kind: z.enum(PROGRAM_KINDS),
    start: localDateTime,
    end: localDateTime,
    lat: z.number().min(-90).max(90),
    lng: z.number().min(-180).max(180),
    /** Stand où se tient le créneau (démonstration d'un exposant), sinon null. */
    standId: z.string().nullable().default(null),
    /** Lieu lisible : nom du stand ou de la zone (« Place du village »). */
    placeLabel: z.string().trim().max(120).nullable().default(null),
    description: z.string().trim().max(500).nullable().default(null),
  })
  .refine((p) => p.end > p.start, { message: "La fin doit être après le début", path: ["end"] });
export type ProgramItemInput = z.infer<typeof ProgramItemInputSchema>;
export type ProgramItem = ProgramItemInput & { id: string; fairId: string };

/** Ordre d'affichage : chronologique, puis par titre. */
export function sortProgram<T extends Pick<ProgramItem, "start" | "title">>(items: T[]): T[] {
  return [...items].sort((a, b) => a.start.localeCompare(b.start) || a.title.localeCompare(b.title, "fr"));
}

/** Jours couverts par le programme (AAAA-MM-JJ), dans l'ordre. */
export function programDays(items: Pick<ProgramItem, "start">[]): string[] {
  return [...new Set(items.map((i) => i.start.slice(0, 10)))].sort();
}

/** Heure locale de l'appareil au format du programme. */
export function toLocalDateTime(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

/** Ce qui se passe maintenant, et les prochains créneaux (dans la journée en cours). */
export function nowAndNext<T extends Pick<ProgramItem, "start" | "end" | "title">>(items: T[], now: string, nextCount = 3) {
  const sorted = sortProgram(items);
  const today = now.slice(0, 10);
  return {
    now: sorted.filter((i) => i.start <= now && now < i.end),
    next: sorted.filter((i) => i.start > now && i.start.slice(0, 10) === today).slice(0, nextCount),
  };
}

/** Durée en minutes entre deux horaires du programme. */
export function durationMinutes(start: string, end: string): number {
  return Math.round((Date.parse(`${end}:00Z`) - Date.parse(`${start}:00Z`)) / 60_000);
}

/** Ajoute des minutes à un horaire du programme (calcul en UTC fictif : pas de changement d'heure). */
export function addMinutes(start: string, minutes: number): string {
  return new Date(Date.parse(`${start}:00Z`) + minutes * 60_000).toISOString().slice(0, 16);
}

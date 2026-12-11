/**
 * Données d'une foire pour un visuel : nom, dates, lieux et programme.
 * Le programme vient du plan enregistré par l'organisateur (fair_plans) s'il existe,
 * sinon du jeu de démonstration (supabase/seed), comme côté front.
 * Tout ce texte est saisi par des personnes : il est traité comme donnée non fiable
 * (jamais interprété comme HTML ni comme instruction).
 */
import { sortProgram } from "@fierelink/shared";
import { z } from "zod";
import festa from "../../../../../supabase/seed/demo-festa-legnu.json" with { type: "json" };
import sagra from "../../../../../supabase/seed/demo-sagra-barbagia.json" with { type: "json" };

interface SeedEntry { siteId: string; kind: string; start: string; end: string; title: string; standSlot?: string; zoneType?: string }
interface Seed {
  fair: { name: string; startDate: string; endDate: string };
  sites: { id: string; name: string }[];
  stands: { siteId: string; slot: string; name: string }[];
  zones: { siteId: string; type: string; label: string }[];
  program: SeedEntry[];
}

/** Foires connues (mêmes clés que /api/fairs/:key/plan et ?demo= côté front). */
export const VISUAL_FAIRS = {
  festa: { seed: festa as unknown as Seed, volunteerFairId: "festa-legnu-demo" },
  sagra: { seed: sagra as unknown as Seed, volunteerFairId: "sagra-barbagia-demo" },
} as const;
export type VisualFairKey = keyof typeof VISUAL_FAIRS;
export const isVisualFairKey = (k: string): k is VisualFairKey => Object.hasOwn(VISUAL_FAIRS, k);

export interface VisualEvent {
  id: string;
  title: string;
  /** « AAAA-MM-JJTHH:mm », heure locale de la foire. */
  start: string;
  /** Stand ou zone (« Place du village »), sinon le nom du site. */
  place: string;
}

export interface VisualFair {
  key: VisualFairKey;
  name: string;
  startDate: string;
  endDate: string;
  sites: string[];
  events: VisualEvent[];
  volunteerFairId: string;
}

const localDateTime = z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
/** Créneau du plan enregistré : forme vérifiée ici, les entrées douteuses sont ignorées. */
const StoredEvent = z.object({
  id: z.string().min(1).max(80),
  siteId: z.string().max(80),
  title: z.string().trim().min(1).max(120),
  start: localDateTime,
  placeLabel: z.string().trim().max(120).nullish(),
});

/** Coupe un texte trop long (le modèle d'image a une place limitée) : « … » final. */
export const clip = (text: string, max: number) => {
  const t = text.replace(/\s+/g, " ").trim();
  return t.length <= max ? t : `${t.slice(0, max - 1).trimEnd()}…`;
};

export function loadVisualFair(key: VisualFairKey, storedProgram?: unknown[]): VisualFair {
  const seed = VISUAL_FAIRS[key].seed;
  const siteName = (id: string) => seed.sites.find((s) => s.id === id)?.name ?? "";
  let events: VisualEvent[];
  if (storedProgram && storedProgram.length > 0) {
    events = storedProgram.flatMap((raw) => {
      const e = StoredEvent.safeParse(raw);
      return e.success ? [{ id: e.data.id, title: e.data.title, start: e.data.start, place: e.data.placeLabel || siteName(e.data.siteId) }] : [];
    });
  } else {
    // Mêmes identifiants que le front (prog-<rang dans le jeu de démo>).
    events = seed.program.map((e, i) => ({
      id: `prog-${i}`,
      title: e.title,
      start: e.start,
      place: (e.standSlot && seed.stands.find((s) => s.siteId === e.siteId && s.slot === e.standSlot)?.name)
        || (e.zoneType && seed.zones.find((z) => z.siteId === e.siteId && z.type === e.zoneType)?.label)
        || siteName(e.siteId),
    }));
  }
  return {
    key,
    name: seed.fair.name,
    startDate: seed.fair.startDate,
    endDate: seed.fair.endDate,
    sites: seed.sites.map((s) => s.name),
    events: sortProgram(events),
    volunteerFairId: VISUAL_FAIRS[key].volunteerFairId,
  };
}

/** Temps forts choisis (identifiants, dans l'ordre du programme), sinon les 3 premiers créneaux. */
export function pickHighlights(fair: VisualFair, ids?: string[]): VisualEvent[] | null {
  if (!ids) return fair.events.slice(0, 3);
  const picked = fair.events.filter((e) => ids.includes(e.id));
  return picked.length === new Set(ids).size ? picked : null;
}

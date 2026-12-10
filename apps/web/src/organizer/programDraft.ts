/**
 * Logique pure du formulaire « Ajouter au programme » : jours de la foire, rattachement du point
 * touché au stand ou à la zone, conversion brouillon ↔ créneau. Testée sans navigateur.
 */
import { addMinutes, durationMinutes, type ProgramItem, type ProgramKind, type Stand, type Zone } from "@fierelink/shared";
import { distanceM } from "../lib";

export interface ProgramDraft {
  id?: string;
  kind?: ProgramKind;
  lat?: number;
  lng?: number;
  standId?: string | null;
  placeLabel?: string | null;
  title?: string;
  description?: string | null;
  day?: string;
  hour?: number;
  minute?: number;
  duration?: number;
}

export const PROGRAM_HOURS = Array.from({ length: 15 }, (_, i) => i + 8); // 8 h → 22 h
export const PROGRAM_MINUTES = [0, 15, 30, 45];
export const PROGRAM_DURATIONS = [30, 60, 90, 120, 180];
/** Toucher à moins de 12 m d'un stand rattache le rendez-vous à ce stand. */
export const STAND_LINK_M = 12;

/** Jours de la foire (AAAA-MM-JJ), du premier au dernier inclus. */
export function fairDays(start: string, end: string): string[] {
  const days: string[] = [];
  for (let d = start; d <= end && days.length < 31; d = addMinutes(`${d}T00:00`, 24 * 60).slice(0, 10)) days.push(d);
  return days;
}

/** Ce qui se trouve au point touché : le stand le plus proche (≤ 12 m), sinon la zone qui le contient. */
export function placeAt(p: { lat: number; lng: number }, stands: Stand[], zones: Zone[], zoneName: (z: Zone) => string) {
  let best: Stand | undefined;
  let bestD = STAND_LINK_M;
  for (const s of stands) {
    const d = distanceM(p, s);
    if (d <= bestD) { best = s; bestD = d; }
  }
  if (best) return { standId: best.id, placeLabel: best.slot ? `${best.slot} · ${best.name}` : best.name, stand: best };
  const zone = zones.find((z) =>
    z.shape.kind === "circle"
      ? distanceM(p, z.shape) <= z.shape.radiusM
      : p.lat <= z.shape.north && p.lat >= z.shape.south && p.lng <= z.shape.east && p.lng >= z.shape.west,
  );
  return { standId: null, placeLabel: zone ? zoneName(zone) : null, stand: undefined };
}

export function draftFromItem(i: ProgramItem): ProgramDraft {
  return {
    id: i.id, kind: i.kind, lat: i.lat, lng: i.lng, standId: i.standId, placeLabel: i.placeLabel, title: i.title, description: i.description,
    day: i.start.slice(0, 10), hour: Number(i.start.slice(11, 13)), minute: Number(i.start.slice(14, 16)),
    duration: durationMinutes(i.start, i.end),
  };
}

/** Données à valider par ProgramItemInputSchema (null si une étape manque). */
export function draftToInput(d: ProgramDraft, siteId: string) {
  if (!d.kind || d.lat === undefined || d.lng === undefined || !d.day || d.hour === undefined) return null;
  const p = (n: number) => String(n).padStart(2, "0");
  const start = `${d.day}T${p(d.hour)}:${p(d.minute ?? 0)}`;
  return {
    siteId, kind: d.kind, title: d.title ?? "", start, end: addMinutes(start, d.duration ?? 60),
    lat: d.lat, lng: d.lng, standId: d.standId ?? null, placeLabel: d.placeLabel ?? null, description: d.description?.trim() || null,
  };
}

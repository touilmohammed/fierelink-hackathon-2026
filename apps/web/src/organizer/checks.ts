/** Liste de vérification d'un site (météo, accès et secours, agenda, postes bénévoles), urgences d'abord. */
import type { AccessPoint, FairSite, FairWeather, Lang, LocalEvent, PlanningRow, Zone } from "@fierelink/shared";
import { accessChecklist, eventConflicts, type CheckItem } from "../logistics";
import { volunteerChecks } from "../planning";
import { weatherAlerts } from "../weatherAlerts";

const LEVEL_ORDER: Record<CheckItem["level"], number> = { warn: 0, info: 1, ok: 2 };

export interface CheckInput {
  site: FairSite;
  zones: Zone[];
  weather?: FairWeather | null;
  access: AccessPoint[] | null;
  accessFailed: boolean;
  events: LocalEvent[] | null;
  planningRows: PlanningRow[] | null;
  fairStart: string;
  fairEnd: string;
  lang: Lang;
}

export function siteChecks(i: CheckInput): CheckItem[] {
  return [
    ...weatherAlerts(i.weather, i.site, i.fairStart, i.lang),
    ...accessChecklist(i.access, i.zones, i.lang, i.accessFailed ? "failed" : "loading"),
    ...eventConflicts(i.events, i.fairStart, i.fairEnd, i.lang),
    ...volunteerChecks(i.planningRows, i.site.id, i.lang),
  ].sort((a, b) => LEVEL_ORDER[a.level] - LEVEL_ORDER[b.level]);
}

/** Jours entre aujourd'hui et le début de la foire (négatif : foire terminée). */
export function daysUntil(start: string, end: string, now: Date): number {
  const day = (iso: string) => Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10)));
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  if (today > day(end)) return -1;
  return Math.max(0, Math.round((day(start) - today) / 86_400_000));
}

export type FairStatus = "upcoming" | "live" | "past";
export function fairStatus(start: string, end: string, now: Date): FairStatus {
  const d = daysUntil(start, end, now);
  return d < 0 ? "past" : d === 0 ? "live" : "upcoming";
}

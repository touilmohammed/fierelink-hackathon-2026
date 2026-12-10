/**
 * Foire de démonstration chargée depuis le jeu anonymisé (supabase/seed).
 * Remplacée par GET /api/fairs/:id/map dès que la base du bloc A est en place.
 */
import { getTemplate, sortProgram, type FairMap, type ProgramItem, type Stand, type Zone } from "@fierelink/shared";
import festaSeed from "../../../supabase/seed/demo-festa-legnu.json";
import sagraSeed from "../../../supabase/seed/demo-sagra-barbagia.json";

export interface DemoFair extends FairMap {
  /** Clé de la démo (?demo=…) : festa (par défaut) ou sagra. */
  key: DemoKey;
  /** Identifiant de la foire côté API bénévoles (/join/<id>). */
  volunteerFairId: string;
  name: string;
  templateId: string;
  startDate: string;
  endDate: string;
  rules: string[];
  program: ProgramItem[];
}

interface SeedProgramEntry { siteId: string; kind: string; start: string; end: string; title: string; standSlot?: string; zoneType?: string }

/** Relie chaque créneau du jeu de démo à son stand (numéro du plan) ou à sa zone, sur le même site. */
function resolveProgram(entries: SeedProgramEntry[], stands: Stand[], zones: Zone[]): ProgramItem[] {
  return sortProgram(entries.map((e, i) => {
    const stand = e.standSlot ? stands.find((s) => s.siteId === e.siteId && s.slot === e.standSlot) : undefined;
    const zone = e.zoneType ? zones.find((z) => z.siteId === e.siteId && z.type === e.zoneType) : undefined;
    const at = stand ?? (zone?.shape.kind === "circle" ? zone.shape : undefined);
    if (!at) throw new Error(`Programme : lieu introuvable pour « ${e.title} »`);
    return {
      id: `prog-${i}`, fairId: "demo", siteId: e.siteId, kind: e.kind as ProgramItem["kind"], title: e.title,
      start: e.start, end: e.end, lat: at.lat, lng: at.lng,
      standId: stand?.id ?? null, placeLabel: stand?.name ?? zone?.label ?? null, description: null,
    };
  }));
}

type Seed = typeof festaSeed;

/**
 * Foires de démonstration. La Festa (Corse) est la démo principale ; la Sagra (Sardaigne, fictive)
 * montre le même outil sur une fête italienne : autre modèle, autre langue de données, autres sources.
 */
export const DEMOS = {
  festa: { seed: festaSeed, volunteerFairId: "festa-legnu-demo" },
  sagra: { seed: sagraSeed as unknown as Seed, volunteerFairId: "sagra-barbagia-demo" },
} as const;
export type DemoKey = keyof typeof DEMOS;
const isDemoKey = (k: string | null): k is DemoKey => k !== null && Object.hasOwn(DEMOS, k);

/** Démo choisie : ?demo=sagra, ou d'après le lien d'inscription bénévole (/join/sagra-barbagia-demo). */
export function demoKeyFrom(search: string, pathname = ""): DemoKey {
  const asked = new URLSearchParams(search).get("demo");
  if (isDemoKey(asked)) return asked;
  const join = pathname.match(/^\/join\/([^/]+)/)?.[1];
  const byJoin = (Object.keys(DEMOS) as DemoKey[]).find((k) => DEMOS[k].volunteerFairId === (join && decodeURIComponent(join)));
  return byJoin ?? "festa";
}

/** Foire d'un pass bénévole (fairId côté API). */
export const demoKeyForVolunteerFair = (fairId: string): DemoKey =>
  (Object.keys(DEMOS) as DemoKey[]).find((k) => DEMOS[k].volunteerFairId === fairId) ?? "festa";

/**
 * Lien vers l'application qui garde la démo choisie (?demo=sagra), sans les autres paramètres.
 * Exemple : appUrl(href, "programme") → https://…/?demo=sagra#programme
 */
export function appUrl(href: string, hash = "", extra: Record<string, string> = {}): string {
  const current = new URL(href);
  const u = new URL("/", current);
  const demo = current.searchParams.get("demo");
  if (isDemoKey(demo) && demo !== "festa") u.searchParams.set("demo", demo);
  for (const [k, v] of Object.entries(extra)) u.searchParams.set(k, v);
  u.hash = hash;
  return u.href;
}

export function loadDemoFair(key: DemoKey = "festa"): DemoFair {
  const seed = DEMOS[key].seed;
  const template = getTemplate(seed.fair.templateId);
  if (!template) throw new Error(`Modèle inconnu : ${seed.fair.templateId}`);
  const stands = seed.stands.map((s, i) => ({ ...s, id: `stand-${i}`, fairId: "demo" }) as Stand);
  const zones = seed.zones.map((z, i) => ({ ...z, id: `zone-${i}`, fairId: "demo" }) as Zone);
  return {
    key,
    volunteerFairId: DEMOS[key].volunteerFairId,
    name: seed.fair.name,
    templateId: seed.fair.templateId,
    startDate: seed.fair.startDate,
    endDate: seed.fair.endDate,
    rules: seed.fair.rules,
    sites: seed.sites.map((s) => ({ ...s, fairId: "demo" })),
    categories: template.categories,
    stands,
    zones,
    overlays: [],
    program: resolveProgram(seed.program as SeedProgramEntry[], stands, zones),
  };
}

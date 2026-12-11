/**
 * Foire de démonstration chargée depuis le jeu anonymisé (supabase/seed).
 * Remplacée par GET /api/fairs/:id/map dès que la base du bloc A est en place.
 */
import { DEFAULT_FAIR_TEMPLATE, FESTA_VOLUNTEER_FAIR_ID, getTemplate, sortProgram, type CreatedFair, type FairMap, type ProgramItem, type Stand, type Zone } from "@fierelink/shared";
import seed from "../../../supabase/seed/demo-festa-legnu.json";

export interface DemoFair extends FairMap {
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

/** Lien vers la page d'accueil, avec le fragment et les paramètres voulus. */
export function appUrl(href: string, hash = "", extra: Record<string, string> = {}): string {
  const u = new URL("/", href);
  for (const [k, v] of Object.entries(extra)) u.searchParams.set(k, v);
  u.hash = hash;
  return u.href;
}

export function loadDemoFair(): DemoFair {
  const template = getTemplate(seed.fair.templateId);
  if (!template) throw new Error(`Modèle inconnu : ${seed.fair.templateId}`);
  const stands = seed.stands.map((s, i) => ({ ...s, id: `stand-${i}`, fairId: "demo" }) as Stand);
  const zones = seed.zones.map((z, i) => ({ ...z, id: `zone-${i}`, fairId: "demo" }) as Zone);
  return {
    volunteerFairId: FESTA_VOLUNTEER_FAIR_ID,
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

/** Foire créée par l'organisateur : un site (le lieu principal), le modèle de stands de la Festa, tout le reste vide. */
export function fairFromCreated(f: CreatedFair): DemoFair {
  const template = getTemplate(DEFAULT_FAIR_TEMPLATE);
  if (!template) throw new Error(`Modèle inconnu : ${DEFAULT_FAIR_TEMPLATE}`);
  return {
    volunteerFairId: f.key,
    name: f.name,
    templateId: DEFAULT_FAIR_TEMPLATE,
    startDate: f.startDate,
    endDate: f.endDate,
    rules: [],
    sites: [{ id: `${f.key}-site`, fairId: f.key, name: f.place, lat: f.lat, lng: f.lng, zoom: 16, forest: false }],
    categories: template.categories,
    stands: [],
    zones: [],
    overlays: [],
    program: [],
  };
}

/** Foire ouverte sur cet appareil (null : la Festa de démonstration). Gardée entière pour s'ouvrir hors ligne. */
const CHOSEN_KEY = "fierelink:fair";
export const chosenFair = {
  get: (): CreatedFair | null => {
    try { return JSON.parse(localStorage.getItem(CHOSEN_KEY) ?? "null") as CreatedFair | null; } catch { return null; }
  },
  /** Change de foire et rouvre l'application sur son tableau de bord (chaque foire a son plan et son stockage). */
  open: (f: CreatedFair | null) => {
    try { if (f) localStorage.setItem(CHOSEN_KEY, JSON.stringify(f)); else localStorage.removeItem(CHOSEN_KEY); } catch { /* navigation privée */ }
    window.history.replaceState(null, "", "/#organiser");
    window.location.reload();
  },
};

/**
 * Registre des foires créées par l'organisateur (table app_fairs, ou mémoire hors Supabase).
 * La Festa de démonstration n'y figure pas : elle reste chargée depuis le jeu de données.
 */
import { randomBytes } from "node:crypto";
import { FESTA_FAIR_KEY, FESTA_VOLUNTEER_FAIR_ID, type CreatedFair } from "@fierelink/shared";
import type { SupabaseClient } from "@supabase/supabase-js";
import { ok } from "../../lib/supabase";

export interface FairRegistry {
  list(): Promise<CreatedFair[]>;
  get(key: string): Promise<CreatedFair | undefined>;
  create(fair: CreatedFair): Promise<CreatedFair>;
}

export function createMemoryFairRegistry(): FairRegistry {
  const fairs = new Map<string, CreatedFair>();
  return {
    list: async () => [...fairs.values()].sort((a, b) => a.startDate.localeCompare(b.startDate)),
    get: async (key) => fairs.get(key),
    create: async (fair) => { fairs.set(fair.key, fair); return fair; },
  };
}

interface FairRow { key: string; name: string; start_date: string; end_date: string; place: string; description: string; lat: number; lng: number; created_at: string }
const fromRow = (r: FairRow): CreatedFair => ({
  key: r.key, name: r.name, startDate: r.start_date, endDate: r.end_date, place: r.place,
  description: r.description, lat: r.lat, lng: r.lng, createdAt: new Date(r.created_at).toISOString(),
});

export function createSupabaseFairRegistry(db: SupabaseClient): FairRegistry {
  return {
    list: async () => (ok(await db.from("app_fairs").select("*").order("start_date").returns<FairRow[]>()) ?? []).map(fromRow),
    get: async (key) => {
      const row = ok(await db.from("app_fairs").select("*").eq("key", key).maybeSingle<FairRow>());
      return row ? fromRow(row) : undefined;
    },
    create: async (f) => {
      ok(await db.from("app_fairs").insert({
        key: f.key, name: f.name, start_date: f.startDate, end_date: f.endDate, place: f.place,
        description: f.description, lat: f.lat, lng: f.lng, created_at: f.createdAt,
      }));
      return f;
    },
  };
}

/** « Foire de Saint-Pierre 2027 » → « foire-de-saint-pierre-2027-3f9a » (suffixe aléatoire : unique même à nom égal). */
export function fairKeyFrom(name: string): string {
  const base = name.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40).replace(/-+$/, "") || "foire";
  return `${base}-${randomBytes(2).toString("hex")}`;
}

/** Clés réservées : celles de la Festa de démonstration. */
export const isReservedFairKey = (key: string) => key === FESTA_FAIR_KEY || key === FESTA_VOLUNTEER_FAIR_ID;

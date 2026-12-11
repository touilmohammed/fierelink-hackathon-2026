/**
 * Foires et plan de chaque foire (stands, zones, photo du plan papier, programme), partagé avec les visiteurs.
 * « festa » : la foire de démonstration ; les autres clés sont les foires créées (GET / POST /api/fairs).
 * Lecture publique ; création, écriture et remise à zéro réservées à l'admin. Monté sur /api/fairs.
 */
import { FESTA_FAIR_KEY, NewFairInputSchema, type CreatedFair } from "@fierelink/shared";
import type { SupabaseClient } from "@supabase/supabase-js";
import { Router, type RequestHandler } from "express";
import { z } from "zod";
import { ok } from "../../lib/supabase";
import { rateLimit } from "../../lib/security";
import { createMemoryFairRegistry, fairKeyFrom, isReservedFairKey, type FairRegistry } from "./registry";

/** Centre de la Corse : position de repli quand le lieu saisi n'est pas trouvé. */
export const FALLBACK_POSITION = { lat: 42.15, lng: 9.1 };

export interface FairsOptions {
  registry?: FairRegistry;
  /** Position du lieu principal (géocodage) ; null si introuvable. Remplaçable dans les tests. */
  locate?: (place: string) => Promise<{ lat: number; lng: number } | null>;
  /** Créations de foire par IP et par 10 minutes. */
  maxCreates?: number;
}

export interface StoredPlan {
  data: FairPlan;
  updatedAt: string;
}

/** Contenu libre côté serveur (le front en est le seul auteur) : on vérifie seulement la forme générale. */
export const FairPlanSchema = z.object({
  stands: z.array(z.record(z.string(), z.unknown())).max(2000),
  zones: z.array(z.record(z.string(), z.unknown())).max(500),
  overlays: z.array(z.record(z.string(), z.unknown())).max(20),
  program: z.array(z.record(z.string(), z.unknown())).max(1000),
});
export type FairPlan = z.infer<typeof FairPlanSchema>;

export interface PlanRepo {
  get(fairKey: string): Promise<StoredPlan | undefined>;
  put(fairKey: string, data: FairPlan): Promise<StoredPlan>;
  remove(fairKey: string): Promise<void>;
}

export function createMemoryPlanRepo(): PlanRepo {
  const plans = new Map<string, StoredPlan>();
  return {
    get: async (k) => plans.get(k),
    put: async (k, data) => { const p = { data, updatedAt: new Date().toISOString() }; plans.set(k, p); return p; },
    remove: async (k) => { plans.delete(k); },
  };
}

export function createSupabasePlanRepo(db: SupabaseClient): PlanRepo {
  return {
    get: async (k) => {
      const row = ok(await db.from("fair_plans").select("data, updated_at").eq("fair_key", k).maybeSingle<{ data: FairPlan; updated_at: string }>());
      return row ? { data: row.data, updatedAt: new Date(row.updated_at).toISOString() } : undefined;
    },
    put: async (k, data) => {
      const updatedAt = new Date().toISOString();
      ok(await db.from("fair_plans").upsert({ fair_key: k, data, updated_at: updatedAt }));
      return { data, updatedAt };
    },
    remove: async (k) => { ok(await db.from("fair_plans").delete().eq("fair_key", k)); },
  };
}

export function fairsRouter(repo: PlanRepo, admin: RequestHandler, opts: FairsOptions = {}): Router {
  const r = Router();
  const registry = opts.registry ?? createMemoryFairRegistry();
  const known = async (key: string) => key === FESTA_FAIR_KEY || (!isReservedFairKey(key) && Boolean(await registry.get(key)));
  const creates = rateLimit({ windowMs: 10 * 60_000, max: opts.maxCreates ?? 20 });

  r.get("/", async (_req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.json({ fairs: await registry.list() });
  });

  r.post("/", admin, creates, async (req, res) => {
    const input = NewFairInputSchema.parse(req.body);
    let key = fairKeyFrom(input.name);
    while (isReservedFairKey(key) || await registry.get(key)) key = fairKeyFrom(input.name);
    const at = await (opts.locate ?? (async () => null))(input.place).catch(() => null);
    const fair: CreatedFair = { key, ...input, ...(at ?? FALLBACK_POSITION), createdAt: new Date().toISOString() };
    res.status(201).json({ fair: await registry.create(fair) });
  });

  r.get("/:key/plan", async (req, res) => {
    if (!(await known(String(req.params.key)))) return void res.status(404).json({ error: "not_found" });
    const plan = await repo.get(String(req.params.key));
    if (!plan) return void res.status(404).json({ error: "no_plan" }); // le front garde le plan de départ
    res.setHeader("Cache-Control", "no-store");
    res.json(plan);
  });

  r.put("/:key/plan", admin, async (req, res) => {
    if (!(await known(String(req.params.key)))) return void res.status(404).json({ error: "not_found" });
    const data = FairPlanSchema.parse((req.body as { data?: unknown } | undefined)?.data);
    res.json(await repo.put(String(req.params.key), data));
  });

  r.delete("/:key/plan", admin, async (req, res) => {
    if (!(await known(String(req.params.key)))) return void res.status(404).json({ error: "not_found" });
    await repo.remove(String(req.params.key));
    res.status(204).end();
  });

  return r;
}

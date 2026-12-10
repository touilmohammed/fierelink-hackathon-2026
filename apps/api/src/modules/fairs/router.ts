/**
 * Plan de la foire modifié par l'organisateur (stands, zones, photo du plan papier, programme),
 * partagé avec tous les visiteurs. Une entrée par foire de démo (« festa », « sagra »).
 * Lecture publique ; écriture et remise à zéro réservées à l'admin. Monté sur /api/fairs.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { Router, type RequestHandler } from "express";
import { z } from "zod";
import { ok } from "../../lib/supabase";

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

const FAIR_KEY = /^[a-z0-9-]{1,40}$/;

export function fairsRouter(repo: PlanRepo, admin: RequestHandler): Router {
  const r = Router();
  const key = (raw: unknown) => (typeof raw === "string" && FAIR_KEY.test(raw) ? raw : null);

  r.get("/:key/plan", async (req, res) => {
    const k = key(req.params.key);
    const plan = k ? await repo.get(k) : undefined;
    if (!plan) return void res.status(404).json({ error: "no_plan" }); // le front garde le plan de départ
    res.setHeader("Cache-Control", "no-store");
    res.json(plan);
  });

  r.put("/:key/plan", admin, async (req, res) => {
    const k = key(req.params.key);
    if (!k) return void res.status(404).json({ error: "not_found" });
    const data = FairPlanSchema.parse((req.body as { data?: unknown } | undefined)?.data);
    res.json(await repo.put(k, data));
  });

  r.delete("/:key/plan", admin, async (req, res) => {
    const k = key(req.params.key);
    if (k) await repo.remove(k);
    res.status(204).end();
  });

  return r;
}

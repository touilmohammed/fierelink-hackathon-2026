import express, { type ErrorRequestHandler } from "express";
import { existsSync } from "node:fs";
import path from "node:path";
import { ZodError } from "zod";
import { MemoryCache, type Cache } from "./lib/cache";
import { HttpError } from "./lib/http";
import { rateLimit, securityHeaders } from "./lib/security";
import { authRouter, requireRole } from "./modules/auth/router";
import { createMemoryAuthStore, createSupabaseAuthStore, seedAccounts, type AuthStore } from "./modules/auth/store";
import type { EmailSender } from "./lib/email";
import { createMemoryPlanRepo, createSupabasePlanRepo, fairsRouter, type FairsOptions } from "./modules/fairs/router";
import { createMemoryFairRegistry, createSupabaseFairRegistry } from "./modules/fairs/registry";
import { geocode } from "./modules/geo/geocode";
import { createVolunteerStore } from "./modules/volunteers/mockData";
import { supabaseFromEnv } from "./lib/supabase";
import type { SupabaseClient } from "@supabase/supabase-js";
import { geoRouter } from "./modules/geo/router";
import { volunteersRouter } from "./modules/volunteers/router";
import { visualsRouter, type VisualsOptions } from "./modules/visuals/router";

export interface AppOptions {
  /**
   * Dossier du front construit (apps/web/dist). S'il est fourni, l'API sert aussi l'application :
   * un seul processus, un seul port, pour la démo sur téléphone ou un hébergement simple.
   */
  webDist?: string;
  /** Comptes (sinon : Supabase s'il est configuré, sinon en mémoire ; admin ADMIN_EMAIL / ADMIN_PASSWORD ou compte de démo). */
  auth?: AuthStore;
  /** Base Supabase (sinon lue dans SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY ; null = tout en mémoire). */
  db?: SupabaseClient | null;
  /** Service d'e-mail (tests) ; par défaut Gmail API via les identifiants OAuth GMAIL_*. */
  emailSender?: EmailSender;
  /** URL publique de l'application pour les liens d'invitation ; par défaut localhost:5173 hors production. */
  publicAppUrl?: string;
  /** Plafonds de la limite de requêtes (tests). */
  limits?: { volunteerPosts?: number; logins?: number; signups?: number };
  /** Création de foires (tests : géocodage simulé, plafond). */
  fairs?: Pick<FairsOptions, "locate" | "maxCreates">;
  /** Générateur de visuels (tests : client Claude simulé, plafond par minute). */
  visuals?: VisualsOptions;
}

export function createApp(cache: Cache = new MemoryCache(), opts: AppOptions = {}) {
  const app = express();
  const db = opts.db === undefined ? supabaseFromEnv() : opts.db;
  const auth = opts.auth ?? (db ? createSupabaseAuthStore(db) : createMemoryAuthStore());
  // Compte admin (et comptes de démo) créés au premier démarrage ; les requêtes /api attendent la fin.
  const ready = seedAccounts(auth, { adminEmail: process.env.ADMIN_EMAIL, adminPassword: process.env.ADMIN_PASSWORD, seedDemo: process.env.SEED_DEMO !== "0" })
    .catch((err: unknown) => { console.error("[comptes] initialisation impossible :", err instanceof Error ? err.message : err); });
  const admin = requireRole(auth, "admin");
  app.disable("x-powered-by");
  // Derrière un tunnel ou un proxy HTTPS, TRUST_PROXY=1 pour que la limite par IP voie la vraie adresse.
  if (process.env.TRUST_PROXY) app.set("trust proxy", Number(process.env.TRUST_PROXY) || process.env.TRUST_PROXY);
  app.use(securityHeaders);
  app.use("/api", (_req, _res, next) => void ready.then(() => next()));
  // Plan de la foire : la photo du plan papier peut peser quelques Mo (avant la limite générale de 100 ko).
  const plans = db ? createSupabasePlanRepo(db) : createMemoryPlanRepo();
  const fairs = db ? createSupabaseFairRegistry(db) : createMemoryFairRegistry();
  const locate = async (place: string) => {
    const [first] = await geocode(place, 1);
    return first ? { lat: first.lat, lng: first.lng } : null;
  };
  app.use("/api/fairs", express.json({ limit: "8mb" }), fairsRouter(plans, admin, { registry: fairs, locate, ...opts.fairs }));
  // Visuels de communication (PNG + légende), réservés à l'organisateur.
  app.use("/api/fairs", visualsRouter(plans, admin, { publicAppUrl: opts.publicAppUrl, ...opts.visuals }));
  app.use(express.json({ limit: "100kb" }));
  app.get("/health", (_req, res) => res.json({ ok: true, storage: db ? "supabase" : "memory" }));
  app.use("/api/geo", geoRouter(cache));
  // Inscriptions : 60 envois par IP et par 10 minutes (large : un jury peut partager le même Wi-Fi).
  const volunteerPosts = rateLimit({ windowMs: 10 * 60_000, max: opts.limits?.volunteerPosts ?? 60 });
  app.post("/api/volunteers/register", volunteerPosts);
  app.use("/api/volunteers", volunteersRouter(createVolunteerStore(db), admin, async (id) => Boolean(await fairs.get(id))));
  // LOGIN_RATE_LIMIT : uniquement pour les tests de bout en bout (nombreuses connexions depuis la même machine).
  const logins = opts.limits?.logins ?? (Number(process.env.LOGIN_RATE_LIMIT) || undefined);
  app.use("/api", authRouter(auth, {
    limits: { ...opts.limits, logins },
    emailSender: opts.emailSender,
    publicAppUrl: opts.publicAppUrl,
  }));
  app.use("/api", (_req, res) => void res.status(404).json({ error: "not_found" }));

  if (opts.webDist && existsSync(path.join(opts.webDist, "index.html"))) {
    const dist = opts.webDist;
    app.use(express.static(dist, {
      index: false,
      setHeaders: (res, file) => {
        // Le service worker et la page doivent toujours être revalidés, sinon une nouvelle version n'arrive jamais.
        const name = path.basename(file);
        if (name === "sw.js" || name === "index.html" || name.startsWith("workbox-") || name === "manifest.webmanifest") res.setHeader("Cache-Control", "no-cache");
        else if (file.includes(`${path.sep}assets${path.sep}`)) res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
      },
    }));
    // Application monopage : toute autre URL (ex. /?site=…#plan) renvoie index.html.
    app.get(/.*/, (_req, res) => { res.setHeader("Cache-Control", "no-cache"); res.sendFile(path.join(dist, "index.html")); });
  }

  const onError: ErrorRequestHandler = (err, _req, res, _next) => {
    if (err instanceof ZodError) return void res.status(400).json({ error: "invalid_input", issues: err.issues });
    if (err instanceof HttpError || (err as Error)?.name === "TimeoutError")
      return void res.status(502).json({ error: "upstream_unavailable" });
    console.error(err);
    res.status(500).json({ error: "internal" });
  };
  app.use(onError);
  return app;
}

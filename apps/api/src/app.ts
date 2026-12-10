import express, { type ErrorRequestHandler } from "express";
import { existsSync } from "node:fs";
import path from "node:path";
import { ZodError } from "zod";
import { MemoryCache, type Cache } from "./lib/cache";
import { HttpError } from "./lib/http";
import { rateLimit, securityHeaders } from "./lib/security";
import { authRouter, requireRole } from "./modules/auth/router";
import { createAuthStore, type AuthStore } from "./modules/auth/store";
import { geoRouter } from "./modules/geo/router";
import { volunteersRouter } from "./modules/volunteers/router";

export interface AppOptions {
  /**
   * Dossier du front construit (apps/web/dist). S'il est fourni, l'API sert aussi l'application :
   * un seul processus, un seul port, pour la démo sur téléphone ou un hébergement simple.
   */
  webDist?: string;
  /** Comptes (sinon : admin ADMIN_EMAIL / ADMIN_PASSWORD, ou le compte de démo, et deux artisans de démo). */
  auth?: AuthStore;
  /** Plafonds de la limite de requêtes (tests). */
  limits?: { volunteerPosts?: number; logins?: number; signups?: number };
}

export function createApp(cache: Cache = new MemoryCache(), opts: AppOptions = {}) {
  const app = express();
  const auth = opts.auth ?? createAuthStore({ adminEmail: process.env.ADMIN_EMAIL, adminPassword: process.env.ADMIN_PASSWORD });
  app.disable("x-powered-by");
  // Derrière un tunnel ou un proxy HTTPS, TRUST_PROXY=1 pour que la limite par IP voie la vraie adresse.
  if (process.env.TRUST_PROXY) app.set("trust proxy", Number(process.env.TRUST_PROXY) || process.env.TRUST_PROXY);
  app.use(securityHeaders);
  app.use(express.json({ limit: "100kb" }));
  app.get("/health", (_req, res) => res.json({ ok: true }));
  app.use("/api/geo", geoRouter(cache));
  // Inscriptions : 60 envois par IP et par 10 minutes (large : un jury peut partager le même Wi-Fi).
  const volunteerPosts = rateLimit({ windowMs: 10 * 60_000, max: opts.limits?.volunteerPosts ?? 60 });
  app.post("/api/volunteers/register", volunteerPosts);
  app.use("/api/volunteers", volunteersRouter(undefined, requireRole(auth, "admin")));
  // LOGIN_RATE_LIMIT : uniquement pour les tests de bout en bout (nombreuses connexions depuis la même machine).
  const logins = opts.limits?.logins ?? (Number(process.env.LOGIN_RATE_LIMIT) || undefined);
  app.use("/api", authRouter(auth, { limits: { ...opts.limits, logins } }));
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

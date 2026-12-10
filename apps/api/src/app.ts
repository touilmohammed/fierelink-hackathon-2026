import express, { type ErrorRequestHandler } from "express";
import { existsSync } from "node:fs";
import path from "node:path";
import { ZodError } from "zod";
import { MemoryCache, type Cache } from "./lib/cache";
import { HttpError } from "./lib/http";
import { geoRouter } from "./modules/geo/router";
import { volunteersRouter } from "./modules/volunteers/router";

export interface AppOptions {
  /**
   * Dossier du front construit (apps/web/dist). S'il est fourni, l'API sert aussi l'application :
   * un seul processus, un seul port, pour la démo sur téléphone ou un hébergement simple.
   */
  webDist?: string;
}

export function createApp(cache: Cache = new MemoryCache(), opts: AppOptions = {}) {
  const app = express();
  app.disable("x-powered-by");
  app.use(express.json({ limit: "100kb" }));
  app.get("/health", (_req, res) => res.json({ ok: true }));
  app.use("/api/geo", geoRouter(cache));
  app.use("/api/volunteers", volunteersRouter());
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

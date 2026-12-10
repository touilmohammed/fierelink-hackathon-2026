import express, { type ErrorRequestHandler } from "express";
import { ZodError } from "zod";
import { MemoryCache, type Cache } from "./lib/cache";
import { HttpError } from "./lib/http";
import { geoRouter } from "./modules/geo/router";
import { volunteersRouter } from "./modules/volunteers/router";

export function createApp(cache: Cache = new MemoryCache()) {
  const app = express();
  app.use(express.json({ limit: "100kb" }));
  app.get("/health", (_req, res) => res.json({ ok: true }));
  app.use("/api/geo", geoRouter(cache));
  app.use("/api/volunteers", volunteersRouter());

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

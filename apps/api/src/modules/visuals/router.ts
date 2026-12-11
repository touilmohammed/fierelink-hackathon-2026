/**
 * Générateur de visuels de communication : POST /api/fairs/:key/visuals (organisateur uniquement).
 * Entrée : format (carre 1080×1080 | story 1080×1920), langue (fr | co | en | it), 1 à 3 temps forts.
 * Sortie : image PNG (data URI) et légende proposée (Mistral, Claude en option, ou modèle fixe en repli).
 */
import { Router, type Request, type RequestHandler } from "express";
import { rateLimit } from "../../lib/security";
import type { PlanRepo } from "../fairs/router";
import { captionDepsFromEnv, writeCaption, type CaptionDeps } from "./caption";
import { isVisualFairKey, loadVisualFair, pickHighlights } from "./fair";
import { renderVisual } from "./render";
import { VisualRequestSchema } from "./schema";
import { callToAction } from "./texts";

export interface VisualsOptions {
  /** Adresse publique de l'application (liens du QR code) ; sinon PUBLIC_APP_URL, RENDER_EXTERNAL_URL, puis l'adresse de la requête. */
  publicAppUrl?: string;
  /** Générations par compte et par minute (10 par défaut). */
  perMinute?: number;
  caption?: CaptionDeps;
}

/** Base http(s) sans identifiants ni chemin, ou null. */
function safeBase(raw: string | undefined): URL | null {
  if (!raw?.trim()) return null;
  try {
    const u = new URL(raw.trim());
    return ["http:", "https:"].includes(u.protocol) && !u.username && !u.password ? new URL(u.origin) : null;
  } catch {
    return null;
  }
}

export function visualsRouter(plans: PlanRepo, admin: RequestHandler, opts: VisualsOptions = {}): Router {
  const r = Router();
  // Après le contrôle du rôle : la limite est comptée par compte connecté.
  const perUser = rateLimit({ windowMs: 60_000, max: opts.perMinute ?? 10, key: (_req, res) => `account:${(res.locals.account as { id: string }).id}` });
  const base = (req: Request) =>
    safeBase(opts.publicAppUrl ?? (process.env.PUBLIC_APP_URL || process.env.RENDER_EXTERNAL_URL))
    ?? safeBase(`${req.protocol}://${req.get("host") ?? "localhost"}`)!;

  r.post("/:key/visuals", admin, perUser, async (req, res) => {
    const t0 = performance.now();
    const key = String(req.params.key);
    if (!isVisualFairKey(key)) return void res.status(404).json({ error: "not_found" });
    const input = VisualRequestSchema.parse(req.body ?? {});

    const stored = await plans.get(key);
    const fair = loadVisualFair(key, stored?.data.program);
    const highlights = pickHighlights(fair, input.highlights);
    if (!highlights) return void res.status(400).json({ error: "invalid_input", message: "Temps fort inconnu dans le programme de la foire." });

    const root = base(req);
    const link = input.target === "benevole"
      ? new URL(`/join/${encodeURIComponent(fair.volunteerFairId)}`, root).href
      : new URL(key === "festa" ? "/" : `/?demo=${key}`, root).href;

    const [image, caption] = await Promise.all([
      renderVisual({ fair, highlights, lang: input.lang, format: input.format, target: input.target, url: link }),
      writeCaption(fair, highlights, input.lang, opts.caption ?? captionDepsFromEnv()),
    ]);

    res.setHeader("Cache-Control", "no-store");
    res.json({
      format: input.format,
      lang: input.lang,
      width: image.width,
      height: image.height,
      image: `data:image/png;base64,${image.png.toString("base64")}`,
      link,
      caption: `${caption.text}\n\n${callToAction(input.lang, input.target, link)}`,
      captionSource: caption.source,
      relecture_humaine_requise: caption.relecture_humaine_requise,
      highlights: highlights.map((e) => e.id),
      timings: { imageMs: image.ms, totalMs: Math.round(performance.now() - t0) },
    });
  });

  return r;
}

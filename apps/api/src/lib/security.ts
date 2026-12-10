/**
 * Protections du prototype : en-têtes de sécurité, limite de requêtes par adresse IP,
 * code PIN organisateur. Sans dépendance : tout tient en mémoire (un seul processus).
 */
import type { RequestHandler } from "express";
import { timingSafeEqual } from "node:crypto";

/** Tuiles de la carte : chargées par la page et mises en cache par le service worker. */
const TILES = "https://tile.openstreetmap.org";

export const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'", // Leaflet et React positionnent les éléments par l'attribut style
  `img-src 'self' data: blob: ${TILES}`, // data: = photo du plan papier, blob: = exports
  `connect-src 'self' blob: ${TILES}`,
  "font-src 'self'",
  "manifest-src 'self'",
  "worker-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

export const securityHeaders: RequestHandler = (_req, res, next) => {
  res.setHeader("Content-Security-Policy", CONTENT_SECURITY_POLICY);
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=(self), payment=()");
  next();
};

/**
 * Limite simple à fenêtre fixe, par IP. Pour une démo devant un jury sur le même Wi-Fi,
 * tous les téléphones peuvent partager une IP : les plafonds restent larges.
 */
export function rateLimit({ windowMs, max }: { windowMs: number; max: number }): RequestHandler {
  const hits = new Map<string, { count: number; resetAt: number }>();
  return (req, res, next) => {
    const now = Date.now();
    if (hits.size > 10_000) for (const [k, v] of hits) if (v.resetAt <= now) hits.delete(k);
    const key = req.ip ?? "unknown";
    let entry = hits.get(key);
    if (!entry || entry.resetAt <= now) { entry = { count: 0, resetAt: now + windowMs }; hits.set(key, entry); }
    entry.count += 1;
    if (entry.count > max) {
      res.setHeader("Retry-After", String(Math.ceil((entry.resetAt - now) / 1000)));
      return void res.status(429).json({ error: "too_many_requests", message: "Trop de demandes, réessayez dans quelques minutes." });
    }
    next();
  };
}

export const ORGANIZER_PIN_HEADER = "x-organizer-pin";

export function pinMatches(expected: string, given: unknown): boolean {
  if (typeof given !== "string") return false;
  const a = Buffer.from(expected), b = Buffer.from(given);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Réservé à l'organisateur : en-tête x-organizer-pin. Prototype, en attendant de vrais comptes (Supabase Auth). */
export function requireOrganizer(pin: string): RequestHandler {
  return (req, res, next) => {
    if (pinMatches(pin, req.get(ORGANIZER_PIN_HEADER))) return next();
    res.status(401).json({ error: "organizer_pin_required" });
  };
}

import type { AddressInfo } from "node:net";
import { createRequire } from "node:module";
import jsQR from "jsqr";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp, type AppOptions } from "../../app";
import { DEMO_ADMIN, DEMO_ARTISAN } from "../auth/store";

const require = createRequire(import.meta.url);
const { PNG } = require("pngjs") as { PNG: { sync: { read(b: Buffer): { width: number; height: number; data: Buffer } } } };

interface VisualBody {
  width: number; height: number; image: string; link: string; caption: string;
  captionSource: "claude" | "repli"; relecture_humaine_requise: boolean; highlights: string[];
  timings: { imageMs: number; totalMs: number };
}

async function start(opts: AppOptions = {}) {
  const server = createApp(undefined, { db: null, publicAppUrl: "https://fierelink.example", visuals: { caption: {} }, ...opts }).listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  const root = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const cookies: Record<string, string> = {};
  for (const [who, creds] of [["admin", DEMO_ADMIN], ["artisan", DEMO_ARTISAN]] as const) {
    const login = await fetch(`${root}/api/auth/login`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(creds) });
    cookies[who] = login.headers.get("set-cookie")!.split(";")[0];
  }
  const post = (body: unknown, who?: string, key = "festa") => fetch(`${root}/api/fairs/${key}/visuals`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(who ? { Cookie: cookies[who] } : {}) },
    body: JSON.stringify(body),
  });
  return { root, cookies, post, close: () => server.close() };
}

describe("générateur de visuels (POST /api/fairs/:key/visuals)", () => {
  let app: Awaited<ReturnType<typeof start>>;
  beforeAll(async () => { app = await start(); });
  afterAll(() => app.close());

  it("refuse l'anonyme (401) et l'artisan (403)", async () => {
    expect((await app.post({ format: "carre", lang: "fr" })).status).toBe(401);
    expect((await app.post({ format: "carre", lang: "fr" }, "artisan")).status).toBe(403);
  });

  it.each([["carre", 1080, 1080], ["story", 1080, 1920]] as const)("donne à l'admin un PNG %s de %i×%i avec un QR code lisible", async (format, w, h) => {
    const res = await app.post({ format, lang: "fr" }, "admin");
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
    const body = (await res.json()) as VisualBody;
    expect(body.image.startsWith("data:image/png;base64,")).toBe(true);
    const png = PNG.sync.read(Buffer.from(body.image.split(",")[1], "base64"));
    expect([png.width, png.height]).toEqual([w, h]);
    expect([body.width, body.height]).toEqual([w, h]);
    // Le QR code mène à l'inscription bénévole de la foire.
    const qr = jsQR(new Uint8ClampedArray(png.data), png.width, png.height);
    expect(qr?.data).toBe("https://fierelink.example/join/festa-legnu-demo");
    expect(body.link).toBe(qr?.data);
    expect(body.highlights).toEqual(["prog-0", "prog-1", "prog-2"]);
    // Sans clé Claude : légende de repli, signalée, suivie du lien.
    expect(body.captionSource).toBe("repli");
    expect(body.relecture_humaine_requise).toBe(false);
    expect(body.caption.endsWith("https://fierelink.example/join/festa-legnu-demo")).toBe(true);
    expect(body.timings.imageMs).toBeLessThan(3000);
  });

  it("en corse : relecture humaine requise ; page publique de la Sagra en cible", async () => {
    const res = await app.post({ format: "carre", lang: "co", target: "public", highlights: ["prog-4"] }, "admin", "sagra");
    expect(res.status).toBe(200);
    const body = (await res.json()) as VisualBody;
    expect(body.relecture_humaine_requise).toBe(true);
    expect(body.link).toBe("https://fierelink.example/?demo=sagra");
    expect(body.highlights).toEqual(["prog-4"]);
  });

  it("utilise le programme enregistré par l'organisateur", async () => {
    const program = [{ id: "concert-1", siteId: "x", title: "Concert <b>polyphonies</b>", start: "2027-07-10T21:00", placeLabel: "Place" }];
    const saved = await fetch(`${app.root}/api/fairs/festa/plan`, {
      method: "PUT", headers: { "Content-Type": "application/json", Cookie: app.cookies.admin },
      body: JSON.stringify({ data: { stands: [], zones: [], overlays: [], program } }),
    });
    expect(saved.status).toBe(200);
    const body = (await (await app.post({ format: "carre", lang: "fr" }, "admin")).json()) as VisualBody;
    expect(body.highlights).toEqual(["concert-1"]);
    expect(body.caption).toContain("Concert <b>polyphonies</b>"); // texte brut : l'interface l'affiche comme texte
    await fetch(`${app.root}/api/fairs/festa/plan`, { method: "DELETE", headers: { Cookie: app.cookies.admin } });
  });

  it("refuse une demande hors liste blanche, un temps fort inconnu ou une foire inconnue", async () => {
    expect((await app.post({ format: "a4", lang: "fr" }, "admin")).status).toBe(400);
    expect((await app.post({ format: "carre", lang: "fr", name: "Autre nom" }, "admin")).status).toBe(400);
    expect((await app.post({ format: "carre", lang: "fr", highlights: ["prog-999"] }, "admin")).status).toBe(400);
    expect((await app.post({ format: "carre", lang: "fr" }, "admin", "inconnue")).status).toBe(404);
  });
});

describe("limite de générations par compte", () => {
  it("bloque au-delà du plafond par minute (429)", async () => {
    const app = await start({ visuals: { caption: {}, perMinute: 2 } });
    try {
      expect((await app.post({ format: "carre", lang: "fr" }, "admin")).status).toBe(200);
      expect((await app.post({ format: "carre", lang: "fr" }, "admin")).status).toBe(200);
      const third = await app.post({ format: "carre", lang: "fr" }, "admin");
      expect(third.status).toBe(429);
      expect(Number(third.headers.get("retry-after"))).toBeGreaterThan(0);
    } finally {
      app.close();
    }
  });
});

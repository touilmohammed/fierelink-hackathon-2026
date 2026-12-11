import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../../app";
import { DEMO_ADMIN, DEMO_ARTISAN } from "../auth/store";
import { FALLBACK_POSITION } from "./router";

describe("création d'une foire (POST /api/fairs)", () => {
  let root = "";
  let close = () => {};
  const cookies: Record<string, string> = {};
  beforeAll(async () => {
    // Géocodage simulé : « Corte » est trouvé, le reste non (position de repli).
    const locate = async (place: string) => (place === "Corte" ? { lat: 42.3061, lng: 9.1503 } : null);
    const server = createApp(undefined, { db: null, fairs: { locate, maxCreates: 50 } }).listen(0);
    await new Promise((resolve) => server.once("listening", resolve));
    root = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    close = () => server.close();
    for (const [who, creds] of [["admin", DEMO_ADMIN], ["artisan", DEMO_ARTISAN]] as const) {
      const login = await fetch(`${root}/api/auth/login`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(creds) });
      cookies[who] = login.headers.get("set-cookie")!.split(";")[0];
    }
  });
  afterAll(() => close());

  const valid = { name: "Fiera di a Castagna d'Été", startDate: "2027-08-14", endDate: "2027-08-15", place: "Corte", description: "Marché et artisans." };
  const create = (body: unknown, who?: string) => fetch(`${root}/api/fairs`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(who ? { Cookie: cookies[who] } : {}) },
    body: JSON.stringify(body),
  });

  it("crée la foire avec un identifiant unique généré par le serveur et la liste", async () => {
    const res = await create(valid, "admin");
    expect(res.status).toBe(201);
    const { fair } = await res.json();
    expect(fair).toMatchObject({ name: valid.name, startDate: valid.startDate, endDate: valid.endDate, place: "Corte", lat: 42.3061, lng: 9.1503 });
    expect(fair.key).toMatch(/^fiera-di-a-castagna-d-ete-[0-9a-f]{4}$/);

    const twin = (await (await create(valid, "admin")).json()).fair;
    expect(twin.key).not.toBe(fair.key);

    const list = await (await fetch(`${root}/api/fairs`)).json();
    expect(list.fairs.map((f: { key: string }) => f.key)).toEqual(expect.arrayContaining([fair.key, twin.key]));
  });

  it("place la foire au centre de la Corse quand le lieu est introuvable ; description facultative", async () => {
    const res = await create({ name: "Foire test", startDate: "2027-05-01", endDate: "2027-05-01", place: "Lieu inconnu" }, "admin");
    expect(res.status).toBe(201);
    expect((await res.json()).fair).toMatchObject({ ...FALLBACK_POSITION, description: "" });
  });

  it("réserve la création à l'organisateur (admin)", async () => {
    expect((await create(valid)).status).toBe(401);
    expect((await create(valid, "artisan")).status).toBe(403);
  });

  it("refuse les données invalides", async () => {
    const cases = [
      { ...valid, name: "" },
      { ...valid, name: "x".repeat(81) },
      { ...valid, place: " " },
      { ...valid, description: "x".repeat(281) },
      { ...valid, startDate: "2027-02-30" },
      { ...valid, startDate: "15/08/2027" },
      { ...valid, endDate: "2027-08-13" }, // fin avant le début
      { ...valid, endDate: "2027-10-30" }, // plus d'un mois
      { ...valid, key: "festa" }, // champ en trop : l'identifiant vient du serveur
      { name: valid.name, startDate: valid.startDate, place: valid.place },
    ];
    for (const body of cases) {
      const res = await create(body, "admin");
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
  });

  it("ouvre le plan et les bénévoles de la foire créée, sans toucher aux clés inconnues", async () => {
    const { fair } = await (await create({ ...valid, name: "Foire du plan" }, "admin")).json();
    expect((await fetch(`${root}/api/fairs/${fair.key}/plan`)).status).toBe(404); // pas encore de plan : le front part de vide
    const plan = { stands: [], zones: [], overlays: [], program: [] };
    const put = await fetch(`${root}/api/fairs/${fair.key}/plan`, {
      method: "PUT", headers: { "Content-Type": "application/json", Cookie: cookies.admin }, body: JSON.stringify({ data: plan }),
    });
    expect(put.status).toBe(200);
    expect((await fetch(`${root}/api/fairs/inconnue-0000/plan`)).status).toBe(404);

    const planning = await fetch(`${root}/api/volunteers/planning/${fair.key}`, { headers: { Cookie: cookies.admin } });
    expect(planning.status).toBe(200);
    expect((await fetch(`${root}/api/volunteers/shifts/inconnue-0000`)).status).toBe(404);
  });
});

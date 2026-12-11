import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../../app";
import { DEMO_ADMIN, DEMO_ARTISAN } from "../auth/store";

describe("plan partagé de la foire (/api/fairs)", () => {
  let root = "";
  let close = () => {};
  const cookies: Record<string, string> = {};
  beforeAll(async () => {
    const server = createApp(undefined, { db: null }).listen(0);
    await new Promise((resolve) => server.once("listening", resolve));
    root = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    close = () => server.close();
    for (const [who, creds] of [["admin", DEMO_ADMIN], ["artisan", DEMO_ARTISAN]] as const) {
      const login = await fetch(`${root}/api/auth/login`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(creds) });
      cookies[who] = login.headers.get("set-cookie")!.split(";")[0];
    }
  });
  afterAll(() => close());

  const plan = { stands: [{ id: "s1", name: "Coutellerie" }], zones: [], overlays: [], program: [] };
  const put = (key: string, body: unknown, who?: string) =>
    fetch(`${root}/api/fairs/${key}/plan`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", ...(who ? { Cookie: cookies[who] } : {}) },
      body: JSON.stringify(body),
    });

  it("renvoie 404 tant qu'aucun plan n'est enregistré", async () => {
    const res = await fetch(`${root}/api/fairs/festa/plan`);
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: "no_plan" });
  });

  it("réserve l'écriture à l'admin", async () => {
    expect((await put("festa", { data: plan })).status).toBe(401);
    expect((await put("festa", { data: plan }, "artisan")).status).toBe(403);
    expect((await fetch(`${root}/api/fairs/festa/plan`, { method: "DELETE" })).status).toBe(401);
  });

  it("enregistre, partage publiquement puis remet à zéro", async () => {
    const saved = await put("festa", { data: plan }, "admin");
    expect(saved.status).toBe(200);
    const read = await fetch(`${root}/api/fairs/festa/plan`);
    expect(read.status).toBe(200);
    expect(read.headers.get("cache-control")).toBe("no-store");
    const body = (await read.json()) as { data: typeof plan; updatedAt: string };
    expect(body.data).toEqual(plan);
    expect(Date.parse(body.updatedAt)).not.toBeNaN();
    const del = await fetch(`${root}/api/fairs/festa/plan`, { method: "DELETE", headers: { Cookie: cookies.admin } });
    expect(del.status).toBe(204);
    expect((await fetch(`${root}/api/fairs/festa/plan`)).status).toBe(404);
  });

  it("refuse un plan mal formé ou une clé invalide", async () => {
    expect((await put("festa", { data: { stands: "x" } }, "admin")).status).toBe(400);
    expect((await put("festa", {}, "admin")).status).toBe(400);
    expect((await put("Festa%20!", { data: plan }, "admin")).status).toBe(404);
  });

  it("refuse les anciennes routes du plan de la foire retirée", async () => {
    const url = `${root}/api/fairs/sagra/plan`;
    expect((await fetch(url)).status).toBe(404);
    expect((await put("sagra", { data: plan }, "admin")).status).toBe(404);
    expect((await fetch(url, { method: "DELETE", headers: { Cookie: cookies.admin } })).status).toBe(404);
  });

  it("accepte une photo de plan au-delà de la limite JSON générale (100 ko)", async () => {
    const photo = `data:image/jpeg;base64,${"A".repeat(300_000)}`;
    const big = { ...plan, overlays: [{ siteId: "site", dataUrl: photo }] };
    expect((await put("festa", { data: big }, "admin")).status).toBe(200);
  });
});

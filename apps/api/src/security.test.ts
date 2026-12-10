import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "./app";
import { DEMO_ADMIN } from "./modules/auth/store";

describe("sécurité du prototype", () => {
  let base = "";
  let close = () => {};
  beforeAll(async () => {
    const server = createApp(undefined, { limits: { volunteerPosts: 3, logins: 3 } }).listen(0);
    await new Promise((r) => server.once("listening", r));
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    close = () => server.close();
  });
  afterAll(() => close());
  const post = (path: string, body: unknown) =>
    fetch(`${base}${path}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

  it("pose les en-têtes de sécurité, CSP stricte sur les scripts", async () => {
    const res = await fetch(`${base}/health`);
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
    expect(res.headers.get("x-frame-options")).toBe("DENY");
    expect(res.headers.get("referrer-policy")).toBe("strict-origin-when-cross-origin");
    const csp = res.headers.get("content-security-policy")!;
    expect(csp).toContain("script-src 'self'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).not.toMatch(/script-src[^;]*unsafe/);
    expect(res.headers.get("x-powered-by")).toBeNull();
  });

  it("connexion : cookie HttpOnly SameSite=Strict, mauvais mot de passe refusé, essais limités", async () => {
    expect((await post("/api/auth/login", { ...DEMO_ADMIN, password: "mauvais" })).status).toBe(401);
    const ok = await post("/api/auth/login", DEMO_ADMIN);
    expect(ok.status).toBe(200);
    const cookie = ok.headers.get("set-cookie")!;
    expect(cookie).toMatch(/^fl_session=[\w-]{40,};/);
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("SameSite=Strict");
    expect(JSON.stringify(await ok.json())).not.toMatch(/password|scrypt/i);
    expect((await post("/api/auth/login", DEMO_ADMIN)).status).toBe(200); // 3e essai : encore admis
    const fourth = await post("/api/auth/login", DEMO_ADMIN);
    expect(fourth.status).toBe(429);
    expect(Number(fourth.headers.get("retry-after"))).toBeGreaterThan(0);
  });

  it("limite les envois d'inscription et protège les coordonnées", async () => {
    const registration = {
      fairId: "festa-legnu-demo",
      lastName: "Luciani",
      firstName: "Anto",
      age: 40,
      phone: "06 12 34 56 78",
      availabilities: ["dimanche_aprem"],
    };
    expect((await post("/api/volunteers/register", registration)).status).toBe(201);
    expect((await post("/api/volunteers/register", registration)).status).toBe(201);
    expect((await post("/api/volunteers/register", registration)).status).toBe(201);
    expect((await post("/api/volunteers/register", registration)).status).toBe(429);
    expect((await fetch(`${base}/api/volunteers/festa-legnu-demo`)).status).toBe(401);
    expect((await fetch(`${base}/api/volunteers/festa-legnu-demo`, { headers: { "x-organizer-pin": "2027" } })).status).toBe(401); // l'ancien PIN n'ouvre plus rien
    expect((await fetch(`${base}/api/volunteers/shifts/festa-legnu-demo`)).status).toBe(200); // lectures non limitées
  });
});

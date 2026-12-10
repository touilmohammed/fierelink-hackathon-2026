import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "./app";

describe("sécurité du prototype", () => {
  let base = "";
  let close = () => {};
  const previousUrl = process.env.MATCHING_SERVICE_URL;
  beforeAll(async () => {
    process.env.MATCHING_SERVICE_URL = "http://127.0.0.1:9";
    const server = createApp(undefined, { organizerPin: "4321", limits: { volunteerPosts: 3, pinChecks: 2 } }).listen(0);
    await new Promise((r) => server.once("listening", r));
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    close = () => server.close();
  });
  afterAll(() => { close(); process.env.MATCHING_SERVICE_URL = previousUrl; });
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

  it("vérifie le PIN organisateur et limite les essais", async () => {
    expect((await post("/api/organizer/check", { pin: "0000" })).status).toBe(401);
    expect((await post("/api/organizer/check", { pin: "4321" })).status).toBe(204);
    const third = await post("/api/organizer/check", { pin: "4321" });
    expect(third.status).toBe(429);
    expect(Number(third.headers.get("retry-after"))).toBeGreaterThan(0);
  });

  it("refuse une mission non proposée, puis limite les envois d'inscription", async () => {
    const reg = await (await post("/api/volunteers/register-and-match", {
      fairId: "festa-legnu-demo", firstName: "Anto", lastName: "Santoni", phone: "06 12 34 56 78", age: 40, skills: ["cuisine"], availabilities: ["dimanche_aprem"], languages: ["fr"],
    })).json() as { volunteer: { id: string; accessToken: string }; matches: { shift: { id: string } }[] };
    const accept = await post("/api/volunteers/accept", {
      fairId: "festa-legnu-demo", volunteerId: reg.volunteer.id, accessToken: reg.volunteer.accessToken,
      shiftId: "10000000-0000-4000-8000-000000000103", matchScore: 100, matchReason: "x", // montage, vendredi soir : non proposé
    });
    expect(reg.matches.some((m) => m.shift.id === "10000000-0000-4000-8000-000000000103")).toBe(false);
    expect(accept.status).toBe(400);
    expect((await accept.json()).error).toBe("not_proposed");
    expect((await post("/api/volunteers/accept", {})).status).toBe(400); // 3e envoi : encore admis (entrée invalide)
    expect((await post("/api/volunteers/accept", {})).status).toBe(429); // 4e : limité
    expect((await fetch(`${base}/api/volunteers/shifts/festa-legnu-demo`)).status).toBe(200); // lectures non limitées
    // Les téléphones des inscrits ne sortent qu'avec le PIN de cette instance
    expect((await fetch(`${base}/api/volunteers/festa-legnu-demo`)).status).toBe(401);
    expect((await fetch(`${base}/api/volunteers/festa-legnu-demo`, { headers: { "x-organizer-pin": "2027" } })).status).toBe(401);
    expect((await fetch(`${base}/api/volunteers/festa-legnu-demo`, { headers: { "x-organizer-pin": "4321" } })).status).toBe(200);
  });
});

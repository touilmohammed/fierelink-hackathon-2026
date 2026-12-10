import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../../app";

describe("routes bénévoles : remise à zéro de la démo", () => {
  let base = "";
  let close = () => {};
  const previousUrl = process.env.MATCHING_SERVICE_URL;
  beforeAll(async () => {
    process.env.MATCHING_SERVICE_URL = "http://127.0.0.1:9"; // repli TypeScript, sans dépendre du service Python
    const server = createApp().listen(0);
    await new Promise((r) => server.once("listening", r));
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/volunteers`;
    close = () => server.close();
  });
  afterAll(() => { close(); process.env.MATCHING_SERVICE_URL = previousUrl; });

  const ORG = { "x-organizer-pin": "2027" };
  const post = (path: string, body?: unknown, headers: Record<string, string> = {}) =>
    fetch(`${base}${path}`, { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: body ? JSON.stringify(body) : undefined });
  const spots = async (shiftId: string) => {
    const { shifts } = (await (await fetch(`${base}/shifts/festa-legnu-demo`)).json()) as { shifts: { id: string; spotsRemaining: number }[] };
    return shifts.find((s) => s.id === shiftId)!.spotsRemaining;
  };

  it("une inscription consomme une place, la remise à zéro la rend", async () => {
    const reg = (await (await post("/register-and-match", {
      fairId: "festa-legnu-demo", firstName: "Ghjulia", lastName: "Santoni", phone: "06 12 34 56 78", age: 22,
      skills: ["accueil_badges"], availabilities: ["samedi_matin"], languages: ["fr"],
    })).json()) as { volunteer: { id: string; accessToken: string }; matches: { shift: { id: string }; score: number; matchReason: string }[]; source: string };
    expect(reg.source).toBe("fallback_ts");
    const shiftId = reg.matches[0].shift.id;
    const before = await spots(shiftId);

    const accept = await post("/accept", {
      fairId: "festa-legnu-demo", volunteerId: reg.volunteer.id, accessToken: reg.volunteer.accessToken, shiftId,
      matchScore: reg.matches[0].score, matchReason: reg.matches[0].matchReason,
    });
    expect(accept.status).toBe(200);
    expect(await spots(shiftId)).toBe(before - 1);

    // Planning organisateur : le prénom apparaît sur le poste, et rien d'autre du profil
    expect((await fetch(`${base}/planning/festa-legnu-demo`)).status).toBe(401); // réservé à l'organisateur
    expect((await fetch(`${base}/planning/festa-legnu-demo`, { headers: { "x-organizer-pin": "0000" } })).status).toBe(401);
    const planning = await (await fetch(`${base}/planning/festa-legnu-demo`, { headers: ORG })).json();
    const row = planning.rows.find((r: { shift: { id: string } }) => r.shift.id === shiftId);
    expect(row.volunteers.map((v: { firstName: string }) => v.firstName)).toEqual(["Ghjulia"]);
    expect(row.missing).toBe(before - 1);
    expect(row.filled).toBe(row.shift.spotsTotal - row.missing);
    const raw = JSON.stringify(planning);
    expect(raw).not.toContain(reg.volunteer.accessToken);
    expect(raw).not.toMatch(/"age"|"skills"|"phone"|"lastName"/);

    // Liste des inscrits (téléphone pour appeler / WhatsApp) : PIN obligatoire, jamais le jeton du pass
    expect((await fetch(`${base}/festa-legnu-demo`)).status).toBe(401);
    const roster = await (await fetch(`${base}/festa-legnu-demo`, { headers: ORG })).json();
    expect(roster.volunteers).toHaveLength(1);
    expect(roster.volunteers[0]).toMatchObject({ firstName: "Ghjulia", lastName: "Santoni", phone: "06 12 34 56 78" });
    expect(roster.volunteers[0].mission.id).toBe(shiftId);
    expect(JSON.stringify(roster)).not.toContain(reg.volunteer.accessToken);

    expect((await post("/demo/reset")).status).toBe(401);
    expect((await post("/demo/reset", undefined, ORG)).status).toBe(204);
    expect(await spots(shiftId)).toBe(before);
    expect((await fetch(`${base}/pass/${reg.volunteer.accessToken}`)).status).toBe(404); // le pass n'existe plus côté serveur
    const after = await (await fetch(`${base}/planning/festa-legnu-demo`, { headers: ORG })).json();
    expect(after.rows.every((r: { volunteers: unknown[] }) => r.volunteers.length === 0)).toBe(true);
    expect((await (await fetch(`${base}/festa-legnu-demo`, { headers: ORG })).json()).volunteers).toEqual([]);
  });
});

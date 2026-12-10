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

  const post = (path: string, body?: unknown) =>
    fetch(`${base}${path}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  const spots = async (shiftId: string) => {
    const { shifts } = (await (await fetch(`${base}/shifts/festa-legnu-demo`)).json()) as { shifts: { id: string; spotsRemaining: number }[] };
    return shifts.find((s) => s.id === shiftId)!.spotsRemaining;
  };

  it("une inscription consomme une place, la remise à zéro la rend", async () => {
    const reg = (await (await post("/register-and-match", {
      fairId: "festa-legnu-demo", firstName: "Ghjulia", age: 22,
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

    expect((await post("/demo/reset")).status).toBe(204);
    expect(await spots(shiftId)).toBe(before);
    expect((await fetch(`${base}/pass/${reg.volunteer.accessToken}`)).status).toBe(404); // le pass n'existe plus côté serveur
  });
});

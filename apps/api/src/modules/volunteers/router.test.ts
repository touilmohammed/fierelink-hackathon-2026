import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../../app";
import { DEMO_ADMIN } from "../auth/store";

describe("routes bénévoles", () => {
  let base = "";
  let close = () => {};
  beforeAll(async () => {
    const server = createApp(undefined, { db: null }).listen(0);
    await new Promise((resolve) => server.once("listening", resolve));
    const root = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    base = `${root}/api/volunteers`;
    close = () => server.close();
    const login = await fetch(`${root}/api/auth/login`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(DEMO_ADMIN) });
    ORG.cookie = login.headers.get("set-cookie")!.split(";")[0];
  });
  afterAll(() => close());

  const ORG: Record<string, string> = {}; // cookie de session admin
  const post = (path: string, body?: unknown, headers: Record<string, string> = {}) =>
    fetch(`${base}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headers },
      body: body ? JSON.stringify(body) : undefined,
    });

  it("enregistre une inscription, protège la liste et conserve le planning de la foire", async () => {
    const response = await post("/register", {
      fairId: "festa-legnu-demo",
      lastName: "Luciani",
      firstName: "Ghjulia",
      age: 24,
      phone: "06 11 22 33 44",
      availabilities: ["samedi_matin", "dimanche_aprem"],
    });
    expect(response.status).toBe(201);
    const { volunteer } = await response.json() as { volunteer: { id: string; phone: string } };
    expect(volunteer.id).toBeTruthy();

    expect((await fetch(`${base}/festa-legnu-demo`)).status).toBe(401);
    const roster = await (await fetch(`${base}/festa-legnu-demo`, { headers: ORG })).json() as {
      volunteers: { id: string; phone: string }[];
    };
    expect(roster.volunteers).toHaveLength(1);
    expect(roster.volunteers[0].phone).toBe("06 11 22 33 44");

    expect((await fetch(`${base}/planning/festa-legnu-demo`)).status).toBe(401);
    const planning = await (await fetch(`${base}/planning/festa-legnu-demo`, { headers: ORG })).json() as {
      rows: { volunteers: unknown[] }[];
    };
    expect(planning.rows.length).toBeGreaterThan(0);
    expect(planning.rows.every((row) => row.volunteers.length === 0)).toBe(true);

    expect((await post("/demo/reset")).status).toBe(401);
    expect((await post("/demo/reset", undefined, ORG)).status).toBe(204);
    const afterReset = await (await fetch(`${base}/festa-legnu-demo`, { headers: ORG })).json() as { volunteers: unknown[] };
    expect(afterReset.volunteers).toEqual([]);
  });

  it("refuse les anciennes routes bénévoles de la foire retirée", async () => {
    const fairId = "sagra-barbagia-demo";
    expect((await post("/register", {
      fairId,
      lastName: "Rossi",
      firstName: "Giulia",
      age: 24,
      phone: "06 11 22 33 44",
      availabilities: ["samedi_matin"],
    })).status).toBe(404);
    expect((await fetch(`${base}/shifts/${fairId}`)).status).toBe(404);
    expect((await fetch(`${base}/planning/${fairId}`, { headers: ORG })).status).toBe(404);
    expect((await fetch(`${base}/${fairId}`, { headers: ORG })).status).toBe(404);
  });
});

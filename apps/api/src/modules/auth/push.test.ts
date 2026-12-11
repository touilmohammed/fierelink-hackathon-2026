import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { generateVAPIDKeys } from "web-push";
import { createApp } from "../../app";
import { createVapidSender, type PushSender } from "./push";
import { addAccount, createMemoryAuthStore, DEMO_ADMIN, DEMO_ARTISAN, tokenDigest } from "./store";

const subscription = (device: string) => ({
  endpoint: "https://fcm.googleapis.com/fcm/send/" + device,
  keys: { p256dh: generateVAPIDKeys().publicKey, auth: Buffer.alloc(16, 1).toString("base64url") },
  lang: "fr",
});
const signup = (email: string) => ({
  email, password: "Terracotta1", name: "Lisa Pieri", business: "Atelier Pieri",
  craft: "Poterie", town: "Corte", phone: "06 98 76 54 32",
});

it("valide la paire VAPID côté serveur", () => {
  const { publicKey, privateKey } = generateVAPIDKeys();
  const env = { VAPID_PUBLIC_KEY: publicKey, VAPID_PRIVATE_KEY: privateKey, VAPID_SUBJECT: "mailto:push@example.com" };
  expect(createVapidSender(env)?.publicKey).toBe(publicKey);
  expect(createVapidSender({ ...env, VAPID_PUBLIC_KEY: generateVAPIDKeys().publicKey })).toBe(null);
});

describe("push et décisions sur les inscriptions artisan", () => {
  const auth = createMemoryAuthStore();
  const send = vi.fn<PushSender["send"]>(async (device) => {
    if (device.endpoint.endsWith("/expired")) throw { statusCode: 410 };
    if (device.endpoint.endsWith("/failed")) throw { statusCode: 503 };
  });
  let base = "";
  let close = () => {};
  let adminCookie = "";
  let otherAdminCookie = "";
  let artisanCookie = "";
  let adminId = "";
  let otherAdminId = "";

  const call = (method: string, route: string, body?: unknown, cookie?: string, headers?: Record<string, string>) =>
    fetch(base + route, {
      method,
      headers: { "Content-Type": "application/json", ...(cookie ? { Cookie: cookie } : {}), ...headers },
      body: body === undefined ? undefined : JSON.stringify(body),
    });

  async function login(creds: { email: string; password: string }) {
    const response = await call("POST", "/auth/login", creds);
    expect(response.status).toBe(200);
    return { cookie: response.headers.get("set-cookie")!.split(";")[0], id: (await response.json()).account.id as string };
  }

  beforeAll(async () => {
    const second = { email: "organisatrice@example.com", password: "Organisatrice2027" };
    await addAccount(auth, { ...second, role: "admin", status: "active", name: "Organisation" });
    const server = createApp(undefined, { db: null, auth, pushSender: { publicKey: "test-key", send } }).listen(0);
    await new Promise((resolve) => server.once("listening", resolve));
    base = "http://127.0.0.1:" + (server.address() as AddressInfo).port + "/api";
    close = () => server.close();
    ({ cookie: adminCookie, id: adminId } = await login(DEMO_ADMIN));
    ({ cookie: otherAdminCookie, id: otherAdminId } = await login(second));
    ({ cookie: artisanCookie } = await login(DEMO_ARTISAN));
  });
  afterAll(() => close());

  it("réserve les abonnements à un admin actif, vérifie l’origine et valide les endpoints", async () => {
    expect((await call("GET", "/admin/push/config")).status).toBe(401);
    expect((await call("PUT", "/admin/push/subscription", subscription("artisan"), artisanCookie)).status).toBe(403);
    const config = await call("GET", "/admin/push/config", undefined, adminCookie);
    expect(config.headers.get("cache-control")).toBe("no-store");
    expect(await config.json()).toEqual({ publicKey: "test-key" });
    expect((await call("PUT", "/admin/push/subscription", subscription("other-origin"), adminCookie, {
      Origin: "https://other.example",
    })).status).toBe(403);
    expect((await call("PUT", "/admin/push/subscription", {
      ...subscription("bad"), endpoint: "https://example.com/push",
    }, adminCookie)).status).toBe(400);
  });

  it("diffuse une fois par appareil autorisé et nettoie un abonnement expiré sans annuler l’inscription", async () => {
    for (const [name, cookie] of [
      ["phone", adminCookie], ["desktop", adminCookie], ["expired", adminCookie], ["failed", adminCookie], ["inactive", otherAdminCookie],
    ]) {
      expect((await call("PUT", "/admin/push/subscription", subscription(name), cookie)).status).toBe(204);
    }
    expect((await call("PUT", "/admin/push/subscription", { ...subscription("desktop"), lang: "en" }, adminCookie)).status).toBe(204);
    expect((await call("DELETE", "/admin/push/subscription", subscription("desktop"), otherAdminCookie)).status).toBe(204);
    await auth.setStatus(otherAdminId, "suspended");
    const input = signup("push@example.com");
    const [first, second] = await Promise.all([call("POST", "/auth/signup", input), call("POST", "/auth/signup", input)]);
    expect([first.status, second.status].sort()).toEqual([201, 409]);
    const { account } = await (first.status === 201 ? first : second).json();
    expect(account.status).toBe("pending");
    await vi.waitFor(() => expect(send).toHaveBeenCalledTimes(4));
    const payload = JSON.parse(send.mock.calls.find(([device]) => device.endpoint.endsWith("/desktop"))![1]);
    expect(payload).toEqual({ type: "artisan-request", artisanId: account.id, title: "New craftsperson application",
      body: "A new craftsperson wants to join FiereLink.", approve: "Approve", reject: "Decline" });

    expect((await call("POST", "/auth/logout", subscription("phone"), adminCookie)).status).toBe(204);
    ({ cookie: adminCookie } = await login(DEMO_ADMIN));
    send.mockClear();
    expect((await call("POST", "/auth/signup", signup("again@example.com"))).status).toBe(201);
    await vi.waitFor(() => expect(send).toHaveBeenCalledTimes(2));
    expect(send.mock.calls.map(([device]) => new URL(device.endpoint).pathname.split("/").at(-1)).sort()).toEqual(["desktop", "failed"]);
  });

  it("traite une demande une seule fois et garde la décision, même après un second clic", async () => {
    await auth.setStatus(otherAdminId, "active");
    const other = otherAdminCookie;
    const response = await call("POST", "/auth/signup", signup("decision@example.com"));
    const { account } = await response.json();
    const path = "/admin/artisans/" + account.id + "/decision";
    expect((await call("POST", path, { status: "active" }, artisanCookie)).status).toBe(403);
    await auth.insertSession(tokenDigest("expired"), adminId, Date.now() - 1);
    expect((await call("POST", path, { status: "active" }, "fl_session=expired")).status).toBe(401);
    expect((await call("POST", path, { status: "active" }, adminCookie, { "Sec-Fetch-Site": "same-site" })).status).toBe(403);
    const results = await Promise.all([
      call("POST", path, { status: "active" }, adminCookie),
      call("POST", path, { status: "rejected" }, other),
    ]);
    expect(results.map((result) => result.status).sort()).toEqual([200, 409]);
    expect(await results.find((result) => result.status === 409)!.json()).toEqual({ error: "artisan_already_decided" });
    const record = (await auth.getAccount(account.id))!;
    expect(record.decidedBy).toBe(record.status === "active" ? adminId : otherAdminId);
    expect(Date.parse(record.decidedAt!)).toBeGreaterThan(0);
    expect((await call("POST", path, { status: record.status }, adminCookie)).status).toBe(409);

    const refused = await (await call("POST", "/auth/signup", signup("refuse@example.com"))).json();
    expect((await call("POST", "/admin/artisans/" + refused.account.id + "/decision", { status: "rejected" }, adminCookie)).status).toBe(200);
    expect((await auth.getAccount(refused.account.id))?.status).toBe("rejected");
    expect((await call("PATCH", "/admin/artisans/" + refused.account.id, { status: "active" }, adminCookie)).status).toBe(409);
    expect((await call("POST", "/auth/signup", signup("refuse@example.com"))).status).toBe(409);
  });
});

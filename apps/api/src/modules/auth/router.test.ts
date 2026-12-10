import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../../app";
import type { OutgoingEmail } from "../../lib/email";
import { DEMO_ADMIN, DEMO_ARTISAN, hashPassword, verifyPassword } from "./store";

describe("mots de passe", () => {
  it("scrypt salé : deux empreintes différentes, vérification exacte", () => {
    const a = hashPassword("Tafonu2027"), b = hashPassword("Tafonu2027");
    expect(a).not.toBe(b);
    expect(a).not.toContain("Tafonu2027");
    expect(verifyPassword("Tafonu2027", a)).toBe(true);
    expect(verifyPassword("tafonu2027", a)).toBe(false);
  });
});

describe("comptes et niveaux d'accès", () => {
  let base = "";
  let close = () => {};
  const sentEmails: OutgoingEmail[] = [];
  beforeAll(async () => {
    const server = createApp(undefined, {
      emailSender: { ready: true, send: async (email) => { sentEmails.push(email); } },
      publicAppUrl: "https://fierelink.example",
    }).listen(0);
    await new Promise((r) => server.once("listening", r));
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;
    close = () => server.close();
  });
  afterAll(() => close());

  const call = (method: string, path: string, body?: unknown, cookie?: string) =>
    fetch(`${base}${path}`, {
      method,
      headers: { "Content-Type": "application/json", ...(cookie ? { cookie } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  const login = async (creds: { email: string; password: string }) => {
    const res = await call("POST", "/auth/login", creds);
    expect(res.status).toBe(200);
    return res.headers.get("set-cookie")!.split(";")[0];
  };

  it("public : aucune route réservée sans session", async () => {
    expect((await call("GET", "/auth/me")).status).toBe(401);
    expect((await call("GET", "/admin/artisans")).status).toBe(401);
    expect((await call("GET", "/artisan/forms")).status).toBe(401);
    expect((await call("GET", "/volunteers/festa-legnu-demo")).status).toBe(401);
  });

  it("artisan : inscription en attente, validée par l'admin, puis reçoit un formulaire et y répond", async () => {
    const signup = await call("POST", "/auth/signup", {
      email: "Potiere@Exemple.fr", password: "Terracotta1", name: "Lisa Pieri", business: "Poterie Pieri",
      craft: "Potière", town: "Corte", phone: "06 98 76 54 32",
    });
    expect(signup.status).toBe(201);
    const { account } = await signup.json();
    expect(account).toMatchObject({ email: "potiere@exemple.fr", role: "artisan", status: "pending" });
    const artisanCookie = signup.headers.get("set-cookie")!.split(";")[0];
    expect((await (await call("GET", "/auth/me", undefined, artisanCookie)).json()).account.status).toBe("pending");
    expect((await call("GET", "/artisan/forms", undefined, artisanCookie)).status).toBe(403); // pas encore validé

    // Même e-mail : refusé
    expect((await call("POST", "/auth/signup", { email: "potiere@exemple.fr", password: "Autre12345", name: "X Y", business: "Xy", craft: "Xy", town: "Xy", phone: "06 00 00 00 00" })).status).toBe(409);

    const admin = await login(DEMO_ADMIN);
    // Un artisan n'a pas accès à l'administration, un admin pas à l'espace artisan
    expect((await call("GET", "/admin/artisans", undefined, artisanCookie)).status).toBe(403);
    expect((await call("GET", "/artisan/forms", undefined, admin)).status).toBe(403);

    const list = (await (await call("GET", "/admin/artisans", undefined, admin)).json()).artisans as { id: string; email: string; status: string }[];
    expect(list.map((a) => a.email)).toContain("potiere@exemple.fr");
    expect(JSON.stringify(list)).not.toMatch(/passwordHash|scrypt/);
    expect((await call("PATCH", `/admin/artisans/${account.id}`, { status: "active" }, admin)).status).toBe(200);
    expect((await call("GET", "/artisan/forms", undefined, artisanCookie)).status).toBe(200);

    // Formulaire envoyé à cet artisan seulement
    const other = list.find((a) => a.email === DEMO_ARTISAN.email)!;
    sentEmails.length = 0;
    const created = await call("POST", "/admin/forms", {
      title: "Participation 2027", message: "Merci de répondre avant le 1er juin.",
      fields: [{ label: "Besoin d'électricité ?", type: "yesno" }, { label: "Mètres linéaires", type: "number" }],
      recipientIds: [account.id], lang: "fr",
    }, admin);
    expect(created.status).toBe(201);
    const { form, delivery } = await created.json();
    expect(delivery).toEqual({ sentRecipientIds: [account.id], failedRecipientIds: [] });
    expect(sentEmails).toHaveLength(1);
    expect(sentEmails[0]).toMatchObject({ to: "potiere@exemple.fr", subject: "FiereLink — Participation 2027" });
    expect(sentEmails[0].text).toContain(`https://fierelink.example/?form=${form.id}#pro`);
    const [elec, meters] = form.fields;
    const otherCookie = await login(DEMO_ARTISAN);
    expect(other.status).toBe("active");
    expect((await (await call("GET", "/artisan/forms", undefined, otherCookie)).json()).forms).toEqual([]);
    expect((await call("PUT", `/artisan/forms/${form.id}/response`, { answers: {} }, otherCookie)).status).toBe(404);

    const inbox = (await (await call("GET", "/artisan/forms", undefined, artisanCookie)).json()).forms;
    expect(inbox).toHaveLength(1);
    expect(inbox[0].response).toBeUndefined();
    const answer = await call("PUT", `/artisan/forms/${form.id}/response`, { answers: { [elec.id]: "oui", [meters.id]: " 4 ", inconnu: "x" } }, artisanCookie);
    expect(answer.status).toBe(200);

    const adminForms = (await (await call("GET", "/admin/forms", undefined, admin)).json()).forms;
    expect(adminForms[0].recipients.map((r: { email: string }) => r.email)).toEqual(["potiere@exemple.fr"]);
    expect(adminForms[0].responses[0].answers).toEqual({ [elec.id]: "oui", [meters.id]: "4" });

    // Formulaire à un artisan non validé : refusé
    const pending = list.find((a) => a.status === "pending" && a.email !== "potiere@exemple.fr")!;
    expect((await call("POST", "/admin/forms", { title: "Test", fields: [{ label: "Q", type: "text" }], recipientIds: [pending.id] }, admin)).status).toBe(400);

    // Suspension : la session de l'artisan est fermée, la connexion refusée
    expect((await call("PATCH", `/admin/artisans/${account.id}`, { status: "suspended" }, admin)).status).toBe(200);
    expect((await call("GET", "/auth/me", undefined, artisanCookie)).status).toBe(401);
    expect((await call("POST", "/auth/login", { email: "potiere@exemple.fr", password: "Terracotta1" })).status).toBe(403);
  });

  it("déconnexion : la session ne vaut plus rien", async () => {
    const admin = await login(DEMO_ADMIN);
    expect((await call("GET", "/auth/me", undefined, admin)).status).toBe(200);
    expect((await call("POST", "/auth/logout", undefined, admin)).status).toBe(204);
    expect((await call("GET", "/auth/me", undefined, admin)).status).toBe(401);
  });
});

import assert from "node:assert/strict";

export default async function ({ base, newPage, clickText, shot }) {
  const admin = await newPage({ mobile: false });
  await admin.setViewport({ width: 1440, height: 900 });
  // Le service worker est réel. La permission, le fournisseur push et l'abonnement navigateur sont simulés.
  await admin.evaluateOnNewDocument(() => {
    let permission = "default";
    let subscription = null;
    const rawKey = new Uint8Array(65);
    rawKey[0] = 4;
    const key = btoa(String.fromCharCode(...rawKey)).replace(/=+$/, "");
    const requests = [];
    window.pushTest = { requests, deny: false, permissions: 0 };
    Object.defineProperty(Notification, "permission", { get: () => permission });
    Notification.requestPermission = async () => {
      window.pushTest.permissions++;
      permission = window.pushTest.deny ? "denied" : "granted";
      return permission;
    };
    PushManager.prototype.getSubscription = async () => subscription;
    PushManager.prototype.subscribe = async () => {
      subscription = {
        endpoint: "https://fcm.googleapis.com/fcm/send/browser-test",
        options: { applicationServerKey: rawKey.buffer },
        toJSON: () => ({ keys: { p256dh: key, auth: "AAAAAAAAAAAAAAAAAAAAAA" } }),
        unsubscribe: async () => { subscription = null; return true; },
      };
      return subscription;
    };
    const fetch = window.fetch;
    window.fetch = (input, init) => {
      if (input === "/api/admin/push/config") return Promise.resolve(Response.json({ publicKey: key }));
      if (input === "/api/admin/push/subscription") {
        requests.push({ method: init.method, body: JSON.parse(init.body) });
        return Promise.resolve(new Response(null, { status: 204 }));
      }
      return fetch(input, init);
    };
  });
  await admin.goto(base + "/#organiser", { waitUntil: "domcontentloaded" });
  await admin.evaluate(() => navigator.serviceWorker.ready);
  const alerts = async () => {
    await admin.waitForSelector(".bell", { visible: true });
    await admin.click(".bell");
    await admin.waitForSelector(".alert-dialog[open] .push-settings");
  };
  await alerts();
  await admin.waitForFunction(() => document.querySelector(".push-settings").textContent.includes("Activer les notifications"));
  assert.equal(await admin.evaluate(() => window.pushTest.permissions), 0);
  await clickText(admin, "Activer les notifications", ".push-settings button");
  await admin.waitForFunction(() => document.querySelector(".push-settings").textContent.includes("Notifications activées"));
  assert.equal(await admin.evaluate(() => window.pushTest.requests.at(-1).method), "PUT");
  await shot(admin, "push-active");
  await clickText(admin, "Désactiver sur cet appareil", ".push-settings button");
  assert.equal(await admin.evaluate(() => window.pushTest.requests.at(-1).method), "DELETE");

  await admin.reload({ waitUntil: "domcontentloaded" });
  await admin.evaluate(() => { window.pushTest.deny = true; });
  await alerts();
  await admin.waitForFunction(() => document.querySelector(".push-settings").textContent.includes("Activer les notifications"));
  await clickText(admin, "Activer les notifications", ".push-settings button");
  await admin.waitForFunction(() => document.querySelector(".push-settings").textContent.includes("autorisation a été refusée"));
  assert.equal(await admin.evaluate(() => window.pushTest.requests.length), 0);

  await admin.evaluateOnNewDocument(() => { delete window.PushManager; });
  await admin.reload({ waitUntil: "domcontentloaded" });
  await alerts();
  await admin.waitForFunction(() => document.querySelector(".push-settings").textContent.includes("indisponibles dans ce navigateur"));

  const response = await fetch(base + "/api/auth/signup", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "decision-push@example.com", password: "Terracotta1", name: "Lisa Pieri",
      business: "Atelier Décision", craft: "Poterie", town: "Corte", phone: "06 98 76 54 32" }),
  });
  assert.equal(response.status, 201);
  const { account } = await response.json();
  const url = base + "/?artisan=" + account.id;
  const row = '.artisan-row[data-artisan="' + account.id + '"]';
  const open = async (action) => {
    await admin.goto(url + "&decision=" + action + "#organiser/artisans", { waitUntil: "domcontentloaded" });
    await admin.waitForSelector(row + '[data-focused="true"]');
    await admin.waitForSelector(".artisan-decision[open]");
  };
  await open("reject");
  assert.match(await admin.$eval(".artisan-decision", (dialog) => dialog.textContent), /Atelier Décision/);
  await shot(admin, "confirmation-refus");
  await clickText(admin, "Annuler", ".artisan-decision button");
  await admin.waitForSelector(row + ".pending");

  await open("approve");
  await clickText(admin, "Valider", ".artisan-decision button");
  await admin.waitForSelector(row + ".active");
  await admin.goto(url + "&decision=reject#organiser/artisans", { waitUntil: "domcontentloaded" });
  await admin.waitForFunction(() => document.querySelector("#artisan-accounts").textContent.includes("déjà été traitée"));
  assert.equal(await admin.$(".artisan-decision[open]"), null);

  const signedOut = await newPage({ login: false, isolated: true });
  const signedOutResponse = await signedOut.goto(url + "&decision=reject#organiser/artisans", { waitUntil: "domcontentloaded" });
  assert.equal(signedOutResponse.status(), 200);
  await signedOut.waitForSelector(".pro-gate #pro-email", { timeout: 8000 }).catch(async (error) => {
    const body = await signedOut.$eval("body", (el) => el.innerText.slice(0, 180)).catch(() => "");
    throw new Error(signedOut.url() + " : " + body, { cause: error });
  });
  await signedOut.type("#pro-email", "admin@fierelink.demo");
  await signedOut.type("#pro-password", "FiereLink2027");
  await signedOut.click(".pro-form button[type=submit]");
  await signedOut.waitForSelector(row + '[data-focused="true"]');
  assert.equal(await signedOut.$(".artisan-decision[open]"), null);
  await signedOut.close();
  return "permission simulée, activation, désactivation, refus navigateur, lien ciblé, annulation et décision concurrente";
}

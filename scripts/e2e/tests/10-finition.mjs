// Finition avant pitch : connexion à l'espace pro, en-têtes de sécurité, parcours bénévole en anglais, corse et italien.
import assert from "node:assert/strict";

export default async function ({ base, newPage, clickText, shot, wait, fetchAs }) {
  // --- Connexion admin (e-mail + mot de passe) ---
  const page = await newPage({ login: false, mobile: false });
  await page.setViewport({ width: 1440, height: 900 });
  const res = await page.goto(`${base}/#organiser/carte`, { waitUntil: "domcontentloaded" });
  const csp = res.headers()["content-security-policy"];
  assert.match(csp, /script-src 'self'(;|$)/, "CSP sur la page");
  assert.equal(res.headers()["x-frame-options"], "DENY");
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForSelector(".pro-gate #pro-email");
  assert.equal(await page.$(".org-panel"), null, "centre de contrôle verrouillé");
  const typeIn = async (sel, v) => { await page.click(sel, { clickCount: 3 }); await page.type(sel, v); };
  assert.equal(await page.$eval("#pro-heading", (el) => el.textContent), "Connexion");
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await shot(page, "connexion-bureau");
  await page.click(".pro-form button[type=submit]");
  await page.waitForSelector("#pro-email-error");
  await page.waitForFunction(() => document.activeElement?.id === "pro-email");
  assert.equal(await page.$eval("#pro-email", (el) => el.getAttribute("aria-invalid")), "true");
  assert.equal(await page.$eval(".pro-demo", (el) => el.open), false);
  await page.click(".pro-demo summary");
  assert.equal(await page.$eval(".pro-demo", (el) => el.open), true);
  await page.click(".pro-demo summary");
  await typeIn("#pro-email", "admin@fierelink.demo");
  await typeIn("#pro-password", "mauvais-mot-de-passe");
  await page.click(".pro-password-toggle");
  assert.equal(await page.$eval("#pro-password", (el) => el.type), "text");
  await page.click(".pro-password-toggle");
  assert.equal(await page.$eval("#pro-password", (el) => el.type), "password");
  await page.click(".pro-form button[type=submit]");
  await page.waitForSelector(".pro-gate .error-box");
  assert.match(await page.$eval(".pro-gate .error-box", (e) => e.textContent), /E-mail ou mot de passe incorrect/);
  await shot(page, "connexion-refusee");
  await typeIn("#pro-password", "FiereLink2027");
  await page.click(".pro-form button[type=submit]");
  await page.waitForSelector(".org-panel");
  await page.waitForFunction(() => [...document.querySelectorAll(".org-panel button")].some((b) => /Bénévoles \(\d+\/\d+\)/.test(b.textContent)));
  assert.equal(await page.evaluate(() => document.cookie), "", "le jeton de session n'est pas lisible par la page (HttpOnly)");
  // La session tient au rechargement
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForSelector(".org-panel");
  // Déconnexion : retour à l'écran de connexion
  await clickText(page, "Se déconnecter", ".org-top button");
  await page.waitForSelector(".pro-gate #pro-email");

  // --- Parcours bénévole en anglais ---
  const vol = await newPage({ login: false });
  await vol.goto(`${base}/join/festa-legnu-demo`, { waitUntil: "domcontentloaded" });
  await vol.waitForSelector(".volunteer-form");
  await clickText(vol, "EN", ".langs button");
  assert.equal(await vol.$eval(".volunteer-form h2", (e) => e.textContent), "Become a volunteer");
  await clickText(vol, "Submit my registration");
  await vol.waitForSelector(".volunteer-form .error");
  assert.match(await vol.$eval(".volunteer-form .error", (e) => e.textContent), /Enter between 2 and 80 characters/);
  await vol.type("#vol-lastname", "Santoni");
  await vol.type("#vol-firstname", "Maria");
  await vol.type("#vol-age", "31");
  await vol.type("#vol-phone", "06 12 34 56 78");
  await clickText(vol, "Saturday morning");
  await shot(vol, "benevole-en");
  await clickText(vol, "Submit my registration");
  await vol.waitForSelector(".pass-card");
  assert.match(await vol.$eval(".pass-card", (e) => e.textContent), /Registration confirmed/);
  await clickText(vol, "CO", ".langs button");
  assert.match(await vol.$eval(".pass-card", (e) => e.textContent), /Iscrizzione cunfirmata/);
  assert.match(await vol.$eval(".pass-card", (e) => e.textContent), /Sabbatu mane/);
  await clickText(vol, "IT", ".langs button");
  assert.match(await vol.$eval(".pass-card", (e) => e.textContent), /Iscrizione confermata/);
  assert.match(await vol.$eval(".pass-card", (e) => e.textContent), /Sabato mattina/);
  await shot(vol, "inscription-italien");
  await shot(vol, "inscription-corse");

  // --- Téléphone en HTTP sur le Wi-Fi local (http://IP-du-PC:3000) : pas de contexte sécurisé, donc
  // ni crypto.randomUUID ni navigator.clipboard. Simulé ici ; ajouter un stand et copier doivent marcher.
  const lan = await newPage();
  await lan.evaluateOnNewDocument(() => {
    Object.defineProperty(Crypto.prototype, "randomUUID", { value: undefined, configurable: true });
    Object.defineProperty(Navigator.prototype, "clipboard", { get: () => undefined, configurable: true });
    Object.defineProperty(Navigator.prototype, "share", { value: undefined, configurable: true });
    document.execCommand = (cmd) => { window.__execCopy = cmd === "copy" ? document.activeElement?.value ?? "" : null; return cmd === "copy"; };
  });
  await lan.goto(`${base}/#organiser/carte`, { waitUntil: "domcontentloaded" });
  await lan.waitForSelector(".org-panel");
  assert.equal(await lan.evaluate(() => typeof crypto.randomUUID), "undefined");
  await clickText(lan, "Ajouter un stand");
  await clickText(lan, "Produits du terroir");
  await lan.tap(".map");
  await wait(300);
  await clickText(lan, "C'est le bon endroit");
  await lan.type(".field input", "Stand ajouté en HTTP");
  await clickText(lan, "Enregistrer");
  await wait(400);
  assert.equal(await lan.$$eval(".stand-pin:not(.ghost)", (e) => e.length), 27, "stand ajouté sans randomUUID");
  await clickText(lan, "Communiquer", ".org-panel button");
  await clickText(lan, "Copier");
  await lan.waitForSelector(".toast");
  assert.equal(await lan.$eval(".toast", (e) => e.textContent), "Copié ✓");
  assert.match(await lan.evaluate(() => window.__execCopy), /^Festa di u Legnu/);
  await clickText(lan, "Carte", ".side-nav button");
  await clickText(lan, "Réinitialiser la démo");
  await clickText(lan, "Oui, tout remettre");

  // Remise à l'état de départ pour les autres scénarios
  const reset = await fetchAs(`${base}/api/volunteers/demo/reset`, { method: "POST" });
  assert.equal(reset.status, 204);
  return "connexion admin, CSP, parcours bénévole EN/CO/IT, HTTP sur Wi-Fi (sans contexte sécurisé)";
}

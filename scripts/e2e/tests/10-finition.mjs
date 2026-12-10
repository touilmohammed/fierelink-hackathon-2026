// Finition avant pitch : PIN organisateur, en-têtes de sécurité, parcours bénévole en anglais et en corse.
import assert from "node:assert/strict";

export default async function ({ base, newPage, clickText, shot, wait }) {
  // --- PIN organisateur ---
  const page = await newPage({ organizerPin: false });
  const res = await page.goto(`${base}/#organiser/carte`, { waitUntil: "domcontentloaded" });
  const csp = res.headers()["content-security-policy"];
  assert.match(csp, /script-src 'self'(;|$)/, "CSP sur la page");
  assert.equal(res.headers()["x-frame-options"], "DENY");
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForSelector(".pin-pad");
  assert.equal(await page.$(".org-panel"), null, "organisateur verrouillé");
  const type = async (code) => { for (const d of code) await clickText(page, d, ".pin-pad button"); };
  await type("1234");
  await page.waitForSelector(".pin-gate .error");
  assert.match(await page.$eval(".pin-gate .error", (e) => e.textContent), /Code incorrect/);
  await shot(page, "pin-faux");
  await type("2027");
  await page.waitForSelector(".org-panel");
  await page.waitForFunction(() => [...document.querySelectorAll(".org-panel button")].some((b) => /Bénévoles \(\d+\/\d+\)/.test(b.textContent)));
  // Le PIN tient le temps de l'onglet
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForSelector(".org-panel");

  // --- Parcours bénévole en anglais ---
  const vol = await newPage({ organizerPin: false });
  await vol.goto(`${base}/join/festa-legnu-demo`, { waitUntil: "domcontentloaded" });
  await vol.waitForSelector(".volunteer-form");
  await clickText(vol, "EN", ".langs button");
  assert.equal(await vol.$eval(".volunteer-form h2", (e) => e.textContent), "Join the volunteer team");
  await clickText(vol, "See my 3 recommended tasks");
  assert.match(await vol.$eval(".error-box", (e) => e.textContent), /Last name must be at least 2 characters/);
  await vol.type("#vol-firstname", "Maria");
  await vol.type("#vol-lastname", "Santoni");
  await vol.type("#vol-phone", "06 12 34 56 78");
  await vol.type("#vol-age", "31");
  await clickText(vol, "Welcome desk & badges");
  await clickText(vol, "Saturday morning");
  await clickText(vol, "Italian");
  await shot(vol, "benevole-en");
  await clickText(vol, "See my 3 recommended tasks");
  await vol.waitForSelector(".match-card");
  assert.equal(await vol.$eval(".volunteer-form h2", (e) => e.textContent), "Tasks for Maria");
  assert.match(await vol.$eval(".match-card .score-badge", (e) => e.textContent), /^\d+% match$/);
  await clickText(vol, "Accept this task");
  await vol.waitForSelector(".pass-card");
  assert.match(await vol.$eval(".pass-card", (e) => e.textContent), /Confirmed volunteer/);
  await clickText(vol, "CO", ".langs button");
  assert.match(await vol.$eval(".pass-card", (e) => e.textContent), /Vuluntariu cunfirmatu/);
  await shot(vol, "pass-corse");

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
  await clickText(lan, "Communiquer");
  await clickText(lan, "Copier");
  await lan.waitForSelector(".toast");
  assert.equal(await lan.$eval(".toast", (e) => e.textContent), "Copié ✓");
  assert.match(await lan.evaluate(() => window.__execCopy), /^🌲 Festa di u Legnu/);
  await clickText(lan, "Carte", ".side-nav button");
  await clickText(lan, "Réinitialiser la démo");
  await clickText(lan, "Oui, tout remettre");

  // Remise à l'état de départ pour les autres scénarios
  const reset = await fetch(`${base}/api/volunteers/demo/reset`, { method: "POST", headers: { "x-organizer-pin": "2027" } });
  assert.equal(reset.status, 204);
  return "PIN, CSP, parcours bénévole EN/CO, HTTP sur Wi-Fi (sans contexte sécurisé)";
}

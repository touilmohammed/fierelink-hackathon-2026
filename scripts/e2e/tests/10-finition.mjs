// Finition avant pitch : PIN organisateur, en-têtes de sécurité, parcours bénévole en anglais et en corse.
import assert from "node:assert/strict";

export default async function ({ base, newPage, clickText, shot, wait }) {
  // --- PIN organisateur ---
  const page = await newPage({ organizerPin: false });
  const res = await page.goto(`${base}/#organiser`, { waitUntil: "domcontentloaded" });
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
  assert.match(await vol.$eval(".error-box", (e) => e.textContent), /First name must be at least 2 characters/);
  await vol.type("#vol-firstname", "Maria");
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

  // Remise à l'état de départ pour les autres scénarios
  const reset = await fetch(`${base}/api/volunteers/demo/reset`, { method: "POST", headers: { "x-organizer-pin": "2027" } });
  assert.equal(reset.status, 204);
  return "PIN, CSP, parcours bénévole EN/CO";
}

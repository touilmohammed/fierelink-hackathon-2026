// Inscription, récapitulatif local et remise à zéro par l'organisateur.
import assert from "node:assert/strict";

export default async function ({ base, newPage, clickText, shot }) {
  const page = await newPage();
  await page.goto(`${base}/#plan`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".stand-pin");
  await clickText(page, "Bénévole");
  await page.waitForSelector("#vol-firstname");
  assert.equal(new URL(page.url()).pathname, "/join/festa-legnu-demo");

  await page.type("#vol-lastname", "Albertini");
  await page.type("#vol-firstname", "Ghjulia");
  await page.type("#vol-age", "17");
  assert.equal(await page.$eval("button[type=submit]", (button) => button.disabled), true);
  await page.$eval("#vol-age", (input) => input.select());
  await page.type("#vol-age", "22");
  await page.type("#vol-phone", "06 12 34 56 78");
  await clickText(page, "Samedi matin");
  await clickText(page, "Samedi après-midi");
  await shot(page, "inscription");
  await page.click("button[type=submit]");
  await page.waitForSelector(".pass-card", { timeout: 15000 });
  assert.match(await page.$eval(".pass-card", (el) => el.textContent), /Ghjulia Albertini.*Samedi matin/);
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForSelector(".pass-card");
  await shot(page, "inscription-confirmee");

  await clickText(page, "Retour au plan de la foire");
  await page.waitForSelector(".stand-pin");
  assert.match(await page.$eval(".join-cta", (el) => el.textContent), /Mon inscription/);
  await clickText(page, "Organiser");
  await page.waitForSelector(".org-shell .hero");
  await clickText(page, "Zones et stands", ".side-nav button");
  await page.waitForSelector(".org-panel");
  await clickText(page, "Réinitialiser la démo");
  await page.waitForSelector("dialog[open]");
  await shot(page, "confirmation-remise-a-zero");
  const reset = page.waitForResponse((response) => response.url().endsWith("/api/volunteers/demo/reset"));
  await clickText(page, "Oui, tout remettre");
  assert.equal((await reset).status(), 204);

  await clickText(page, "Vue visiteur", ".org-toggle");
  await page.waitForSelector(".stand-pin");
  assert.match(await page.$eval(".join-cta", (el) => el.textContent), /Bénévole/);
  return "âge minimum, inscription, récupération locale, retour au plan et réinitialisation";
}

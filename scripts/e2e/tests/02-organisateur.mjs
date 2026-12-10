// Scénario A : ajout d'un stand en mode simplifié, synchro vers la vue visiteur, suppression, photo du plan papier.
import assert from "node:assert/strict";
import path from "node:path";

export default async function ({ base, root, newPage, clickText, shot, wait }) {
  const page = await newPage();
  const count = () => page.$$eval(".stand-pin:not(.ghost)", (e) => e.length);
  await page.goto(`${base}/#organiser/carte`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".org-panel");
  await page.waitForSelector(".stand-pin");
  await wait(800);
  assert.equal(await count(), 26);

  await clickText(page, "Ajouter un stand");
  await clickText(page, "Produits du terroir");
  await page.tap(".map");
  await wait(300);
  await clickText(page, "C'est le bon endroit");
  await page.type(".field input", "Miel de châtaignier");
  await clickText(page, "Plus de détails");
  await clickText(page, "220V");
  await clickText(page, "À prêter");
  await shot(page, "details");
  await clickText(page, "Enregistrer");
  await wait(500);
  assert.equal(await count(), 27, "stand ajouté");
  assert.match(await page.$eval(".summary", (e) => e.textContent), /27 stands · 8 avec électricité · 7 barnums/);

  // Vue visiteur dans un 2e onglet (même stockage) : le stand ajouté y figure
  const visitor = await newPage();
  await visitor.goto(`${base}/#plan`, { waitUntil: "domcontentloaded" });
  await visitor.waitForSelector(".stand-pin");
  assert.equal(await visitor.$$eval(".stand-pin", (e) => e.length), 27, "synchro vers la vue visiteur");

  // Suppression avec confirmation (le nouveau stand n'a pas de numéro : pastille « • »)
  await page.bringToFront();
  await page.evaluate(() => [...document.querySelectorAll(".stand-pin")].find((p) => p.textContent === "•")?.parentElement.click());
  await wait(400);
  await clickText(page, "Supprimer");
  await clickText(page, "Oui, supprimer");
  assert.equal(await count(), 26, "stand supprimé");
  await visitor.bringToFront();
  await wait(600);
  assert.equal(await visitor.$$eval(".stand-pin", (e) => e.length), 26, "suppression synchronisée");

  // Photo du plan papier posée par 3 coins
  await page.bringToFront();
  await clickText(page, "Plan papier");
  const input = await page.$("input[type=file]:not([capture])");
  await input.uploadFile(path.join(root, "apps/web/public/icon-512.png"));
  await page.waitForSelector(".corner-handle");
  assert.equal(await page.$$eval(".corner-handle", (e) => e.length), 3);
  await clickText(page, "Enregistrer");
  await wait(500);
  assert.equal(await page.$$eval(".plan-photo", (e) => e.length), 1, "photo du plan enregistrée");
  await shot(page, "photo-plan");
  return "ajout, synchro, suppression, photo";
}

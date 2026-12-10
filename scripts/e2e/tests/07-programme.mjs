// Module 1 : programme. Visiteur (en ce moment, à suivre, renvoi vers le plan) et organisateur
// (ajout d'un rendez-vous en touchant la carte, synchro vers la vue visiteur, suppression).
import assert from "node:assert/strict";

const SITE1 = "00000000-0000-4000-8000-000000000001";
const SITE2 = "00000000-0000-4000-8000-000000000002";

export default async function ({ base, newPage, clickText, shot, wait }) {
  // --- Visiteur, horloge de démo fixée au samedi 11 h ---
  const page = await newPage();
  const open = async (p, url) => { await p.goto(url, { waitUntil: "domcontentloaded" }); await p.reload({ waitUntil: "domcontentloaded" }); };
  await open(page, `${base}/?now=2027-07-10T11:00#programme`);
  await page.waitForSelector(".program-item");
  const live = await page.$$eval(".program-item.live h3", (e) => e.map((h) => h.textContent));
  assert.deepEqual(live.sort(), ["Forge de lames", "Sciage à la gruminette", "Sortie nature en forêt de Padula"], "en ce moment");
  const upNext = await page.$$eval(".program-now .program-item:not(.live) h3", (e) => e.map((h) => h.textContent));
  assert.equal(upNext[0], "Repas en forêt", "à suivre");
  assert.equal(await page.$$eval(".program-day .program-item", (e) => e.length), 9, "9 rendez-vous le samedi");
  await shot(page, "programme-maintenant");

  // Démonstration sur un stand de l'autre site → bascule de site et fiche du stand
  const showOn = (title) => page.evaluate((t) => {
    const card = [...document.querySelectorAll(".program-day .program-item")].find((c) => c.querySelector("h3").textContent === t);
    card.querySelector("button").click();
  }, title);
  await showOn("Sciage à la gruminette");
  await page.waitForSelector(".sheet");
  await page.waitForSelector(".stand-pin.selected");
  assert.match(page.url(), new RegExp(`site=${SITE2}`));
  assert.match(page.url(), /#plan$/);
  assert.equal(await page.$$eval(".stand-pin.selected", (e) => e.length), 1, "stand sélectionné");
  await shot(page, "programme-vers-stand");

  // Concert dans une zone (pas de stand) → repère sur le plan du village
  await clickText(page, "Programme");
  await page.waitForSelector(".program-item");
  await showOn("Chants polyphoniques");
  await page.waitForSelector(".program-highlight");
  assert.match(page.url(), new RegExp(`site=${SITE1}`));
  assert.equal(await page.$$eval(".sheet", (e) => e.length), 0, "pas de fiche stand pour une zone");
  await shot(page, "programme-vers-zone");

  // --- Organisateur : ajouter un concert le dimanche soir ---
  const org = await newPage();
  await open(org, `${base}/#organiser/carte`);
  await org.waitForSelector(".org-panel");
  await wait(600);
  await clickText(org, "Programme (9)");
  assert.equal(await org.$$eval(".program-list li", (e) => e.length), 9);
  await clickText(org, "Ajouter au programme");
  await clickText(org, "Concert", ".tile");
  await org.tap(".map");
  await wait(300);
  await clickText(org, "C'est le bon endroit");
  await org.waitForSelector(".org-panel form");
  await org.click(".field input", { clickCount: 3 });
  await org.type(".field input", "Bal de clôture");
  await org.select("select[name=day]", "2027-07-11");
  await org.select("select[name=hour]", "21");
  await org.select("select[name=minute]", "30");
  await org.select("select[name=duration]", "90");
  await shot(org, "programme-formulaire");
  await clickText(org, "Enregistrer");
  await wait(400);
  assert.match(await org.$eval(".org-panel", (e) => e.textContent), /Programme \(10\)/, "rendez-vous ajouté");

  // Synchro : le visiteur le voit « en ce moment » le dimanche à 22 h
  const visitor = await newPage();
  await open(visitor, `${base}/?now=2027-07-11T22:00#programme`);
  await visitor.waitForSelector(".program-item");
  const liveSunday = await visitor.$$eval(".program-item.live h3", (e) => e.map((h) => h.textContent));
  assert.deepEqual(liveSunday, ["Bal de clôture"], "synchro vers la vue visiteur");

  // Suppression avec confirmation
  await org.bringToFront();
  await clickText(org, "Programme (10)");
  await clickText(org, "Bal de clôture", ".program-list button");
  await org.waitForSelector(".program-highlight");
  await clickText(org, "Supprimer");
  await clickText(org, "Oui, supprimer");
  await wait(300);
  assert.match(await org.$eval(".org-panel", (e) => e.textContent), /Programme \(9\)/, "rendez-vous supprimé");
  return "en ce moment, renvoi stand/zone, ajout, synchro, suppression";
}

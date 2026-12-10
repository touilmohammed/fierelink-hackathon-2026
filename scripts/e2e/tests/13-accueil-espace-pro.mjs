// Parcours visiteur de la maquette : accueil, espace pro (3 rôles), espace exposant « Mon stand » branché sur le plan.
import assert from "node:assert/strict";

export default async function ({ base, newPage, clickText, shot, wait }) {
  const page = await newPage({ organizerPin: false });
  await page.goto(`${base}/?now=2027-07-10T11:00`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".home");
  assert.equal(await page.$eval(".tabs button.on", (b) => b.textContent), "Accueil", "accueil par défaut");
  assert.match(await page.$eval(".home .page-title", (e) => e.textContent), /Festa di u Legnu/);
  assert.match(await page.$eval(".home .box", (e) => e.textContent), /^En ce moment/, "ce qui se passe à 11 h");
  await wait(700);
  await shot(page, "accueil");

  await clickText(page, "Explorer la carte");
  await page.waitForSelector(".stand-pin");
  assert.equal(new URL(page.url()).hash, "#plan");
  await clickText(page, "Accueil", ".tabs button");
  await clickText(page, "Météo et infos pratiques");
  await page.waitForSelector(".card.weather");
  assert.equal(await page.$eval(".tabs button.on", (b) => b.textContent), "Accueil");

  // Espace pro : organisateur (code), bénévole, exposant
  await clickText(page, "Espace pro", ".tabs button");
  assert.equal(await page.$$eval(".pro .card-link", (c) => c.length), 3);
  await shot(page, "espace-pro");
  await clickText(page, "Je suis organisateur");
  await page.waitForSelector(".pin-pad");
  assert.equal(await page.$eval(".tabs button.on", (b) => b.textContent), "Espace pro");

  // Exposant : retrouver son stand, voir son emplacement, compléter sa fiche
  await clickText(page, "Espace pro", ".tabs button");
  await clickText(page, "Je suis exposant");
  await page.type(".exhibitor .search input", "couteaux");
  await wait(300);
  await clickText(page, "Couteaux forgés", ".search-results button");
  await page.waitForSelector(".exhibitor .hero");
  const name = await page.$eval(".exhibitor .hero h2", (e) => e.textContent);
  assert.match(await page.$eval(".exhibitor .box", (e) => e.textContent), /Forge de lames/, "rendez-vous du stand");
  await shot(page, "mon-stand");
  await clickText(page, "Modifier ma fiche");
  await page.$eval("#ex-demo", (e) => { e.value = ""; });
  await page.type("#ex-demo", "Forge en direct toutes les heures");
  await clickText(page, "Enregistrer les modifications");
  await page.waitForSelector(".toast");
  assert.match(await page.$eval(".exhibitor .hero", (e) => e.textContent), /Forge en direct toutes les heures/);
  // La fiche modifiée est celle du plan visiteur
  await clickText(page, "Mon emplacement");
  await page.waitForSelector(".sheet");
  assert.equal(await page.$eval(".sheet h2", (e) => e.textContent), name);
  assert.match(await page.$eval(".sheet", (e) => e.textContent), /Forge en direct toutes les heures/);
  // Le choix du stand est retenu sur l'appareil
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.goto(`${base}/#exposant`, { waitUntil: "domcontentloaded" });
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForSelector(".exhibitor .hero");

  // Grand écran : onglets en barre latérale
  const desk = await newPage({ mobile: false, organizerPin: false });
  await desk.setViewport({ width: 1440, height: 900 });
  await desk.goto(`${base}/?now=2027-07-10T11:00`, { waitUntil: "domcontentloaded" });
  await desk.waitForSelector(".home");
  const tabs = await desk.$eval(".tabs", (e) => { const r = e.getBoundingClientRect(); return { left: r.left, width: r.width, dir: getComputedStyle(e).flexDirection }; });
  assert.deepEqual(tabs, { left: 0, width: 240, dir: "column" });
  await wait(700);
  await shot(desk, "accueil-ordinateur");
  return `accueil (en ce moment), espace pro 3 rôles, exposant « ${name} » : fiche → plan, choix retenu, barre latérale`;
}

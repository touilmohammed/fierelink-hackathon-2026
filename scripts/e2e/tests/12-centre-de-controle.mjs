// Centre de contrôle organisateur : tableau de bord, foires, équipe & communication, navigation (bureau et téléphone).
import assert from "node:assert/strict";

export default async function ({ base, newPage, clickText, shot, wait }) {
  // --- Bureau ---
  const page = await newPage({ mobile: false });
  await page.setViewport({ width: 1440, height: 900 });
  await page.goto(`${base}/?now=2027-07-03T09:00#organiser`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".org-shell .hero");
  assert.match(await page.$eval(".hero-title", (e) => e.textContent), /Festa di u Legnu/);
  assert.equal(await page.$eval(".countdown", (e) => e.textContent), "J-7", "compte à rebours d'après ?now");
  assert.equal(await page.$$eval(".stats .stat", (s) => s.length), 4);
  await page.waitForFunction(() => /\d+\/\d+/.test(document.querySelectorAll(".stats .stat")[2].textContent), { timeout: 10000 });
  assert.equal(await page.$$eval(".fair-list li", (l) => l.length), 2, "Festa + Sagra");
  assert.ok(await page.$(".fair-list li.current"), "foire ouverte signalée");
  await page.waitForSelector(".territory-map .leaflet-interactive");
  assert.equal(await page.$$eval(".territory-map path.leaflet-interactive", (p) => p.length), 3, "2 sites Festa + 1 site Sagra");
  assert.equal(await page.$eval(".side-nav button.on", (b) => b.textContent.includes("Tableau de bord")), true);
  assert.equal(await page.$eval(".org-side", (e) => getComputedStyle(e).flexDirection), "column", "barre latérale à gauche");
  await page.waitForFunction(() => document.querySelectorAll(".territory-map .leaflet-tile-loaded").length > 0, { timeout: 8000 }).catch(() => { /* tuiles en ligne seulement */ });
  await shot(page, "tableau-de-bord");

  // Foires : fiche de la foire ouverte, programme complet, lien vers la carte
  await clickText(page, "Foires", ".side-nav button");
  assert.equal(new URL(page.url()).hash, "#organiser/foires");
  assert.equal(await page.$$eval(".fair-card", (c) => c.length), 2);
  assert.equal(await page.$$eval(".agenda li", (l) => l.length), 16, "16 rendez-vous");
  assert.ok((await page.$$eval(".rules li", (l) => l.length)) > 0, "infos pratiques");
  assert.ok(await page.$(".supports .qr svg"), "QR code à diffuser");
  await wait(700);
  await shot(page, "foires");
  await clickText(page, "Gérer le programme sur la carte");
  await page.waitForSelector(".org-panel .program-list");
  assert.equal(new URL(page.url()).hash, "#organiser/carte");
  assert.equal(await page.$eval(".org-map", (e) => getComputedStyle(e).flexDirection), "row", "panneau à droite de la carte");
  await shot(page, "carte-programme");

  // Équipe & communication côte à côte
  await clickText(page, "Équipe", ".side-nav button");
  await page.waitForSelector(".team .planning-row");
  assert.ok(await page.$(".team textarea.message"));
  assert.match(await page.$eval(".team", (e) => e.textContent), /Prénoms seulement/);
  await wait(700);
  await shot(page, "equipe");

  // Le lien direct rouvre la même section ; la cloche ramène au tableau de bord
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForSelector(".team .planning-row");
  await page.click(".bell");
  await page.waitForSelector(".hero");

  // La Sagra s'ouvre depuis le tableau de bord, sur sa fiche
  await clickText(page, "Sagra dei Sapori", ".fair-list button");
  await page.waitForFunction(() => location.search.includes("demo=sagra") && location.hash === "#organiser/foires");
  await page.waitForSelector(".fair-card.current");
  assert.match(await page.$eval(".fair-card.current h2", (e) => e.textContent), /Sagra/);
  assert.match(await page.$eval(".org-top", (e) => e.textContent), /Sagra/);

  // --- Téléphone : onglets en bas, sections accessibles ---
  const phone = await newPage();
  await phone.goto(`${base}/#organiser`, { waitUntil: "domcontentloaded" });
  await phone.waitForSelector(".hero");
  const nav = await phone.$eval(".org-side", (e) => { const r = e.getBoundingClientRect(); return { bottom: r.bottom, h: innerHeight, dir: getComputedStyle(e).flexDirection }; });
  assert.equal(nav.dir, "row");
  assert.ok(Math.abs(nav.bottom - nav.h) < 2, "barre d'onglets collée en bas");
  await wait(700);
  await shot(phone, "tableau-de-bord-mobile");
  await clickText(phone, "Carte", ".side-nav button");
  await phone.waitForSelector(".org-panel");
  await clickText(phone, "Communiquer");
  await phone.waitForSelector(".team textarea.message");
  await wait(300);
  await shot(phone, "equipe-mobile");
  // Retour visiteur
  await phone.click(".badge.adm");
  await clickText(phone, "Revenir au site public", ".org-toggle");
  await phone.waitForSelector(".tabs");
  assert.equal(await phone.$(".org-shell"), null);
  return "tableau de bord (J-7, 4 chiffres, 2 foires, carte), foires, programme → carte, équipe, liens directs, mobile";
}

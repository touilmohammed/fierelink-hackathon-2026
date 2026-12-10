// Liste « Sécurité, accès et météo » et public potentiel (instantané de démo : OSM, data.corsica, Open-Meteo).
import assert from "node:assert/strict";

export default async function ({ base, newPage, clickText, shot, wait }) {
  const page = await newPage();
  await page.goto(`${base}/#organiser/carte`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".org-panel");
  await clickText(page, "Forêt de Padula");
  await page.waitForFunction(() => /à vérifier/.test(document.querySelector(".checks-toggle")?.textContent ?? ""), { timeout: 20000 });
  // Attendre la fin de la recherche des équipements (sinon la liste dit « Recherche des équipements… »)
  await clickText(page, "Sécurité, accès et météo");
  await page.waitForFunction(() => [...document.querySelectorAll(".checks li")].some((l) => l.textContent.includes("Fontaine")), { timeout: 20000 });
  const items = await page.$$eval(".checks li", (els) => els.map((e) => `${e.className}|${e.textContent}`));
  const has = (re) => items.some((i) => re.test(i));
  assert.ok(has(/^warn\|.*poste de secours/), "manque : poste de secours");
  assert.ok(has(/Fontaine la plus proche à 70 m/), "fontaine OSM");
  assert.ok(has(/Vivario/), "gare la plus proche");
  assert.ok(has(/Site en forêt en été/), "rappel risque incendie (site en forêt)");
  assert.ok(has(/autre événement/i), "agenda aux mêmes dates");
  assert.match(await page.$eval(".audience", (e) => e.textContent), /Public potentiel : environ \d+ touristes/);
  await shot(page, "verifications");

  // Action « Ajouter » : le poste de secours placé fait baisser le compteur
  const before = Number((await page.$eval(".checks-toggle", (e) => e.textContent)).match(/(\d+) à vérifier/)[1]);
  await page.evaluate(() => [...document.querySelectorAll(".checks li")].find((l) => l.textContent.includes("poste de secours")).querySelector("button").click());
  await wait(400);
  await page.tap(".map");
  await wait(300);
  await clickText(page, "C'est le bon endroit");
  await clickText(page, "Moyenne");
  await wait(400);
  const after = Number((await page.$eval(".checks-toggle", (e) => e.textContent)).match(/(\d+) à vérifier/)?.[1] ?? 0);
  assert.equal(after, before - 1, "un point de moins à vérifier");
  return `Padula : ${before} → ${after} à vérifier`;
}

// Scénario C : le visiteur consulte le plan, change de site, cherche un stand.
import assert from "node:assert/strict";

export default async function ({ base, newPage, clickText, shot, wait }) {
  const page = await newPage();
  await page.goto(`${base}/#plan`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".stand-pin");
  await wait(800);
  assert.equal(await page.$$eval(".stand-pin", (e) => e.length), 26, "26 stands à Vezzani");
  await shot(page, "plan");

  // Recherche sur le site courant
  await page.type(".search input", "fromage");
  await wait(300);
  const hits = await page.$$eval(".search-results li", (l) => l.map((e) => e.textContent));
  assert.equal(hits.length, 1);
  assert.match(hits[0], /Fromages/);
  await page.click(".search-results button");
  await wait(800);
  assert.equal(await page.$eval(".stand-pin.selected", (e) => e.textContent), "44");
  assert.ok(await page.$(".sheet"), "fiche du stand ouverte");

  // Recherche d'un stand de l'autre site : bascule + stand visible au-dessus de la fiche
  await page.click(".search input", { clickCount: 3 });
  await page.type(".search input", "sciage");
  await wait(300);
  assert.match(await page.$eval(".search-results li", (e) => e.textContent), /Forêt de Padula/);
  await page.click(".search-results button");
  await wait(1200);
  assert.match(await page.$eval(".sites button.on", (e) => e.textContent), /Padula/);
  assert.match(page.url(), /site=00000000-0000-4000-8000-000000000002/);
  const visible = await page.evaluate(() => {
    const pin = document.querySelector(".stand-pin.selected")?.getBoundingClientRect();
    const sheet = document.querySelector(".sheet")?.getBoundingClientRect();
    return !!pin && !!sheet && pin.bottom <= sheet.top;
  });
  assert.ok(visible, "le stand sélectionné reste visible au-dessus de sa fiche");
  await shot(page, "recherche-autre-site");

  await clickText(page, "Vezzani");
  await wait(500);
  assert.equal(await page.$$eval(".stand-pin", (e) => e.length), 26);
  return "26 + 13 stands, recherche multi-sites";
}

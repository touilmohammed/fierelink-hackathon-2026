// Hors ligne léger (PWA) : après une visite en ligne, plan, programme et météo restent consultables
// sans réseau ; le mode organisateur s'ouvre aussi (PIN non vérifiable : bandeau d'avertissement).
import assert from "node:assert/strict";

export const timeoutMs = 120_000;

export default async function ({ base, newPage, clickText, shot, wait }) {
  const page = await newPage();
  // Changer seulement le #fragment ne recharge pas la page : on recharge pour relire l'onglet demandé.
  const go = async (hash) => {
    await page.goto(`${base}/${hash}`, { waitUntil: "domcontentloaded" });
    await page.reload({ waitUntil: "domcontentloaded" });
  };
  await go("#plan");
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => !!navigator.serviceWorker.controller, { timeout: 15000 });
  for (const h of ["#plan", "#autour", "#meteo"]) { await go(h); await wait(2500); }

  await page.setOfflineMode(true);
  await go("#plan");
  await page.waitForSelector(".stand-pin", { timeout: 10000 });
  assert.equal(await page.$$eval(".stand-pin", (e) => e.length), 26, "plan hors ligne");
  assert.ok(await page.$(".offline"), "bandeau hors ligne");
  await shot(page, "plan-hors-ligne");
  await go("#autour");
  await page.waitForSelector(".stand-pin");
  assert.equal(await page.$$eval(".stand-pin", (e) => e.length), 26, "ancien lien Autour vers le plan");
  await go("#meteo");
  await wait(1500);
  assert.ok(await page.$$eval(".card.weather", (e) => e.length) >= 1, "météo hors ligne");
  // Programme (données embarquées) avec l'horloge de démo
  await go("?now=2027-07-10T11:00#programme");
  await page.waitForSelector(".program-item", { timeout: 10000 });
  assert.equal(await page.$$eval(".program-item.live", (e) => e.length), 3, "programme hors ligne : en ce moment");
  assert.equal(await page.$$eval(".program-day .program-item", (e) => e.length), 9);
  await shot(page, "programme-hors-ligne");
  await page.setOfflineMode(false);

  // Admin déjà connecté sur cet appareil, puis sans réseau : la session ne peut pas être vérifiée, on entre avec un avertissement
  const org = await newPage();
  await org.goto(`${base}/#plan`, { waitUntil: "domcontentloaded" });
  await org.waitForFunction(() => !!navigator.serviceWorker.controller, { timeout: 15000 });
  await org.setOfflineMode(true);
  await org.goto(`${base}/#organiser/carte`, { waitUntil: "domcontentloaded" });
  await org.reload({ waitUntil: "domcontentloaded" });
  await org.waitForSelector(".org-panel", { timeout: 10000 });
  await org.waitForFunction(() => [...document.querySelectorAll(".org-main .offline")].some((e) => /le plan reste modifiable/.test(e.textContent)), { timeout: 10000 });
  assert.equal(await org.$$eval(".stand-pin", (e) => e.length), 26, "plan modifiable hors ligne");
  await shot(org, "organisateur-hors-ligne");
  await org.setOfflineMode(false);
  return "26 stands, programme, météo et organisateur hors ligne; ancien lien Autour vers le plan";
}

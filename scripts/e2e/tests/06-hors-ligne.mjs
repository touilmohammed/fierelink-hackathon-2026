// Hors ligne léger (PWA) : après une visite en ligne, plan, adresses et météo restent consultables sans réseau.
import assert from "node:assert/strict";

export const timeoutMs = 120_000;

export default async function ({ base, newPage, shot, wait }) {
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
  await wait(1500);
  const cards = await page.$$eval(".card", (e) => e.length);
  assert.ok(cards >= 10, `adresses hors ligne (${cards})`);
  await go("#meteo");
  await wait(1500);
  assert.ok(await page.$$eval(".card.weather", (e) => e.length) >= 1, "météo hors ligne");
  await page.setOfflineMode(false);
  return `26 stands, ${cards} cartes, météo`;
}

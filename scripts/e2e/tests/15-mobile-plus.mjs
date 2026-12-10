// Téléphone : onglets en bas d'écran, onglet « Plus » (bénévole, espace pro, langue, thème, foire).
import assert from "node:assert/strict";

export default async function ({ base, newPage, clickText, shot, wait }) {
  const page = await newPage({ login: false });
  await page.goto(`${base}/#plan`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".stand-pin");

  // Une seule ligne en haut, les onglets collés en bas, la carte entre les deux.
  const layout = await page.evaluate(() => {
    const header = document.querySelector(".visitor-header").getBoundingClientRect();
    const tabs = document.querySelector(".visitor-tabs").getBoundingClientRect();
    const map = document.querySelector(".visitor-map-canvas").getBoundingClientRect();
    return { header: header.height, tabsBottom: tabs.bottom, tabsTop: tabs.top, mapTop: map.top, mapBottom: map.bottom, h: innerHeight,
      overflow: document.documentElement.scrollWidth > innerWidth,
      actionsHidden: getComputedStyle(document.querySelector(".visitor-header .top-actions")).display === "none" };
  });
  assert.ok(layout.header <= 64, `en-tête sur une ligne (${layout.header}px)`);
  assert.ok(Math.abs(layout.tabsBottom - layout.h) <= 1, "onglets en bas de l'écran");
  assert.ok(layout.mapBottom <= layout.tabsTop + 1 && layout.mapTop < layout.h * 0.5, "la carte occupe l'écran au-dessus des onglets");
  assert.ok(!layout.overflow, "pas de débordement horizontal");
  assert.ok(layout.actionsHidden, "Bénévole et Espace pro passent dans « Plus »");
  await shot(page, "plan");

  await clickText(page, "Plus", ".visitor-tabs button");
  await page.waitForSelector(".more-page");
  assert.match(page.url(), /#plus$/);
  await shot(page, "plus");

  // Langue et thème depuis « Plus ».
  await clickText(page, "EN", ".more-row .seg button");
  await page.waitForFunction(() => document.querySelector(".more-volunteer h2")?.textContent === "Volunteer");
  await clickText(page, "Dark", ".more-row .seg button");
  await page.waitForSelector('html[data-theme="dark"]');
  await clickText(page, "Light", ".more-row .seg button");
  await page.waitForSelector('html[data-theme="light"]');
  await clickText(page, "FR", ".more-row .seg button");

  // Espace pro puis retour, et inscription bénévole.
  await clickText(page, "Se connecter", ".more-card button");
  await page.waitForSelector(".pro-gate");
  await page.goBack();
  await page.waitForSelector(".more-page");
  await clickText(page, "Bénévole", ".more-volunteer button");
  await page.waitForSelector("#vol-firstname");
  assert.match(page.url(), /\/join\/festa-legnu-demo$/);

  // Changement de foire depuis « Plus ».
  await page.goto(`${base}/#plus`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".more-page select");
  await page.select(".more-page select", "sagra");
  await page.waitForSelector(".stand-pin");
  assert.match(page.url(), /demo=sagra/);
  await wait(300);
  assert.equal(await page.$$eval(".stand-pin", (pins) => pins.length), 16);

  return "onglets en bas, « Plus » : langue, thème, espace pro, bénévole, changement de foire";
}

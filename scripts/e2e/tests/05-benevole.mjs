// Module bénévoles : inscription en 3 étapes, missions proposées, pass enregistré sur l'appareil.
import assert from "node:assert/strict";

export default async function ({ base, newPage, clickText, shot, wait }) {
  const page = await newPage();
  await page.goto(`${base}/#plan`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".stand-pin");
  await clickText(page, "Bénévole");
  await page.waitForSelector("#vol-firstname");
  assert.match(page.url(), /\/join\/festa-legnu-demo$/);

  await page.type("#vol-firstname", "Ghjulia");
  await page.type("#vol-age", "22");
  await page.evaluate(() => {
    const g = (l) => [...document.querySelectorAll(`[aria-label="${l}"] button`)];
    g("Compétences")[0].click();
    g("Disponibilités")[0].click();
    g("Disponibilités")[1].click();
  });
  await wait(300);
  await page.click("button[type=submit]");
  await page.waitForSelector(".match-card", { timeout: 15000 });
  const cards = await page.$$eval(".match-card", (e) => e.length);
  assert.ok(cards >= 1, "au moins une mission proposée");
  assert.match(await page.$eval(".match-card", (e) => e.textContent), /% compatible/);
  await shot(page, "missions");

  await page.evaluate(() => document.querySelector(".match-card .btn-primary").click());
  await page.waitForSelector(".pass-card", { timeout: 15000 });
  assert.match(await page.$eval(".pass-card", (e) => e.textContent), /Ghjulia/);
  await shot(page, "pass");

  await page.goto(`${base}/#plan`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".stand-pin");
  assert.ok(await page.evaluate(() => [...document.querySelectorAll(".top-actions button")].some((b) => b.textContent.includes("Mon Pass"))), "bouton « Mon Pass » après inscription");
  return `${cards} missions, pass enregistré`;
}

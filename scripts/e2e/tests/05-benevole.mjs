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
  await page.type("#vol-lastname", "Santoni");
  await page.type("#vol-phone", "06 12 34 56 78");
  await page.type("#vol-age", "22");
  await page.evaluate(() => {
    // Groupes dans l'ordre : compétences, disponibilités, langues (libellés traduits)
    const g = (i) => [...document.querySelectorAll(".chips-grid")[i].querySelectorAll("button")];
    g(0)[0].click();
    g(1)[0].click();
    g(1)[1].click();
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

  // Remise à zéro de la démo depuis le mode organisateur (avec confirmation) : places et pass effacés
  const spots = () => page.evaluate(async () => {
    const { shifts } = await (await fetch("/api/volunteers/shifts/festa-legnu-demo")).json();
    return shifts.reduce((n, s) => n + s.spotsRemaining, 0);
  });
  const spotsAfterSignup = await spots();
  await clickText(page, "Organiser"); // changer seulement le #fragment ne recharge pas l'onglet : on passe par le bouton
  await page.waitForSelector(".org-shell .hero"); // le centre de contrôle s'ouvre sur le tableau de bord
  await clickText(page, "Carte", ".side-nav button");
  await page.waitForSelector(".org-panel");
  await clickText(page, "Réinitialiser la démo");
  assert.ok(await page.$(".confirm-box"), "confirmation demandée avant d'effacer");
  await page.evaluate(() => document.querySelector(".confirm-box").scrollIntoView());
  await shot(page, "confirmation-remise-a-zero");
  await clickText(page, "Oui, tout remettre");
  await wait(500);
  assert.equal(await spots(), spotsAfterSignup + 1, "la place prise est rendue");
  await clickText(page, "Vue visiteur", ".org-toggle");
  await page.waitForSelector(".top-actions");
  assert.ok(await page.evaluate(() => [...document.querySelectorAll(".top-actions button")].some((b) => b.textContent.includes("Bénévole"))), "le pass de l'appareil est effacé");
  return `${cards} missions, pass enregistré, remise à zéro OK`;
}

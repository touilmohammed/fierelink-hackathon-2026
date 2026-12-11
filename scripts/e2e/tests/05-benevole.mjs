// Module bénévoles : inscription simple (nom, prénom, âge, téléphone, disponibilités),
// confirmation enregistrée sur l'appareil, remise à zéro depuis l'organisateur.
import assert from "node:assert/strict";

export default async function ({ base, newPage, clickText, shot, wait }) {
  const page = await newPage();
  await page.goto(`${base}/#plan`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".stand-pin");
  await clickText(page, "Bénévole");
  // Dialogue d'accueil (âge minimum, informations demandées), puis « Commencer ».
  await page.waitForSelector(".volunteer-welcome[open]");
  assert.match(await page.$eval(".volunteer-welcome", (e) => e.textContent), /18 ans/);
  await clickText(page, "Commencer", ".fl-dialog button");
  await page.waitForSelector("#vol-firstname");
  assert.match(page.url(), /\/join\/festa-legnu-demo$/);

  // Formulaire incomplet : refusé
  await page.click("button[type=submit]");
  await page.waitForSelector(".volunteer-form .error");

  await page.type("#vol-lastname", "Santoni");
  await page.type("#vol-firstname", "Ghjulia");
  await page.type("#vol-age", "22");
  await page.type("#vol-phone", "06 12 34 56 78");
  await page.evaluate(() => {
    const slots = [...document.querySelector(".chips-grid").querySelectorAll("button")];
    slots[0].click();
    slots[1].click();
  });
  await wait(300);
  await shot(page, "formulaire");
  await page.click("button[type=submit]");
  await page.waitForSelector(".pass-card", { timeout: 15000 });
  const card = await page.$eval(".pass-card", (e) => e.textContent);
  assert.match(card, /Ghjulia Santoni/);
  assert.match(card, /06 12 34 56 78/);
  assert.match(card, /Inscription confirmée/);
  await shot(page, "confirmation");

  await page.goto(`${base}/#plan`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".stand-pin");
  assert.ok(await page.evaluate(() => [...document.querySelectorAll(".top-actions button")].some((b) => b.textContent.includes("Mon inscription"))), "bouton « Mon inscription » après inscription");

  // Remise à zéro de la démo depuis le mode organisateur (avec confirmation) : inscriptions effacées
  const roster = () => page.evaluate(async () => {
    const res = await fetch("/api/volunteers/festa-legnu-demo"); // session admin du navigateur
    return (await res.json()).volunteers.length;
  });
  assert.equal(await roster(), 1);
  await clickText(page, "Espace pro"); // changer seulement le #fragment ne recharge pas l'onglet : on passe par le bouton
  await page.waitForSelector(".org-shell .hero"); // le centre de contrôle s'ouvre sur le tableau de bord
  await clickText(page, "Carte", ".side-nav button");
  await page.waitForSelector(".org-panel");
  await clickText(page, "Réinitialiser la démo");
  assert.ok(await page.$(".confirm-box"), "confirmation demandée avant d'effacer");
  await page.evaluate(() => document.querySelector(".confirm-box").scrollIntoView());
  await shot(page, "confirmation-remise-a-zero");
  await clickText(page, "Oui, tout remettre");
  await wait(500);
  assert.equal(await roster(), 0, "l'inscription est effacée côté serveur");
  await clickText(page, "Vue visiteur", ".org-toggle");
  await page.waitForSelector(".top-actions");
  assert.ok(await page.evaluate(() => [...document.querySelectorAll(".top-actions button")].some((b) => b.textContent.includes("Bénévole"))), "l'inscription de l'appareil est effacée");
  return "inscription, confirmation enregistrée, remise à zéro OK";
}

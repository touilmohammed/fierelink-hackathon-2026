// Création d'une foire (bureau puis téléphone 390 × 844) : formulaire, validation, tableau de bord vide, chaque écran
// sans erreur, vue visiteur vide, retour à la Festa. Contexte isolé : la foire choisie ne touche pas les autres scénarios.
import assert from "node:assert/strict";

const SECTIONS = ["", "/foires", "/programme", "/carte", "/postes", "/planning", "/equipe", "/communiquer", "/artisans"];

async function fill(page, sel, value) {
  await page.focus(sel);
  await page.evaluate((s) => { document.querySelector(s).value = ""; }, sel);
  await page.type(sel, value);
}
const setDate = (page, sel, value) => page.evaluate((s, v) => {
  const input = document.querySelector(s);
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(input, v);
  input.dispatchEvent(new Event("input", { bubbles: true }));
}, sel, value);

async function createFair(page, wait, fair) {
  await page.waitForSelector(".new-fair-btn", { visible: true });
  await page.click(".new-fair-btn");
  await page.waitForSelector(".new-fair-dialog[open]");
  assert.equal(await page.evaluate(() => document.activeElement?.id), "new-fair-name", "focus sur le nom");
  // Envoi vide : champs obligatoires signalés, focus sur le premier.
  await page.click("button[form=new-fair-form]");
  await wait(200);
  assert.equal(await page.$$eval(".new-fair-form [aria-invalid=true]", (e) => e.length), 4, "quatre champs obligatoires");
  await fill(page, "#new-fair-name", fair.name);
  await setDate(page, "#new-fair-startDate", fair.start);
  await setDate(page, "#new-fair-endDate", "2027-01-01");
  await fill(page, "#new-fair-place", fair.place);
  await page.click("button[form=new-fair-form]");
  await wait(200);
  assert.match(await page.$eval("#new-fair-endDate-error", (e) => e.textContent), /fin/i, "fin avant le début refusée");
  await setDate(page, "#new-fair-endDate", fair.end);
  await page.click("button[form=new-fair-form]");
  // Création → rechargement sur le tableau de bord de la nouvelle foire.
  await page.waitForFunction((name) => location.hash === "#organiser" && document.querySelector(".hero")?.textContent.includes(name), { timeout: 10000 }, fair.name);
}

export default async function ({ base, newPage, shot, wait }) {
  // ---------- Bureau ----------
  const page = await newPage({ mobile: false, isolated: true });
  await page.setViewport({ width: 1280, height: 860 });
  await page.goto(`${base}/#organiser/foires`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".fair-choices li");
  await shot(page, "mes-foires-avant");
  await createFair(page, wait, { name: "Fiera di a Castagna (essai)", start: "2027-10-30", end: "2027-10-31", place: "Bocognano" });
  await shot(page, "tableau-vide-bureau");
  const dash = await page.$$eval(".stat-value", (e) => e.map((x) => x.textContent.trim()));
  assert.equal(dash[0], "0", "0 stand");
  assert.ok(await page.$(".hero .stamp, .hero [class*=count]"), "compte à rebours affiché");

  for (const hash of SECTIONS) {
    await page.evaluate((h) => { location.hash = `#organiser${h}`; }, hash);
    await wait(700);
    assert.ok(await page.$(".org-main main, .org-main .section-scroll"), `écran ${hash || "/"} affiché`);
    if (["/programme", "/postes", "/planning", "/equipe"].includes(hash)) await shot(page, `vide${hash.replace("/", "-")}`);
  }
  // États vides avec action.
  await page.evaluate(() => { location.hash = "#organiser/communiquer"; });
  await page.waitForSelector(".communicate .empty-state");
  assert.equal(await page.$(".communicate button.big-btn"), null, "pas de génération sans temps forts");
  await shot(page, "communiquer-vide");
  await page.evaluate(() => [...document.querySelectorAll(".communicate .empty-state button")][0].click());
  await page.waitForFunction(() => location.hash === "#organiser/programme");
  await page.waitForSelector(".program-workspace .empty-state, main .empty-state");
  assert.match(await page.$eval("main .empty-state", (e) => e.textContent), /premier rendez-vous/, "programme vide : lien d'ajout");
  await page.evaluate(() => { location.hash = "#organiser/carte"; });
  await wait(600);
  await shot(page, "carte-vide");

  // La nouvelle foire apparaît dans « Mes foires », marquée ouverte ; la Festa reste accessible.
  await page.evaluate(() => { location.hash = "#organiser/foires"; });
  await page.waitForSelector(".fair-choices li .stamp");
  const choices = await page.$$eval(".fair-choices li", (li) => li.map((x) => x.textContent));
  assert.ok(choices.some((c) => c.includes("Fiera di a Castagna (essai)") && c.includes("Ouverte")), "nouvelle foire ouverte");
  assert.ok(choices.some((c) => c.includes("démonstration")), "Festa listée");

  // Vue visiteur de la foire vide : plan et programme sans erreur, état vide lisible.
  await page.goto(`${base}/#plan`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".visitor-map");
  await page.waitForSelector(".visitor-empty");
  await wait(500);
  await shot(page, "plan-visiteur-vide");
  await page.goto(`${base}/#programme`, { waitUntil: "domcontentloaded" });
  await wait(800);
  assert.ok((await page.$eval("main", (m) => m.textContent)).length > 0, "programme visiteur affiché");
  await shot(page, "programme-visiteur-vide");

  // Retour à la Festa par « Ouvrir ».
  await page.goto(`${base}/#organiser/foires`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".fair-choices li button");
  await page.evaluate(() => [...document.querySelectorAll(".fair-choices li")].find((li) => li.textContent.includes("démonstration")).querySelector("button").click());
  await page.waitForFunction(() => document.querySelector(".hero")?.textContent.includes("Festa"), { timeout: 10000 });
  await page.browserContext().close();

  // ---------- Téléphone 390 × 844 ----------
  const phone = await newPage({ isolated: true });
  await phone.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
  await phone.goto(`${base}/#organiser`, { waitUntil: "domcontentloaded" });
  await phone.waitForSelector(".org-menu-logo", { visible: true });
  await phone.click(".org-menu-logo");
  await phone.waitForSelector(".org-menu[open]");
  await phone.evaluate(() => [...document.querySelectorAll(".org-menu-nav button")].find((b) => b.textContent.includes("Mes foires")).click());
  await phone.waitForSelector(".new-fair-btn", { visible: true });
  const btn = await phone.$eval(".new-fair-btn", (b) => b.getBoundingClientRect().height);
  assert.ok(btn >= 44, `bouton « Nouvelle foire » de 44 px (${btn})`);
  await phone.click(".new-fair-btn");
  await phone.waitForSelector(".new-fair-dialog[open]");
  const fields = await phone.$$eval(".new-fair-form input, .new-fair-form textarea", (e) => e.map((x) => parseFloat(getComputedStyle(x).fontSize)));
  assert.ok(fields.every((f) => f >= 16), `champs à 16 px (${fields})`);
  assert.ok(await phone.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "formulaire sans défilement horizontal");
  await shot(phone, "formulaire-telephone");
  await phone.keyboard.press("Escape");
  await phone.waitForFunction(() => !document.querySelector(".new-fair-dialog"));
  await createFair(phone, wait, { name: "Fête du miel (essai)", start: "2027-09-04", end: "2027-09-04", place: "Murzo" });
  await shot(phone, "tableau-vide-telephone");
  for (const hash of SECTIONS) {
    await phone.evaluate((h) => { location.hash = `#organiser${h}`; }, hash);
    await wait(600);
    assert.ok(await phone.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${hash || "/"} : pas de défilement horizontal`);
  }
  await phone.browserContext().close();
  return "formulaire (obligatoires, fin avant début), création → tableau de bord vide, 9 écrans sans erreur (bureau, 390 px), états vides, vue visiteur, retour à la Festa";
}

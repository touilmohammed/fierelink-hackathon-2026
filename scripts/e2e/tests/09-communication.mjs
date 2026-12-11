// Module 3 : communication. Messages prêts à partager (FR/CO/EN, modifiables), copie et partage,
// agenda .ics (organisateur et visiteur), affiche A4 avec programme et QR code.
import assert from "node:assert/strict";

/** Remplace partage, presse-papiers, impression et téléchargements par des captures. */
const stubs = () => {
  Object.defineProperty(Navigator.prototype, "share", { value: undefined, configurable: true });
  Object.defineProperty(navigator, "clipboard", { value: { writeText: async (t) => { window.__copied = t; } }, configurable: true });
  window.print = () => { window.__printed = document.body.className; };
  window.__files = [];
  HTMLAnchorElement.prototype.click = function () {
    const name = this.download;
    fetch(this.href).then((r) => r.text()).then((text) => window.__files.push({ name, text }));
  };
};

export default async function ({ base, newPage, clickText, shot, wait }) {
  const page = await newPage();
  await page.evaluateOnNewDocument(stubs);
  await page.goto(`${base}/#organiser/carte`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".org-panel");
  await page.waitForFunction(() => [...document.querySelectorAll(".org-panel button")].some((b) => /Bénévoles \(\d+\/\d+\)/.test(b.textContent)));

  const text = () => page.$eval("textarea.message", (e) => e.value);
  await clickText(page, "Communiquer", ".org-panel button");
  await page.waitForSelector("textarea.message");
  let msg = await text();
  assert.match(msg, /^Festa di u Legnu/);
  assert.match(msg, /10 et 11 juillet 2027/);
  assert.match(msg, /Au programme :\n• sam\. 10h00 — Sciage à la gruminette · Forêt de Padula \(Noceta\)/);
  assert.ok(msg.endsWith(`${base}/#programme`), "lien vers le programme");

  await clickText(page, "Corsu", ".choice button");
  assert.match(await text(), /À u prugramma :/);
  await clickText(page, "Appel aux bénévoles", ".choice button");
  msg = await text();
  assert.match(msg, /cerca vuluntarii/);
  assert.match(msg, /\d+ piazze da empie/);
  assert.ok(msg.endsWith(`${base}/join/festa-legnu-demo`));
  await clickText(page, "English", ".choice button");
  await clickText(page, "Appel aux exposants", ".choice button");
  assert.match(await text(), /welcomes exhibitors \(10–11 July 2027\)[\s\S]*\[contact to add\]/);
  await clickText(page, "Français", ".choice button");
  await shot(page, "message-exposants");

  // Le texte se retouche avant envoi, puis se copie ou se partage tel quel
  await page.click("textarea.message");
  await page.keyboard.down("Control"); await page.keyboard.press("End"); await page.keyboard.up("Control");
  await page.type("textarea.message", "\nMerci !");
  await clickText(page, "Copier");
  await page.waitForFunction(() => window.__copied);
  assert.ok((await page.evaluate(() => window.__copied)).endsWith("\nMerci !"), "texte modifié copié");
  await page.evaluate(() => { window.__copied = null; });
  await clickText(page, "Partager", "#messages button");
  await page.waitForFunction(() => window.__copied);
  assert.match(await page.evaluate(() => window.__copied), /accueille des exposants[\s\S]*Merci !$/, "sans feuille de partage : copie");

  // Agenda .ics de tout le programme
  await clickText(page, "Agenda (.ics)");
  await page.waitForFunction(() => window.__files.length === 1);
  const [ics] = await page.evaluate(() => window.__files);
  assert.equal(ics.name, "programme-festa-di-u-legnu-e-di-a-furesta.ics");
  assert.equal(ics.text.match(/BEGIN:VEVENT/g).length, 16);
  assert.match(ics.text, /DTSTART;TZID=Europe\/Paris:20270710T100000/);

  // Affiche A4 : programme des 2 jours + QR, plan réduit, en-tête de l'appli masqué
  await clickText(page, "Affiche A4");
  assert.equal(await page.evaluate(() => window.__printed), "printing-poster");
  await page.setViewport({ width: 800, height: 1130, isMobile: true, hasTouch: true }); // isMobile inchangé : pas de rechargement
  await page.emulateMediaType("print");
  await wait(500);
  assert.equal(await page.$$eval(".print-poster li", (l) => l.length), 16);
  assert.equal(await page.$$eval(".print-poster .poster-days section", (s) => s.length), 2);
  assert.equal(await page.$eval(".org-top", (e) => getComputedStyle(e).display), "none", "en-tête de l'appli masqué");
  assert.equal(await page.$eval(".team", (e) => getComputedStyle(e).display), "none", "écran Équipe masqué");
  assert.ok(await page.$(".print-poster .qr svg"), "QR code");
  await shot(page, "affiche");
  await page.evaluate(() => window.dispatchEvent(new Event("afterprint")));
  assert.equal(await page.$eval(".print-poster", (e) => getComputedStyle(e).display), "none", "le plan redevient l'impression par défaut");
  await page.emulateMediaType("screen");

  // Visiteur : tout le programme ou un seul rendez-vous dans son agenda
  const visitor = await newPage();
  await visitor.evaluateOnNewDocument(stubs);
  await visitor.goto(`${base}/#programme`, { waitUntil: "domcontentloaded" });
  await visitor.waitForSelector(".program-item");
  await clickText(visitor, "Tout le programme dans mon agenda");
  await clickText(visitor, "Agenda", ".program-day .program-item button");
  // Confirmation : titre, date, lieu, puis « Ajouter à mon agenda » crée le même fichier qu'avant.
  await visitor.waitForSelector(".fl-dialog[open]");
  assert.match(await visitor.$eval(".fl-dialog", (e) => e.textContent), /Ouverture de la foire.*Date.*Lieu.*Vezzani/s);
  await clickText(visitor, "Ajouter à mon agenda", ".fl-dialog button");
  await visitor.waitForFunction(() => window.__files.length === 2);
  const files = await visitor.evaluate(() => window.__files);
  const all = files.find((f) => f.name.startsWith("programme-"));
  const one = files.find((f) => !f.name.startsWith("programme-"));
  assert.equal(all.text.match(/BEGIN:VEVENT/g).length, 16);
  assert.equal(one.text.match(/BEGIN:VEVENT/g).length, 1);
  assert.equal(one.name, "ouverture-de-la-foire.ics");
  return "messages FR/CO/EN modifiables, copie, partage, .ics, affiche A4";
}

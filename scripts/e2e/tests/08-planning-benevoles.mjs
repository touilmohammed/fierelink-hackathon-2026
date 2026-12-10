import assert from "node:assert/strict";

const FAIR = "festa-legnu-demo";

export default async function ({ base, newPage, clickText, shot, wait }) {
  const headers = { "x-organizer-pin": "2027" };
  const request = await fetch(`${base}/api/volunteers/register`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      fairId: FAIR, firstName: "Lucia", lastName: "Albertini", age: 24,
      phone: "06 12 34 56 78", availabilities: ["samedi_matin"],
    }),
  });
  assert.equal(request.status, 201);

  const page = await newPage();
  // Pas de vraie feuille de partage ni de dialogue d'impression en test : on les remplace.
  await page.evaluateOnNewDocument(() => {
    Object.defineProperty(Navigator.prototype, "share", { value: undefined, configurable: true });
    Object.defineProperty(navigator, "clipboard", { value: { writeText: async (t) => { window.__copied = t; } }, configurable: true });
    window.print = () => { window.__printed = document.body.className; };
  });
  await page.goto(`${base}/#organiser/carte`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".org-panel");

  // Vezzani : 17 places (4 postes), 5 déjà pourvues hors appli
  await page.waitForFunction(() => [...document.querySelectorAll(".org-panel button")].some((b) => b.textContent.includes("Bénévoles (5/17)")));

  // Liste de vérification : places à pourvoir + bouton Partager
  await clickText(page, "Sécurité, accès et météo");
  const check = await page.$$eval(".checks li", (li) => li.map((l) => l.textContent).find((t) => t.includes("bénévoles à pourvoir")));
  assert.match(check, /12 places de bénévoles à pourvoir sur ce site \(le plus urgent : .+\)/);
  await clickText(page, "Partager", ".checks button");
  await page.waitForFunction(() => window.__copied);
  assert.match(await page.evaluate(() => window.__copied), new RegExp(`${base}/join/${FAIR}$`));

  // Planning du site
  await clickText(page, "Bénévoles (5/17)");
  await page.waitForSelector(".planning-row");
  const row = (await page.$$(".planning-row"))[0];
  assert.match(await row.$eval(".planning-count", (el) => el.textContent), /^\d+\/\d+$/);
  assert.doesNotMatch(await page.$eval(".team", (el) => el.textContent), /Lucia|06 12 34 56 78/);
  await page.click(".planning-row .link");
  await page.waitForSelector(".shift-detail");
  assert.equal(await page.$$eval(".planning-row", (r) => r.length), 4, "4 postes à Vezzani");
  await shot(page, "planning");

  // Export Excel (toute la foire)
  await page.evaluate(() => {
    HTMLAnchorElement.prototype.click = function () {
      window.__dl = this.download;
      fetch(this.href).then((r) => r.text()).then((t) => { window.__csv = t; });
    };
  });
  await clickText(page, "Planning (Excel)");
  await page.waitForFunction(() => window.__csv);
  const { name, csv } = await page.evaluate(() => ({ name: window.__dl, csv: window.__csv }));
  assert.equal(name, "planning-benevoles.csv");
  const lines = csv.trim().split("\r\n");
  assert.equal(lines.length, 8, "en-tête + 7 postes");
  assert.ok(lines.some((l) => l.startsWith("Samedi matin;Guichet entrée & remise des badges;")), "le poste figure dans l’export");
  assert.doesNotMatch(csv, /Lucia|06 12 34 56 78/, "les inscriptions restent dans le registre");


  // Impression du planning : feuille dédiée, carte masquée
  await clickText(page, "Imprimer le planning");
  assert.equal(await page.evaluate(() => window.__printed), "printing-planning");
  // Garder isMobile : le changer recharge la page (et perdrait l'état d'impression).
  await page.setViewport({ width: 800, height: 1100, isMobile: true, hasTouch: true });
  await page.emulateMediaType("print");
  await wait(500);
  assert.equal(await page.$$eval(".print-planning tbody tr", (r) => r.length), 7);
  assert.equal(await page.$eval(".team", (e) => getComputedStyle(e).display), "none", "écran Équipe masqué");
  await shot(page, "impression-planning");
  await page.evaluate(() => window.dispatchEvent(new Event("afterprint")));
  assert.equal(await page.$eval(".print-planning", (e) => getComputedStyle(e).display), "none", "le plan redevient l'impression par défaut");
  await page.emulateMediaType("screen");
  await page.setViewport({ width: 412, height: 860, isMobile: true, hasTouch: true });

  await clickText(page, "Équipe", ".side-nav button");
  await page.waitForSelector(".volunteer-roster a[href^='tel:']");
  assert.match(await page.$eval(".volunteer-roster", (el) => el.textContent), /Lucia Albertini.*Samedi matin/);
  assert.equal(await page.$eval(".volunteer-roster a[href^='tel:']", (el) => el.getAttribute("href")), "tel:0612345678");
  assert.equal(await page.$eval(".volunteer-roster a[href^='https://wa.me']", (el) => el.href), "https://wa.me/33612345678");

  const visitor = await newPage({ organizerPin: false });
  await visitor.goto(`${base}/#plan`, { waitUntil: "domcontentloaded" });
  await visitor.waitForSelector(".stand-pin");
  assert.doesNotMatch(await visitor.$eval("main", (el) => el.textContent), /Lucia|06 12 34 56 78/);
  assert.equal((await fetch(`${base}/api/volunteers/${FAIR}`)).status, 401);

  const reset = await fetch(`${base}/api/volunteers/demo/reset`, { method: "POST", headers });
  assert.equal(reset.status, 204);
  const roster = await fetch(`${base}/api/volunteers/${FAIR}`, { headers }).then((response) => response.json());
  assert.equal(roster.volunteers.length, 0);
  return "planning, checklist, export, impression, registre protégé et remise à zéro";
}

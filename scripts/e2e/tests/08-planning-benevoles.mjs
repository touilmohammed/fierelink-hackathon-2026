// Module 2 côté organisateur : une inscription depuis un téléphone apparaît dans le planning
// (prénom seulement), places à pourvoir dans la liste de vérification, partage du lien,
// export Excel, impression du planning, remise à zéro.
import assert from "node:assert/strict";

const FAIR = "festa-legnu-demo";

export default async function ({ base, newPage, clickText, shot, wait }) {
  // Un bénévole s'inscrit (comme depuis son téléphone) et accepte la mission proposée
  const post = (path, body) => fetch(`${base}/api/volunteers${path}`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  }).then((r) => { assert.ok(r.ok, `${path} → ${r.status}`); return r.json(); });
  const reg = await post("/register-and-match", {
    fairId: FAIR, firstName: "Lucia", lastName: "Santoni", phone: "06 12 34 56 78", age: 24, skills: ["accueil_badges"], availabilities: ["samedi_matin"], languages: ["fr", "co"],
  });
  const match = reg.matches[0];
  assert.equal(match.shift.title, "Guichet entrée & remise des badges");
  await post("/accept", {
    fairId: FAIR, volunteerId: reg.volunteer.id, accessToken: reg.volunteer.accessToken,
    shiftId: match.shift.id, matchScore: match.score, matchReason: match.matchReason,
  });

  const page = await newPage();
  // Pas de vraie feuille de partage ni de dialogue d'impression en test : on les remplace.
  await page.evaluateOnNewDocument(() => {
    Object.defineProperty(Navigator.prototype, "share", { value: undefined, configurable: true });
    Object.defineProperty(navigator, "clipboard", { value: { writeText: async (t) => { window.__copied = t; } }, configurable: true });
    window.print = () => { window.__printed = document.body.className; };
  });
  await page.goto(`${base}/#organiser/carte`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".org-panel");

  // Vezzani : 17 places (4 postes), 5 déjà pourvues hors appli + Lucia
  await page.waitForFunction(() => [...document.querySelectorAll(".org-panel button")].some((b) => b.textContent.includes("Bénévoles (6/17)")));

  // Liste de vérification : places à pourvoir + bouton Partager
  await clickText(page, "Sécurité, accès et météo");
  const check = await page.$$eval(".checks li", (li) => li.map((l) => l.textContent).find((t) => t.includes("bénévoles à pourvoir")));
  assert.match(check, /^⚠️ 11 places de bénévoles à pourvoir sur ce site \(le plus urgent : .+\)/);
  await clickText(page, "Partager", ".checks button");
  await page.waitForFunction(() => window.__copied);
  assert.match(await page.evaluate(() => window.__copied), new RegExp(`${base}/join/${FAIR}$`));

  // Planning du site
  await clickText(page, "Bénévoles (6/17)");
  await page.waitForSelector(".planning-row");
  const row = `.planning-row[data-shift="${match.shift.id}"]`;
  assert.deepEqual(await page.$$eval(`${row} .name-chip`, (c) => c.map((e) => e.textContent)), ["Lucia"]);
  assert.equal(await page.$eval(`${row} .planning-count`, (e) => e.textContent), "2/4");
  assert.match(await page.$eval(`${row} .names`, (e) => e.textContent), /\+1 inscrit\(s\) hors appli/);
  assert.equal(await page.$$eval(".planning-row", (r) => r.length), 4, "4 postes à Vezzani");
  await shot(page, "planning");

  // Liste des inscrits (ajout de Dorian) : nom, téléphone, mission, Appeler / WhatsApp
  await page.waitForFunction(() => document.querySelector(".volunteer-roster article"));
  const card = await page.$eval(".volunteer-roster article", (a) => ({
    text: a.textContent,
    links: [...a.querySelectorAll("a")].map((l) => l.getAttribute("href")),
  }));
  assert.match(card.text, /Lucia Santoni/);
  assert.match(card.text, /06 12 34 56 78/);
  assert.match(card.text, new RegExp(match.shift.title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  assert.deepEqual(card.links, ["tel:0612345678", "https://wa.me/33612345678"]);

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
  assert.ok(lines.some((l) => l.startsWith("Samedi matin;Guichet entrée & remise des badges;") && l.includes(";Lucia;")), "Lucia dans l'export");
  assert.ok(!csv.includes("24"), "pas d'âge exporté");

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

  // Remise à zéro : Lucia disparaît du planning
  await clickText(page, "Carte", ".side-nav button");
  await clickText(page, "Réinitialiser la démo");
  await clickText(page, "Oui, tout remettre");
  await page.waitForFunction(() => [...document.querySelectorAll(".org-panel button")].some((b) => b.textContent.includes("Bénévoles (5/17)")));
  return "inscription → planning, checklist + partage, Excel, impression, remise à zéro";
}

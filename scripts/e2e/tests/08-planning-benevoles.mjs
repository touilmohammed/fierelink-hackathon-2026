// Module 2 côté organisateur : une inscription depuis un téléphone apparaît dans la liste des
// inscrits (Appeler / WhatsApp), planning des postes et places à pourvoir, partage du lien,
// export Excel, impression du planning, remise à zéro.
import assert from "node:assert/strict";

const FAIR = "festa-legnu-demo";

export default async function ({ base, newPage, clickText, shot, wait }) {
  // Un bénévole s'inscrit (comme depuis son téléphone)
  const post = (path, body) => fetch(`${base}/api/volunteers${path}`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  }).then((r) => { assert.ok(r.ok, `${path} → ${r.status}`); return r.json(); });
  await post("/register", {
    fairId: FAIR, lastName: "Santoni", firstName: "Lucia", age: 24, phone: "06 12 34 56 78", availabilities: ["samedi_matin", "dimanche_aprem"],
  });

  const page = await newPage({ mobile: false });
  await page.setViewport({ width: 1024, height: 768 });
  // Pas de vraie feuille de partage ni de dialogue d'impression en test : on les remplace.
  await page.evaluateOnNewDocument(() => {
    Object.defineProperty(Navigator.prototype, "share", { value: undefined, configurable: true });
    Object.defineProperty(navigator, "clipboard", { value: { writeText: async (t) => { window.__copied = t; } }, configurable: true });
    window.print = () => { window.__printed = document.body.className; };
  });
  await page.goto(`${base}/#organiser/carte`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".org-panel");

  // Vezzani : 17 places (4 postes), 5 déjà pourvues hors appli (les inscrits sont recontactés, pas affectés automatiquement)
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
  assert.equal(await page.$$eval(".planning-row", (r) => r.length), 4, "4 postes à Vezzani");
  assert.ok(await page.$$eval(".planning-row", (rows) => rows.every((row) => {
    const meter = row.querySelector(".staff-meter");
    const [filled, total] = row.querySelector(".planning-count").textContent.split("/").map(Number);
    return meter && meter.value === filled && meter.max === total;
  })), "une barre de progression par poste");
  const siteButtons = ".site-selector-option";
  const activeSite = ".site-selector input:checked";
  const shift = ".planning-row th button";
  const activeText = () => page.$eval(activeSite, (input) => input.labels[0].textContent);
  assert.match(await activeText(), /Vezzani/);

  for (const [width, height] of [[1024, 768], [1366, 768], [1920, 1080]]) {
    await page.setViewport({ width, height });
    const buttons = await page.$$eval(`${siteButtons} span`, (labels) => labels.map((label) => {
      const css = getComputedStyle(label);
      const rect = label.getBoundingClientRect();
      return { fill: css.backgroundColor, font: css.fontSize, width: rect.width, height: rect.height, x: rect.x, y: rect.y };
    }));
    assert.equal(buttons.length, 2);
    assert.deepEqual(buttons.map(({ fill }) => fill), ["rgb(35, 28, 20)", "rgb(247, 241, 227)"]);
    assert.ok(buttons.every(({ height: size, font }) => size >= 46 && size <= 50 && font === "16px"));
    assert.equal(buttons[1].y, buttons[0].y);
    assert.equal(buttons[1].x - buttons[0].x - buttons[0].width, 8);
    assert.ok(await page.evaluate(() => {
      const main = document.querySelector(".planning-workspace");
      const title = document.createRange();
      title.selectNodeContents(document.querySelector(".org-top h1"));
      const actions = document.querySelector(".org-top-actions").getBoundingClientRect();
      return document.documentElement.scrollWidth <= innerWidth
        && main.scrollWidth <= main.clientWidth
        && title.getBoundingClientRect().right <= actions.left;
    }));
    await shot(page, `planning-${width}`);
  }

  await page.focus(activeSite);
  await page.keyboard.press("ArrowRight");
  await page.waitForFunction(() => document.querySelectorAll(".planning-row").length === 3, { timeout: 5000 })
    .catch(() => { throw new Error("Les postes de Padula doivent apparaître après la sélection au clavier."); });
  assert.match(await activeText(), /Forêt de Padula/);
  assert.match(await page.$eval(".planning-summary", (element) => element.textContent), /4\/16/);
  assert.match(await page.$eval(".data-table", (element) => element.textContent), /Accueil forêt/);
  assert.equal(await page.$eval(activeSite, (input) => input === document.activeElement), true);
  assert.ok(await page.$eval(activeSite, (input) => getComputedStyle(input.nextElementSibling).outlineStyle === "solid"));
  assert.equal(new URL(page.url()).searchParams.get("site"), await page.$eval(activeSite, (input) => input.value));
  await page.click(shift);
  await page.waitForSelector(".shift-detail", { timeout: 5000 })
    .catch(() => { throw new Error("La fiche du poste doit s’ouvrir."); });
  await page.click(siteButtons);
  await page.waitForFunction(() => document.querySelectorAll(".planning-row").length === 4, { timeout: 5000 })
    .catch(() => { throw new Error("Les postes de Vezzani doivent apparaître après le clic."); });
  assert.match(await activeText(), /Vezzani/);
  assert.equal(await page.$(".shift-detail"), null);

  await page.select(".planning-slot-filter select", "samedi_matin");
  assert.equal(await page.$$eval(".planning-row", (rows) => rows.length), 2);
  await page.click(".planning-workspace .check-input");
  assert.equal(await page.$eval(".check-input input", (input) => input.checked), true);
  assert.ok(await page.$$eval(".planning-row", (rows) => rows.every((row) => row.classList.contains("missing"))));
  await page.select(".planning-slot-filter select", "");
  await page.click(".planning-workspace .check-input");

  const refreshed = page.waitForResponse((response) => new URL(response.url()).pathname === `/api/volunteers/planning/${FAIR}`, { timeout: 10000 });
  await clickText(page, "Actualiser", ".planning-actions button");
  const refreshResponse = await refreshed;
  assert.ok(refreshResponse.ok() || refreshResponse.status() === 304, `actualisation HTTP ${refreshResponse.status()}`);
  await page.waitForSelector(".planning-row");
  await clickText(page, "Équipe", ".side-nav button");

  // Liste des inscrits : nom, téléphone, disponibilités, Appeler / WhatsApp
  await page.waitForFunction(() => document.querySelector(".volunteer-roster tbody tr"));
  const card = await page.$eval(".volunteer-roster tbody tr", (row) => ({
    text: row.textContent,
    links: [...row.querySelectorAll("a")].map((l) => l.getAttribute("href")),
  }));
  assert.match(card.text, /Lucia Santoni/);
  assert.match(card.text, /06 12 34 56 78/);
  assert.match(card.text, /Samedi matin/);
  assert.deepEqual(card.links, ["tel:0612345678", "https://wa.me/33612345678"]);
  assert.match(await page.$eval(".volunteer-roster h2", (e) => e.textContent), /\(1\)/);
  await page.evaluate(() => document.querySelector(".volunteer-roster").scrollIntoView());
  await shot(page, "inscrits");

  // Export Excel (toute la foire), depuis le planning.
  await clickText(page, "Planning des bénévoles", ".side-nav button");
  await page.waitForSelector(".planning-row");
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
  assert.ok(lines.some((l) => l.startsWith("Samedi matin;Guichet entrée & remise des badges;")), "poste dans l'export");
  assert.ok(!csv.includes("06 12 34 56 78"), "pas de téléphone dans le planning exporté");

  // Impression du planning : feuille dédiée, carte masquée
  await clickText(page, "Imprimer le planning");
  assert.equal(await page.evaluate(() => window.__printed), "printing-planning");
  await page.setViewport({ width: 800, height: 1100 });
  await page.emulateMediaType("print");
  await wait(500);
  assert.equal(await page.$$eval(".print-planning tbody tr", (r) => r.length), 7);
  assert.equal(await page.$eval(".team", (e) => getComputedStyle(e).display), "none", "écran Planning masqué");
  await shot(page, "impression-planning");
  await page.evaluate(() => window.dispatchEvent(new Event("afterprint")));
  assert.equal(await page.$eval(".print-planning", (e) => getComputedStyle(e).display), "none", "le plan redevient l'impression par défaut");
  await page.emulateMediaType("screen");
  await page.setViewport({ width: 1024, height: 768 });

  // Remise à zéro : Lucia disparaît de la liste des inscrits
  await clickText(page, "Carte", ".side-nav button");
  await clickText(page, "Réinitialiser la démo");
  await clickText(page, "Oui, tout remettre");
  await page.waitForFunction(() => [...document.querySelectorAll(".org-panel button")].some((b) => b.textContent.includes("Bénévoles (5/17)")));
  await clickText(page, "Équipe", ".side-nav button");
  await page.waitForFunction(() => /\(0\)/.test(document.querySelector(".volunteer-roster h2")?.textContent ?? ""));
  return "inscription → registre, progression des postes, filtres par site et créneau, actualisation, Excel, impression et remise à zéro";
}

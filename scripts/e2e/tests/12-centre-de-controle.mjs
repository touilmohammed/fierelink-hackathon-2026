// Navigation et mise en page du bureau, liens directs, historique et seconde foire.
import assert from "node:assert/strict";

const desktopSizes = [[1024, 768], [1280, 720], [1366, 768], [1440, 900], [1920, 1080], [2160, 1200]];

export default async function ({ base, newPage, clickText, shot }) {
  const page = await newPage({ mobile: false });
  await page.setViewport({ width: 1440, height: 900 });
  await page.goto(`${base}/?now=2027-07-03T09:00#organiser`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".hero-title");
  assert.match(await page.$eval(".hero-title", (el) => el.textContent), /Festa di u Legnu/);
  assert.equal(await page.$eval(".countdown", (el) => el.textContent), "J-7");
  assert.equal(await page.$$eval(".stats .stat", (items) => items.length), 4);
  await page.waitForFunction(() => /\d+\/\d+/.test(document.querySelector(".stats").textContent));
  assert.equal(await page.$(".dash-grid .territory"), null, "encart territoire supprimé");
  assert.match(await page.$eval(".side-nav button[aria-current=page]", (el) => el.textContent), /Tableau de bord/);
  assert.equal(await page.$eval(".hero-actions .big-btn", (el) => getComputedStyle(el).backgroundColor), "rgb(47, 93, 70)");
  await shot(page, "tableau-de-bord");

  const visitor = await newPage({ login: false });
  await visitor.goto(base + "/#plan", { waitUntil: "domcontentloaded" });
  await visitor.waitForSelector(".theme-toggle");
  await page.bringToFront();
  await page.click(".theme-toggle");
  await page.waitForSelector('html[data-theme="dark"]');
  assert.equal(await page.$eval(".org-top", (el) => getComputedStyle(el).backgroundColor), "rgb(25, 30, 27)");
  await shot(page, "tableau-de-bord-sombre");
  await visitor.bringToFront();
  await visitor.waitForSelector('html[data-theme="dark"]');
  await visitor.click(".theme-toggle");
  await visitor.waitForSelector('html[data-theme="light"]');
  await visitor.close();
  await page.bringToFront();
  await page.waitForSelector('html[data-theme="light"]');

  for (const [width, height] of desktopSizes) {
    await page.setViewport({ width, height });
    for (const [hash, selector] of [
      ["#organiser", ".dash-grid"],
      ["#organiser/foires", ".fairs .data-table"],
      ["#organiser/programme", "main .data-table"],
      ["#organiser/carte", ".org-map .map"],
      ["#organiser/postes", ".planning-workspace .data-table"],
      ["#organiser/planning", ".planning-workspace .data-table"],
      ["#organiser/equipe", ".volunteer-roster"],
      ["#plan", ".visitor-map-canvas .map"],
      ["#programme", ".visitor .program-day"],
      ["#autour", ".visitor-map-canvas .map"],
      ["#meteo", ".visitor .visitor-weather"],
    ]) {
      await page.evaluate((fragment) => { location.hash = fragment; }, hash);
      await page.waitForSelector(selector, { visible: true });
      const { scroll, client, background, scheme } = await page.evaluate(() => ({
        scroll: document.documentElement.scrollWidth,
        client: document.documentElement.clientWidth,
        background: getComputedStyle(document.body).backgroundColor,
        scheme: getComputedStyle(document.documentElement).colorScheme,
      }));
      assert.equal(background, "rgb(244, 241, 234)", hash);
      assert.equal(scheme, "light", hash);
      assert.ok(scroll <= client, `débordement horizontal (${width} × ${height}, ${hash})`);
      if (hash === "#organiser/carte") {
        const map = await page.$eval(selector, (el) => ({ width: el.clientWidth, height: el.clientHeight }));
        assert.ok(map.width > 360 && map.height > 420, `carte trop petite (${width} × ${height})`);
      }
      if (hash === "#autour") assert.ok(await page.$('.visitor-poi-toggle[aria-pressed="true"]'));
      if (hash === "#programme" && width === 1024) {
        assert.equal(await page.$(".visitor-map"), null, "le programme occupe sa propre vue");
        assert.ok(await page.$eval(".visitor .program", (el) => el.clientWidth > innerWidth * 0.8));
      }
      if (width === 1024) await shot(page, `1024-${hash.slice(1).replace("/", "-")}`);
    }
  }

  await page.setViewport({ width: 1440, height: 900 });
  await page.evaluate(() => { location.hash = "#organiser/foires"; });
  await page.waitForSelector(".fairs .data-table");
  assert.equal(await page.$$eval(".fairs tbody tr", (items) => items.length), 2);
  assert.ok(await page.$(".fairs tbody .current"));
  assert.equal(await page.$$eval(".fairs .agenda li", (items) => items.length), 16);
  assert.ok(await page.$(".supports .qr svg"));
  await shot(page, "foires");
  await clickText(page, "Gérer le programme");
  await page.waitForSelector("main .data-table");
  assert.equal(new URL(page.url()).hash, "#organiser/programme");
  await page.waitForFunction(() => document.querySelectorAll("main .data-table tbody tr").length === 16);

  const search = await page.waitForSelector("main input[type=search]");
  await search.type("Sciage");
  await page.waitForFunction(() => document.querySelectorAll("main .data-table tbody tr").length === 1);
  await clickText(page, "Modifier", ".data-table button");
  await page.waitForSelector(".program-editor textarea");
  assert.equal(await page.$eval(".org-map", (el) => getComputedStyle(el).flexDirection), "row");
  assert.ok(await page.$eval(".program-editor .map", (el) => el.clientHeight >= 440));
  assert.ok(await page.$eval(".program-form button[type=submit]", (el) =>
    el.getBoundingClientRect().bottom <= el.closest(".org-panel").getBoundingClientRect().bottom));
  await page.type(".program-editor textarea", "Description vérifiée au clavier");
  await shot(page, "edition-programme");
  await clickText(page, "Enregistrer", ".program-editor button");
  await page.waitForFunction(() => document.querySelector(".data-table").textContent.includes("Description vérifiée au clavier"));
  await page.goBack();
  await page.waitForSelector(".fairs .data-table");
  await page.goForward();
  await page.waitForFunction(() => location.hash === "#organiser/programme");

  await clickText(page, "Planning des bénévoles", ".side-nav button");
  await page.waitForSelector(".team .planning-row");
  await clickText(page, "EN", ".langs button");
  assert.equal(new URL(page.url()).hash, "#organiser/planning");
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForSelector(".team .planning-row");
  assert.match(await page.$eval(".org-top h1", (el) => el.textContent), /Volunteer schedule/);
  await clickText(page, "FR", ".langs button");
  await page.click(".bell");
  await page.waitForSelector(".alert-dialog[open]");
  assert.equal(new URL(page.url()).hash, "#organiser/planning", "la cloche ne doit pas changer de section");
  assert.ok(await page.$(".alert-level"), "la modale affiche la gravité des alertes");
  const alertTarget = await page.$eval(".alert-open", (button) => button.dataset.section);
  await page.click(".alert-open");
  await page.waitForFunction((hash) => location.hash === hash, {}, alertTarget);

  await clickText(page, "Foires", ".side-nav button");
  await clickText(page, "Gérer cette foire", ".fairs button");
  await page.waitForFunction(() => location.search.includes("demo=sagra") && location.hash === "#organiser/foires");
  await page.waitForSelector(".fairs tbody .current");
  assert.match(await page.$eval(".fairs tbody .current", (el) => el.textContent), /Sagra/);
  assert.match(await page.$eval(".org-top", (el) => el.textContent), /Sagra/);

  await page.goto(`${base}/join/festa-legnu-demo`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".volunteer-form");
  for (const [width, height] of desktopSizes) {
    await page.setViewport({ width, height });
    assert.ok(await page.$eval(".volunteer-form", (el) => el.getBoundingClientRect().right <= innerWidth));
  }

  await shot(page, "inscription-bureau");

  const phone = await newPage();
  await phone.goto(`${base}/#organiser`, { waitUntil: "domcontentloaded" });
  await phone.waitForSelector(".hero");
  assert.ok(await phone.$eval(".org-side", (el) => Math.abs(el.getBoundingClientRect().bottom - innerHeight) < 2));
  await clickText(phone, "Zones et stands", ".side-nav button");
  await phone.waitForSelector(".org-panel");
  await clickText(phone, "Communiquer");
  await phone.waitForSelector(".team textarea.message");
  await clickText(phone, "Vue visiteur", ".org-toggle");
  await phone.waitForSelector(".tabs");
  assert.deepEqual(await phone.$$eval(".tabs button", (items) => items.map((item) => item.textContent.trim())), ["Plan", "Programme", "Infos", "Plus"]);
  return "six résolutions, sections du bureau, édition du programme, historique, langue, seconde foire et navigation mobile";
}

import assert from "node:assert/strict";

const sizes = [[412, 860], [1024, 768], [1280, 720], [1366, 768], [1440, 900], [1920, 1080]];

export default async function ({ base, newPage, clickText, shot }) {
  const page = await newPage({ mobile: false, login: false });
  await page.setViewport({ width: 1440, height: 900 });
  await page.goto(base, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".stand-pin");
  assert.match(await page.$eval("h1", (el) => el.textContent), /Festa di u Legnu/);
  assert.equal(await page.$(".visitor-header img, .visitor-map-sidebar img"), null);

  for (const [width, height] of sizes) {
    await page.setViewport({ width, height });
    const layout = await page.evaluate(() => {
      const canvas = document.querySelector(".visitor-map-canvas").getBoundingClientRect();
      return {
        noOverflow: document.documentElement.scrollWidth <= innerWidth,
        width: canvas.width,
        height: canvas.height,
        top: canvas.top,
      };
    });
    assert.ok(layout.noOverflow, "débordement horizontal à " + width);
    assert.ok(layout.width > width * (width <= 720 ? .9 : .65), "largeur de carte à " + width);
    assert.ok(layout.height > (width <= 720 ? 210 : height * .8), "hauteur de carte à " + width);
    assert.ok(layout.top < height * .7, "la carte est visible dès l’accueil à " + width);
    await shot(page, "carte-" + width);
  }

  // Une seule apparence, claire : pas de bascule de thème.
  assert.equal(await page.$(".theme-toggle"), null);
  await page.select(".lang-select select", "en");
  assert.match(await page.$eval(".visitor-stand-directory h2", (el) => el.textContent), /Stalls/);
  await shot(page, "carte-en");
  await page.select(".lang-select select", "fr");
  await clickText(page, "Artisanat du bois", ".chips button");
  assert.ok(await page.$$eval(".stand-pin", (pins) => pins.length > 0 && pins.length < 26));
  await page.click(".visitor-stand-directory button");
  await page.waitForSelector(".stand-pin.selected");
  await page.waitForSelector(".sheet");

  await clickText(page, "Programme", ".tabs button");
  await page.waitForSelector(".program-item");
  assert.equal(await page.$(".leaflet-container"), null);
  await clickText(page, "Plan", ".tabs button");
  await page.waitForSelector(".stand-pin");
  assert.equal(await page.$(".visitor-fair-picker"), null);
  assert.deepEqual(await page.$$eval(".sites button", (buttons) => buttons.map((button) => button.textContent)),
    ["Vezzani — village", "Forêt de Padula (Noceta)"]);

  await page.goto(`${base}/?demo=sagra#plan`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => location.search === "" && document.querySelector("h1")?.textContent.includes("Festa di u Legnu"));
  await page.goto(`${base}/join/sagra-barbagia-demo`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => location.pathname === "/" && location.hash === "#plan");
  assert.equal(await page.$(".volunteer-form"), null);

  return "carte à la racine, filtres, langues, deux sites de la Festa et retour au plan depuis les anciens liens";
}

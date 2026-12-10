// Mode organisateur : export Excel, impression A4, QR code du plan (décodé puis ouvert comme le ferait un visiteur).
import assert from "node:assert/strict";
import jsQR from "jsqr";
import { PNG } from "pngjs";

export default async function ({ base, newPage, clickText, shot, wait }) {
  const page = await newPage();
  await page.goto(`${base}/#organiser/carte`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".org-panel");
  await page.waitForSelector(".stand-pin");

  // Export : on capture le fichier produit dans la page
  await page.evaluate(() => {
    const orig = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function () {
      window.__dl = this.download;
      fetch(this.href).then((r) => r.text()).then((t) => { window.__csv = t; });
      return orig.call(this);
    };
  });
  await clickText(page, "Exporter");
  await page.waitForFunction(() => window.__csv);
  const { name, csv } = await page.evaluate(() => ({ name: window.__dl, csv: window.__csv }));
  assert.equal(name, "stands-vezzani-village.csv");
  const lines = csv.trim().split("\r\n");
  assert.equal(lines.length, 27, "en-tête + 26 stands");
  assert.match(lines[0], /^﻿?N° plan;Stand;/);

  // QR code du site Padula : décodé puis ouvert
  await clickText(page, "Forêt de Padula");
  await clickText(page, "QR code du plan");
  await page.evaluate(() => document.querySelector(".qr-box").scrollIntoView());
  await wait(300);
  const png = PNG.sync.read(await (await page.$(".qr-box .qr")).screenshot());
  const decoded = jsQR(new Uint8ClampedArray(png.data), png.width, png.height)?.data;
  assert.equal(decoded, `${base}/?site=00000000-0000-4000-8000-000000000002#plan`);
  const visitor = await newPage();
  await visitor.goto(decoded, { waitUntil: "domcontentloaded" });
  await visitor.waitForSelector(".stand-pin");
  assert.equal(await visitor.$$eval(".stand-pin", (e) => e.length), 13, "le QR ouvre le plan de Padula");
  assert.equal(await visitor.$(".org-panel"), null, "et pas le mode organisateur");

  // Impression : interface masquée, liste des stands visible
  await page.bringToFront();
  await page.setViewport({ width: 800, height: 1100 });
  await page.emulateMediaType("print");
  await wait(800);
  assert.equal(await page.$$eval(".print-list tbody tr", (r) => r.length), 13);
  assert.equal(await page.$eval(".org-panel", (e) => getComputedStyle(e).display), "none");
  await shot(page, "impression");
  return "CSV 26 lignes, QR → Padula, impression A4";
}

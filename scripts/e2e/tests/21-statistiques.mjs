import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import path from "node:path";

export default async function ({ base, out, newPage, clickText, shot }) {
  const page = await newPage({ mobile: false });
  await page.setViewport({ width: 1440, height: 1000 });
  await page.evaluateOnNewDocument(() => {
    const click = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function () {
      if (!this.download.endsWith(".xlsx")) return click.call(this);
      fetch(this.href).then((response) => response.arrayBuffer()).then((content) => {
        window.statisticsDownload = { name: this.download, bytes: Array.from(new Uint8Array(content)) };
      });
    };
  });
  await page.goto(`${base}/#organiser`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".side-nav");
  assert.deepEqual(await page.$$eval(".side-nav button .nav-label", (labels) =>
    labels.slice(-2).map((label) => label.textContent)), ["Artisans", "Statistiques"]);
  await clickText(page, "Statistiques", ".side-nav button");
  await page.waitForSelector(".statistics-export:not([disabled])");
  assert.equal(new URL(page.url()).hash, "#organiser/statistiques");
  assert.equal(await page.$eval(".statistics .stat-value", (cell) => cell.textContent), "39");
  assert.equal(await page.$$eval(".statistics-by-site tbody tr", (rows) => rows.length), 2);
  assert.equal(await page.$('table[aria-label="Sponsors fictifs"]'), null);
  await shot(page, "bilan-festa");

  await clickText(page, "Exporter en Excel", ".statistics-export");
  await page.waitForFunction(() => window.statisticsDownload);
  const workbook = await page.evaluate(() => window.statisticsDownload);
  assert.equal(workbook.name, "statistiques-festa.xlsx");
  assert.deepEqual(workbook.bytes.slice(0, 4), [0x50, 0x4b, 0x03, 0x04]);
  await writeFile(path.join(out, workbook.name), Buffer.from(workbook.bytes));

  await page.select(".statistics-toolbar select", "00000000-0000-4000-8000-000000000002");
  await page.waitForFunction(() => document.querySelector(".statistics .stat-value")?.textContent === "13");
  assert.match(await page.$eval(".statistics-by-site tbody", (body) => body.textContent), /Padula/);
  assert.equal(await page.$$eval(".statistics-by-site tbody tr", (rows) => rows.length), 1);
  await page.click(".statistics-example input");
  await page.waitForSelector('table[aria-label="Sponsors fictifs"]');
  await page.evaluate(() => { delete window.statisticsDownload; });
  await clickText(page, "Exporter en Excel", ".statistics-export");
  await page.waitForFunction(() => window.statisticsDownload);
  const example = await page.evaluate(() => window.statisticsDownload);
  assert.equal(example.name, "statistiques-festa-site-2.xlsx");
  await writeFile(path.join(out, "statistiques-festa-padula-avec-exemple.xlsx"), Buffer.from(example.bytes));
  await page.$eval(".statistics-sponsors", (section) => section.scrollIntoView());
  await shot(page, "sponsors-fictifs");

  const phone = await newPage({ isolated: true });
  await phone.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
  await phone.goto(`${base}/#organiser`, { waitUntil: "domcontentloaded" });
  await phone.waitForSelector(".org-menu-logo", { visible: true });
  await phone.click(".org-menu-logo");
  await phone.waitForSelector(".org-menu[open]");
  assert.deepEqual(await phone.$$eval(".org-menu-nav button .nav-label", (labels) =>
    labels.slice(-2).map((label) => label.textContent)), ["Artisans", "Statistiques"]);
  await clickText(phone, "Statistiques", ".org-menu-nav button");
  await phone.waitForSelector(".statistics-export:not([disabled])");
  assert.ok(await phone.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await shot(phone, "bilan-telephone");

  const artisan = await newPage({ login: "artisan", isolated: true });
  await artisan.goto(`${base}/#organiser/statistiques`, { waitUntil: "domcontentloaded" });
  await artisan.waitForSelector(".artisan-inbox");
  assert.equal(await artisan.$(".statistics"), null);
  assert.equal(await artisan.evaluate(() => fetch("/api/admin/artisans").then((response) => response.status)), 403);
  return "menu admin, filtre Padula, deux classeurs Excel, exemple fictif, téléphone et accès artisan refusé";
}

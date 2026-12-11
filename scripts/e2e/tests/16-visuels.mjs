// Générateur de visuels (écran « Communiquer ») : format, langue, temps forts, aperçu PNG, légende
// modifiable ; en corse, Télécharger / Copier / Partager restent bloqués tant que « J'ai relu » n'est pas coché.
import assert from "node:assert/strict";

/** Téléchargements et presse-papiers capturés ; pas de feuille de partage (repli : téléchargement). */
const stubs = () => {
  Object.defineProperty(Navigator.prototype, "share", { value: undefined, configurable: true });
  Object.defineProperty(Navigator.prototype, "canShare", { value: undefined, configurable: true });
  Object.defineProperty(navigator, "clipboard", { value: { writeText: async (t) => { window.__copied = t; } }, configurable: true });
  window.__files = [];
  HTMLAnchorElement.prototype.click = function () {
    const name = this.download;
    fetch(this.href).then((r) => r.arrayBuffer()).then((b) => window.__files.push({ name, size: b.byteLength, png: new Uint8Array(b, 1, 3).join() === "80,78,71" }));
  };
};

export default async function ({ base, newPage, clickText, shot }) {
  const page = await newPage({ mobile: false });
  await page.evaluateOnNewDocument(stubs);
  await page.goto(`${base}/#organiser/communiquer`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".communicate .highlights-picker");
  assert.equal(await page.$eval(".org-top-title h1", (h) => h.textContent), "Communiquer");

  // Par défaut : les 3 premiers rendez-vous du programme, et pas un de plus.
  const checked = () => page.$$eval(".highlights-picker input:checked", (l) => l.length);
  assert.equal(await checked(), 3);
  assert.ok(await page.$$eval(".highlights-picker input:not(:checked)", (l) => l.length > 0 && l.every((i) => i.disabled)), "3 temps forts au plus");

  // Story en corse
  await clickText(page, "Story 1080", ".choice button");
  await clickText(page, "Corsu", ".choice button");
  await clickText(page, "Générer le visuel");
  await page.waitForSelector(".visual-preview", { timeout: 15000 });
  await page.waitForFunction(() => document.querySelector(".visual-preview").naturalWidth > 0);
  assert.deepEqual(await page.$eval(".visual-preview", (i) => [i.naturalWidth, i.naturalHeight]), [1080, 1920]);
  assert.match(await page.$eval(".caption-fallback", (p) => p.textContent), /Légende de secours/, "repli signalé (pas de clé Claude)");
  assert.match(await page.$eval("textarea.message", (t) => t.value), /Festa di u Legnu[\s\S]*\/join\/festa-legnu-demo$/);

  // Relecture obligatoire en corse
  assert.match(await page.$eval(".review-box", (b) => b.textContent), /À relire avant de publier/);
  const disabled = () => page.$$eval(".visual-actions button", (l) => l.map((b) => [b.textContent, b.disabled]));
  assert.deepEqual(await disabled(), [["Télécharger l'image", true], ["Copier la légende", true], ["Partager", true]]);
  await page.click(".visual-actions .download-btn");
  assert.equal(await page.evaluate(() => window.__files.length), 0, "aucun téléchargement avant relecture");
  await shot(page, "corse-a-relire");

  await clickText(page, "J'ai relu", ".review-box label");
  assert.deepEqual((await disabled()).map(([, d]) => d), [false, false, false]);
  await clickText(page, "Télécharger l'image");
  await page.waitForFunction(() => window.__files.length === 1);
  const file = await page.evaluate(() => window.__files[0]);
  assert.equal(file.name, "festa-di-u-legnu-e-di-a-furesta-story-co.png");
  assert.ok(file.png && file.size > 20_000, "vrai fichier PNG");

  // Légende retouchée puis copiée telle quelle
  await page.click("textarea.message");
  await page.keyboard.down("Control"); await page.keyboard.press("End"); await page.keyboard.up("Control");
  await page.type("textarea.message", "\nÀ prestu !");
  await clickText(page, "Copier la légende", ".visual-actions button");
  await page.waitForFunction(() => window.__copied);
  assert.ok((await page.evaluate(() => window.__copied)).endsWith("\nÀ prestu !"));

  // Partager sans feuille de partage : l'image est téléchargée
  await clickText(page, "Partager", ".visual-actions button");
  await page.waitForFunction(() => window.__files.length === 2);

  // En français : pas de relecture, actions disponibles tout de suite
  await clickText(page, "Carré 1080", ".choice button");
  await clickText(page, "Français", ".choice button");
  await clickText(page, "Générer à nouveau");
  await page.waitForFunction(() => document.querySelector(".visual-preview")?.naturalHeight === 1080, { timeout: 15000 });
  assert.equal(await page.$(".review-box"), null);
  assert.deepEqual((await disabled()).map(([, d]) => d), [false, false, false]);
  await shot(page, "carre-fr");
}

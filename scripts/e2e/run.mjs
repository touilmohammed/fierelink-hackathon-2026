/**
 * Tests de bout en bout FiereLink : `npm run e2e` (après `npm run build -w @fierelink/web`).
 *
 * - démarre son propre serveur (API + front construit) sur un port dédié, avec l'instantané de démo :
 *   aucun conflit avec les serveurs de dev déjà lancés ;
 * - lance chaque scénario de tests/ dans un contexte de navigateur isolé (stockage et service worker vierges) ;
 * - échoue si une vérification échoue ou si la page produit une erreur JavaScript.
 *
 * Navigateur : Edge ou Chrome installés (détectés automatiquement), ou E2E_BROWSER=/chemin/vers/chrome.
 * Filtre : `npm run e2e -- organisateur` ne lance que les scénarios dont le nom contient « organisateur ».
 * Captures : .e2e-out/ (ignoré par git).
 */
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import puppeteer from "puppeteer-core";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const OUT = path.join(ROOT, ".e2e-out");
const PORT = Number(process.env.E2E_PORT ?? 4321);
const BASE = `http://localhost:${PORT}`;
const filter = process.argv[2]?.toLowerCase();

const BROWSERS = [
  process.env.E2E_BROWSER,
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
  "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser", "/usr/bin/microsoft-edge",
].filter(Boolean);
const executablePath = BROWSERS.find((p) => existsSync(p));
if (!executablePath) {
  console.error("Aucun navigateur trouvé : installer Edge ou Chrome, ou définir E2E_BROWSER.");
  process.exit(1);
}
if (!existsSync(path.join(ROOT, "apps/web/dist/index.html"))) {
  console.error("Front non construit : lancer `npm run build -w @fierelink/web` (ou `npm run e2e` depuis la racine).");
  process.exit(1);
}

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });

// ---------- Serveur de test ----------
const server = spawn(process.execPath, [path.join(ROOT, "node_modules/tsx/dist/cli.mjs"), "src/server.ts", "--web"], {
  cwd: path.join(ROOT, "apps/api"),
  env: {
    ...process.env,
    PORT: String(PORT),
    HOST: "localhost",
    LOGIN_RATE_LIMIT: "1000", // les scénarios ouvrent beaucoup de sessions depuis la même adresse
    STORAGE: "memory", // jamais la vraie base Supabase, même si le .env la configure
    MISTRAL_API_KEY: "", // légende de repli : aucun appel à Mistral ni à Claude pendant les tests
    ANTHROPIC_API_KEY: "",
  },
  stdio: ["ignore", "pipe", "pipe"],
});
let serverLog = "";
server.stdout.on("data", (d) => { serverLog += d; });
server.stderr.on("data", (d) => { serverLog += d; });
const stopServer = () => { if (!server.killed) server.kill(); };
process.on("exit", stopServer);

async function waitForServer() {
  for (let i = 0; i < 60; i++) {
    try { if ((await fetch(`${BASE}/health`)).ok) return; } catch { /* pas encore prêt */ }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`Le serveur de test ne répond pas sur ${BASE}\n${serverLog}`);
}

// ---------- Outils fournis aux scénarios ----------
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** Comptes de démo (voir apps/api/src/modules/auth/store.ts). */
export const DEMO_ACCOUNTS = {
  admin: { email: "admin@fierelink.demo", password: "FiereLink2027" },
  artisan: { email: "artisan@fierelink.demo", password: "Artisan2027" },
};
/** Ouvre une session par l'API : cookie « fl_session=… » et compte. */
async function loginAs(role) {
  const res = await fetch(`${BASE}/api/auth/login`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(DEMO_ACCOUNTS[role]) });
  if (!res.ok) throw new Error(`connexion ${role} : HTTP ${res.status}`);
  return { cookie: res.headers.get("set-cookie").split(";")[0], account: (await res.json()).account };
}
/** fetch côté test avec la session d'un rôle (par défaut admin). */
async function fetchAs(url, init = {}, role = "admin") {
  const { cookie } = await loginAs(role);
  return fetch(url, { ...init, headers: { ...(init.headers ?? {}), cookie } });
}

function makeHelpers(context, name) {
  const errors = [];
  let shotIndex = 0;
  /**
   * login : compte de démo déjà connecté ("admin" par défaut, "artisan"), ou false pour tester sans compte.
   * La session (cookie HttpOnly) est ouverte par l'API puis posée dans le contexte du navigateur.
   * isolated : contexte de navigateur à part (cookies séparés), pour faire jouer deux comptes en même temps.
   * motion : animations actives (sinon le navigateur émule prefers-reduced-motion: reduce).
   */
  async function newPage({ mobile = true, login = "admin", isolated = false, motion = false } = {}) {
    const ctx = isolated ? await context.browser().createBrowserContext() : context;
    const page = await ctx.newPage();
    // Animations coupées par défaut (prefers-reduced-motion) pour des tests stables ; motion: true pour les tester.
    if (!motion) await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
    if (mobile) await page.setViewport({ width: 412, height: 860, isMobile: true, hasTouch: true });
    if (login) {
      const { cookie, account } = await loginAs(login);
      const [name, value] = cookie.split("=");
      await page.setCookie({ name, value, url: BASE, httpOnly: true, sameSite: "Strict" });
      await page.evaluateOnNewDocument((a) => localStorage.setItem("fierelink-account", a), JSON.stringify(account));
    }
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() !== "error") return;
      const text = m.text();
      // Échecs réseau volontaires (hors ligne, service Python absent) : pas des erreurs de l'application.
      if (/Failed to load resource|ERR_INTERNET_DISCONNECTED|net::ERR_/.test(text)) return;
      errors.push(text);
    });
    return page;
  }
  /** Clique sur le premier bouton (ou élément `selector`) dont le texte contient `text`. */
  async function clickText(page, text, selector = "button") {
    const ok = await page.evaluate((t, sel) => {
      const el = [...document.querySelectorAll(sel)].find((b) => b.textContent.includes(t) && !b.disabled);
      el?.click();
      return !!el;
    }, text, selector);
    if (!ok) throw new Error(`Élément introuvable : « ${text} » (${selector})`);
    await wait(400);
  }
  const shot = (page, label) => page.screenshot({ path: path.join(OUT, `${name}-${String(++shotIndex).padStart(2, "0")}-${label}.png`) });
  return { base: BASE, out: OUT, root: ROOT, wait, newPage, clickText, shot, errors, fetchAs };
}

// ---------- Exécution ----------
const files = readdirSync(path.join(ROOT, "scripts/e2e/tests")).filter((f) => f.endsWith(".mjs")).sort();
const results = [];
let browser;
try {
  await waitForServer();
  browser = await puppeteer.launch({ executablePath, headless: true, args: ["--no-first-run"] });
  for (const file of files) {
    const mod = await import(pathToFileURL(path.join(ROOT, "scripts/e2e/tests", file)).href);
    const name = file.replace(/\.mjs$/, "");
    if (filter && !name.toLowerCase().includes(filter)) continue;
    const context = await browser.createBrowserContext();
    const h = makeHelpers(context, name);
    const t0 = Date.now();
    try {
      const details = await Promise.race([
        mod.default(h),
        wait(mod.timeoutMs ?? 90_000).then(() => { throw new Error("délai dépassé"); }),
      ]);
      if (h.errors.length) throw new Error(`erreurs JavaScript dans la page :\n    ${h.errors.join("\n    ")}`);
      results.push({ name, ok: true, ms: Date.now() - t0, details });
    } catch (e) {
      results.push({ name, ok: false, ms: Date.now() - t0, error: e instanceof Error ? e.message : String(e) });
    } finally {
      await context.close().catch(() => {});
      // Le plan est partagé côté serveur : chaque scénario repart du plan de départ.
      for (const demo of ["festa", "sagra"]) await fetchAs(`${BASE}/api/fairs/${demo}/plan`, { method: "DELETE" }).catch(() => {});
    }
  }
} finally {
  await browser?.close().catch(() => {});
  stopServer();
}

for (const r of results) {
  const time = `${(r.ms / 1000).toFixed(1)} s`;
  if (r.ok) console.log(`✓ ${r.name} (${time})${r.details ? ` — ${r.details}` : ""}`);
  else console.log(`✗ ${r.name} (${time})\n    ${r.error}`);
}
const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} scénarios OK · captures dans .e2e-out/`);
process.exit(failed || results.length === 0 ? 1 : 0);

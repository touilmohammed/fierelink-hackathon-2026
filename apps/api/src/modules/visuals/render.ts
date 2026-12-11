/**
 * Image PNG d'un visuel de communication, dessinée côté serveur (Satori → SVG → resvg → PNG).
 * Couleurs et polices du projet (apps/web/src/styles/tokens.css) : papier, encre, terre cuite,
 * olive, bandeau châtaigne, Bitter pour les titres et les heures, Atkinson Hyperlegible pour le texte.
 * Polices et logo lus sur le disque : aucun appel réseau pendant le rendu.
 * Les textes de la foire sont passés comme valeurs (arbre d'éléments, pas de HTML) : rien n'est interprété.
 */
import { readFile } from "node:fs/promises";
import { Resvg } from "@resvg/resvg-js";
import qrcode from "qrcode-generator";
import satori from "satori";
import { fairDates, type Lang } from "@fierelink/shared";
import { clip, type VisualEvent, type VisualFair } from "./fair";
import { MAX, VISUAL_FORMATS, type VisualFormat } from "./schema";
import { IMAGE_TEXT, slotLabel, type QrTarget } from "./texts";

/** Jetons de couleur (tokens.css). */
const C = {
  paper: "#ede4d0",
  surface: "#f7f1e3",
  ink: "#231c14",
  inkSoft: "#4f4434",
  terracotta: "#a63d1e",
  olive: "#4a5a23",
  chestnut: "#6b3e1f",
  rule: "rgba(35, 28, 20, 0.25)",
} as const;

const asset = (rel: string) => new URL(rel, import.meta.url);
const FONT_FILES = [
  // Chiffres à zéro simple (le zéro d'Atkinson est barré), comme « FL Chiffres » côté front.
  { name: "FL Chiffres", file: "digits-400.ttf", weight: 400 },
  { name: "FL Chiffres", file: "digits-700.ttf", weight: 700 },
  { name: "Atkinson", file: "atkinson-400.ttf", weight: 400 },
  { name: "Atkinson", file: "atkinson-700.ttf", weight: 700 },
  { name: "Bitter", file: "bitter-700.ttf", weight: 700 },
  { name: "Bitter", file: "bitter-800.ttf", weight: 800 },
] as const;

interface Assets { fonts: { name: string; data: Buffer; weight: 400 | 700 | 800; style: "normal" }[]; emblem: string }
let assets: Promise<Assets> | null = null;
/** Polices et logo chargés une fois, puis gardés en mémoire. */
function loadAssets(): Promise<Assets> {
  assets ??= (async () => ({
    fonts: await Promise.all(FONT_FILES.map(async (f) => ({
      name: f.name, weight: f.weight, style: "normal" as const,
      data: await readFile(asset(`../../../assets/fonts/${f.file}`)),
    }))),
    // Logo actuel de l'application, tel quel (blanc sur fond transparent : posé sur le bandeau châtaigne).
    emblem: `data:image/png;base64,${(await readFile(asset("../../../../web/public/emblem.png"))).toString("base64")}`,
  }))();
  assets.catch(() => { assets = null; });
  return assets;
}

/** QR code en SVG (modules carrés, encre sur papier clair), en image data:. */
export function qrDataUri(url: string): string {
  const qr = qrcode(0, "M");
  qr.addData(url, "Byte");
  qr.make();
  const n = qr.getModuleCount();
  let d = "";
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`;
  const m = 2; // marge de 2 modules en plus du cadre clair autour
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-m} ${-m} ${n + 2 * m} ${n + 2 * m}" shape-rendering="crispEdges"><rect x="${-m}" y="${-m}" width="${n + 2 * m}" height="${n + 2 * m}" fill="${C.surface}"/><path d="${d}" fill="${C.ink}"/></svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}

type Style = Record<string, string | number>;
interface El { type: string; props: { style?: Style; children?: Child | Child[]; [k: string]: unknown } }
type Child = El | string | null;
const h = (type: string, style: Style, ...children: Child[]): El => ({ type, props: { style, children: children.filter((c) => c !== null) } });
const box = (style: Style, ...children: Child[]) => h("div", { display: "flex", ...style }, ...children);
const img = (src: string, size: number): El => ({ type: "img", props: { src, width: size, height: size, style: { flexShrink: 0 } } });
const SANS = "FL Chiffres, Atkinson";

export interface VisualInput {
  fair: VisualFair;
  highlights: VisualEvent[];
  lang: Lang;
  format: VisualFormat;
  target: QrTarget;
  /** Lien du QR code (inscription bénévole ou page publique). */
  url: string;
}

function tree(v: VisualInput, emblem: string): El {
  const story = v.format === "story";
  const s = (n: number) => Math.round(n * (story ? 1.4 : 1));
  const t = IMAGE_TEXT[v.lang];
  const host = new URL(v.url).host;
  const pad = s(48);

  const band = box({ alignItems: "center", gap: s(28), padding: `${s(36)}px ${pad}px`, background: C.chestnut, color: C.paper },
    img(emblem, s(112)),
    box({ flexDirection: "column", flex: 1 },
      h("div", { fontFamily: "Bitter", fontWeight: 800, fontSize: s(60), lineHeight: 1.05 }, clip(v.fair.name, MAX.fairName))));

  const meta = box({ flexDirection: "column", gap: s(6), padding: `${s(28)}px ${pad}px ${s(20)}px` },
    h("div", { fontFamily: "Bitter", fontWeight: 800, fontSize: s(42), color: C.terracotta, lineHeight: 1.1 }, fairDates(v.fair.startDate, v.fair.endDate, v.lang)),
    h("div", { fontFamily: SANS, fontWeight: 700, fontSize: s(28), color: C.olive }, clip(v.fair.sites.join(" · "), MAX.sites)));

  const stamp = box({ padding: `0 ${pad}px`, marginBottom: s(10) },
    h("div", { fontFamily: SANS, fontWeight: 700, fontSize: s(22), letterSpacing: 3, textTransform: "uppercase", color: C.ink, border: `3px solid ${C.ink}`, padding: `${s(6)}px ${s(14)}px` }, t.programme));

  const rows = box({ flexDirection: "column", padding: `0 ${pad}px` },
    ...v.highlights.map((e) => box({ alignItems: "baseline", gap: s(24), padding: `${s(story ? 24 : 16)}px 0`, borderTop: `2px solid ${C.rule}` },
      h("div", { fontFamily: "Bitter", fontWeight: 800, fontSize: s(32), color: C.terracotta, width: s(200), flexShrink: 0 }, slotLabel(e, v.lang)),
      box({ flexDirection: "column", flex: 1, gap: s(4) },
        h("div", { fontFamily: SANS, fontWeight: 700, fontSize: s(34), color: C.ink, lineHeight: 1.15 }, clip(e.title, MAX.title)),
        h("div", { fontFamily: SANS, fontWeight: 400, fontSize: s(25), color: C.inkSoft }, clip(e.place, MAX.place))))));

  const qrSize = s(196);
  const footer = box({ alignItems: "center", gap: s(32), margin: story ? `0 ${pad}px ${pad}px` : `auto ${pad}px ${pad}px`, paddingTop: s(24), borderTop: `4px solid ${C.ink}` },
    img(qrDataUri(v.url), qrSize),
    box({ flexDirection: "column", gap: s(10), flex: 1 },
      h("div", { fontFamily: "Bitter", fontWeight: 800, fontSize: s(38), color: C.ink, lineHeight: 1.1 }, t.cta[v.target]),
      h("div", { fontFamily: SANS, fontWeight: 700, fontSize: s(24), color: C.inkSoft }, host)));

  const { width, height } = VISUAL_FORMATS[v.format];
  // En story, l'espace libre se répartit autour du programme plutôt qu'en un seul trou.
  const spacer = () => (story ? box({ flex: 1 }) : null);
  return box({ width, height, padding: s(28), background: C.paper, boxSizing: "border-box" },
    box({ flexDirection: "column", flexGrow: 1, border: `4px solid ${C.ink}`, background: C.paper, boxSizing: "border-box" },
      band, meta, spacer(), stamp, rows, spacer(), footer));
}

export interface RenderedVisual { png: Buffer; width: number; height: number; ms: number }

export async function renderVisual(v: VisualInput): Promise<RenderedVisual> {
  const t0 = performance.now();
  const { fonts, emblem } = await loadAssets();
  const { width, height } = VISUAL_FORMATS[v.format];
  const svg = await satori(tree(v, emblem) as unknown as Parameters<typeof satori>[0], { width, height, fonts: fonts as Parameters<typeof satori>[1]["fonts"] });
  const png = new Resvg(svg, { fitTo: { mode: "width", value: width }, font: { loadSystemFonts: false } }).render().asPng();
  return { png, width, height, ms: Math.round(performance.now() - t0) };
}

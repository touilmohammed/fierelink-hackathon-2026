/**
 * Garde-fou visuel : aucun emoji ni pictogramme coloré dans l'interface, les traductions ou les
 * données de démo (une icône du jeu commun, ou un libellé texte, à la place).
 * Les flèches typographiques (→, ↔, ↖…) restent permises : ce ne sont pas des emojis.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const ROOT = resolve(fileURLToPath(new URL(".", import.meta.url)), "../../..");
const SCANNED = ["apps/web/src", "apps/web/index.html", "packages/shared/src", "apps/api/src"];
const EMOJI = /\p{Emoji_Presentation}|\p{Extended_Pictographic}️/u;

function files(path: string): string[] {
  if (statSync(path).isFile()) return [path];
  return readdirSync(path, { withFileTypes: true }).flatMap((entry) => {
    if (entry.name === "node_modules" || entry.name === "dist") return [];
    const full = join(path, entry.name);
    if (entry.isDirectory()) return files(full);
    return /\.(tsx?|json|css|html)$/.test(entry.name) ? [full] : [];
  });
}

describe("aucun emoji", () => {
  it("dans le code de l'interface, les traductions et les données de démo", () => {
    const found = SCANNED.flatMap((dir) => files(join(ROOT, dir))).flatMap((file) =>
      readFileSync(file, "utf8").split("\n").flatMap((line, i) =>
        EMOJI.test(line) ? [`${relative(ROOT, file)}:${i + 1}: ${line.trim().slice(0, 80)}`] : []));
    expect(found).toEqual([]);
  });
});

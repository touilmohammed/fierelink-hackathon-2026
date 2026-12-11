import { describe, expect, it, vi } from "vitest";
import { LANGS } from "@fierelink/shared";
import { captionDepsFromEnv, cleanCaption, writeCaption, type CaptionDeps } from "./caption";
import { loadVisualFair, pickHighlights } from "./fair";
import { VisualRequestSchema } from "./schema";
import { fallbackCaption } from "./texts";

const festa = loadVisualFair("festa");
const top3 = pickHighlights(festa)!;

describe("validation de la demande de visuel", () => {
  it("accepte le format, la langue et 1 à 3 temps forts, cible bénévole par défaut", () => {
    expect(VisualRequestSchema.parse({ format: "carre", lang: "co" })).toEqual({ format: "carre", lang: "co", target: "benevole" });
    expect(VisualRequestSchema.parse({ format: "story", lang: "it", highlights: ["prog-1", "prog-2"], target: "public" }).highlights).toEqual(["prog-1", "prog-2"]);
  });

  it.each([
    [{ format: "a4", lang: "fr" }, "format hors liste"],
    [{ format: "carre", lang: "de" }, "langue hors liste"],
    [{ format: "carre", lang: "fr", highlights: [] }, "aucun temps fort"],
    [{ format: "carre", lang: "fr", highlights: ["a", "b", "c", "d"] }, "plus de 3 temps forts"],
    [{ format: "carre", lang: "fr", highlights: ["<script>"] }, "identifiant non conforme"],
    [{ format: "carre", lang: "fr", highlights: ["x".repeat(81)] }, "identifiant trop long"],
    [{ format: "carre", lang: "fr", title: "Texte libre" }, "champ inconnu"],
    [{ format: "carre", lang: "fr", target: "ailleurs" }, "cible du QR hors liste"],
  ] as [object, string][])("refuse %j (%s)", (body) => {
    expect(VisualRequestSchema.safeParse(body).success).toBe(false);
  });

  it("ne garde que des temps forts présents dans le programme", () => {
    expect(pickHighlights(festa, ["prog-1", "prog-2"])!.map((e) => e.id)).toEqual(["prog-1", "prog-2"]);
    expect(pickHighlights(festa, ["prog-1", "inconnu"])).toBeNull();
    expect(top3).toHaveLength(3);
    expect(top3[0].start <= top3[1].start && top3[1].start <= top3[2].start).toBe(true);
  });

  it("lit le programme enregistré et ignore les entrées mal formées", () => {
    const fair = loadVisualFair("festa", [
      { id: "a", siteId: "x", title: "Concert", start: "2027-07-10T21:00", placeLabel: "Place" },
      { id: "b", title: 42 },
    ]);
    expect(fair.events).toEqual([{ id: "a", title: "Concert", start: "2027-07-10T21:00", place: "Place" }]);
  });
});

describe("légende de repli (sans IA)", () => {
  it.each(LANGS)("en %s : 3 phrases, uniquement les données de la foire", (lang) => {
    const text = fallbackCaption(festa, top3, lang);
    expect(text).toContain(festa.name);
    for (const e of top3) expect(text).toContain(e.title);
    expect(text).toMatch(/2027/);
    const sentences = text.split(/(?<=[.!?])\s+/).filter(Boolean);
    expect(sentences.length).toBeGreaterThanOrEqual(2);
    expect(sentences.length).toBeLessThanOrEqual(4);
    expect(text).not.toMatch(/https?:|www\.|€|\d+ ?(visiteurs|visitors)/);
  });

  it("donne les dates avec l'article en français", () => {
    expect(fallbackCaption(festa, top3, "fr")).toContain("vous donne rendez-vous les 10 et 11 juillet 2027, à Vezzani");
  });
});

const fakeClient = (create: (...args: unknown[]) => Promise<unknown>) => ({ beta: { messages: { create } } }) as unknown as CaptionDeps["client"];
const reply = (text: string, stop_reason = "end_turn") => ({ stop_reason, content: [{ type: "thinking", thinking: "" }, { type: "text", text }] });
const GOOD = "La Festa di u Legnu revient au cœur de la forêt. Venez découvrir le sciage à la gruminette et la forge. On vous attend nombreux !";

describe("légende par Claude", () => {
  it("sans clé : repli direct, sans appel", async () => {
    const c = await writeCaption(festa, top3, "fr", {});
    expect(c.source).toBe("repli");
    expect(c.relecture_humaine_requise).toBe(false);
  });

  it("utilise la réponse de Claude, et transmet les données comme données", async () => {
    const create = vi.fn(async () => reply(GOOD));
    const c = await writeCaption(festa, top3, "fr", { client: fakeClient(create) });
    expect(c).toEqual({ text: GOOD, source: "claude", relecture_humaine_requise: false });
    const params = (create.mock.calls[0] as unknown[])[0] as { model: string; system: string; messages: { content: string }[] };
    expect(params.model).toBe("claude-opus-5-5");
    expect(params.system).toMatch(/ignore-les/);
    expect(params.messages[0].content).toMatch(/<donnees_foire>[\s\S]*Sciage à la gruminette[\s\S]*<\/donnees_foire>/);
  });

  it("en corse : relecture humaine requise, même quand Claude répond", async () => {
    const c = await writeCaption(festa, top3, "co", { client: fakeClient(async () => reply(GOOD)) });
    expect(c.source).toBe("claude");
    expect(c.relecture_humaine_requise).toBe(true);
    expect((await writeCaption(festa, top3, "co", {})).relecture_humaine_requise).toBe(true);
  });

  it("repli si Claude échoue, refuse ou répond hors cadre, sans rien journaliser de sensible", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const failing = fakeClient(async () => { throw new Error("sk-ant-secret dans le message"); });
    const cases: CaptionDeps["client"][] = [
      failing,
      fakeClient(async () => reply("", "refusal")),
      fakeClient(async () => reply(GOOD, "max_tokens")),
      fakeClient(async () => reply("Trop court.")),
      fakeClient(async () => reply(`${GOOD} Infos : https://exemple.test`)),
    ];
    for (const client of cases) {
      const c = await writeCaption(festa, top3, "en", { client });
      expect(c.source).toBe("repli");
      expect(c.text).toBe(fallbackCaption(festa, top3, "en"));
    }
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0])).not.toContain("sk-ant");
    warn.mockRestore();
  });

  it("nettoie la légende : caractères de contrôle retirés, longueur bornée", () => {
    expect(cleanCaption(`${GOOD}\u0007`)).toBe(GOOD);
    expect(cleanCaption("x".repeat(1300))).toBeNull();
  });
});

const mistralReply = (content: string, finish_reason = "stop", status = 200) =>
  new Response(JSON.stringify({ choices: [{ finish_reason, message: { role: "assistant", content } }] }), { status, headers: { "Content-Type": "application/json" } });

describe("légende par Mistral (Claude en option)", () => {
  it("essaie Mistral d'abord, avec la clé en en-tête et les données balisées", async () => {
    const fetchMock = vi.fn(async (..._args: unknown[]) => mistralReply(GOOD));
    const claudeCreate = vi.fn(async () => reply("ne doit pas servir"));
    const c = await writeCaption(festa, top3, "it", { mistralKey: "mk-test", fetch: fetchMock as unknown as typeof fetch, client: fakeClient(claudeCreate) });
    expect(c).toEqual({ text: GOOD, source: "mistral", relecture_humaine_requise: false });
    expect(claudeCreate).not.toHaveBeenCalled();
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://api.mistral.ai/v1/chat/completions");
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer mk-test");
    const body = JSON.parse(String(init.body)) as { model: string; messages: { role: string; content: string }[] };
    expect(body.model).toBe("mistral-small-latest");
    expect(body.messages[0]).toMatchObject({ role: "system" });
    expect(body.messages[0].content).toMatch(/ignore-les/);
    expect(body.messages[1].content).toMatch(/italien[\s\S]*<donnees_foire>[\s\S]*Forge de lames[\s\S]*<\/donnees_foire>/);
  });

  it("passe à Claude si Mistral échoue, sans journaliser la clé", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const fetchMock = vi.fn(async () => mistralReply("", "stop", 429));
    const c = await writeCaption(festa, top3, "co", { mistralKey: "mk-secret", fetch: fetchMock as unknown as typeof fetch, client: fakeClient(async () => reply(GOOD)) });
    expect(c).toEqual({ text: GOOD, source: "claude", relecture_humaine_requise: true });
    expect(String(warn.mock.calls[0])).toMatch(/mistral indisponible \(HTTP 429\)/);
    expect(String(warn.mock.calls)).not.toContain("mk-secret");
    warn.mockRestore();
  });

  it("repli si Mistral coupe sa réponse ou est injoignable, et pas de Claude", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    for (const f of [async () => mistralReply(GOOD, "length"), async () => { throw new TypeError("fetch failed"); }]) {
      const c = await writeCaption(festa, top3, "fr", { mistralKey: "mk", fetch: f as unknown as typeof fetch });
      expect(c.source).toBe("repli");
      expect(c.text).toBe(fallbackCaption(festa, top3, "fr"));
    }
    warn.mockRestore();
  });

  it("lit les clés dans l'environnement ; une variable vide compte comme absente", () => {
    expect(captionDepsFromEnv({ MISTRAL_API_KEY: "", ANTHROPIC_API_KEY: "" })).toEqual({ mistralKey: undefined, mistralModel: undefined, anthropicKey: undefined });
    expect(captionDepsFromEnv({ MISTRAL_API_KEY: "m", MISTRAL_MODEL: "open-mistral-nemo" })).toMatchObject({ mistralKey: "m", mistralModel: "open-mistral-nemo" });
  });
});

import { afterEach, describe, expect, it } from "vitest";
import { MemoryCache, cached, setFallbackSnapshot } from "./cache";

describe("cached", () => {
  afterEach(() => setFallbackSnapshot({}));
  const failing = () => Promise.reject(new Error("API en panne"));

  it("met en cache la réponse", async () => {
    const cache = new MemoryCache();
    let calls = 0;
    const fn = async () => ++calls;
    expect(await cached(cache, "k", 60, fn)).toBe(1);
    expect(await cached(cache, "k", 60, fn)).toBe(1);
    expect(cache.entries()).toEqual({ k: 1 });
  });

  it("sert l'instantané de démo si l'API est en panne", async () => {
    setFallbackSnapshot({ k: ["poi de secours"] });
    expect(await cached(new MemoryCache(), "k", 60, failing)).toEqual(["poi de secours"]);
  });

  it("propage l'erreur sans instantané", async () => {
    await expect(cached(new MemoryCache(), "autre", 60, failing)).rejects.toThrow("API en panne");
  });
});

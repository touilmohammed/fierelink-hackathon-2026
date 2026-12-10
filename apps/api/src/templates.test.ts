import { CategoryDefSchema, FAIR_TEMPLATES } from "@fierelink/shared";
import { describe, expect, it } from "vitest";

describe("modèles de foire", () => {
  it.each(FAIR_TEMPLATES.map((t) => [t.id, t] as const))("%s est valide", (_id, t) => {
    for (const c of t.categories) expect(() => CategoryDefSchema.parse(c)).not.toThrow();
    expect(new Set(t.categories.map((c) => c.key)).size).toBe(t.categories.length);
    if (t.languages.includes("co")) expect(t.categories.every((c) => c.labels.co)).toBe(true);
  });
});

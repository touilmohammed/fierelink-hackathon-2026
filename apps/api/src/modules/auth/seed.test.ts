import { describe, expect, it, vi } from "vitest";
import { checkCredentials, createMemoryAuthStore, DEMO_ADMIN, DEMO_ARTISAN, openSession, seedAccounts, sessionAccount } from "./store";

describe("comptes au démarrage", () => {
  it("démo : crée l'admin et les artisans de démo, sans doublon", async () => {
    const store = createMemoryAuthStore();
    await seedAccounts(store);
    await seedAccounts(store);
    expect(await checkCredentials(store, DEMO_ADMIN.email, DEMO_ADMIN.password)).toBeTruthy();
    expect((await store.listArtisans()).length).toBe(2);
  });

  it("ignore un ADMIN_EMAIL vide (copié depuis .env.example)", async () => {
    const store = createMemoryAuthStore();
    await seedAccounts(store, { adminEmail: "", adminPassword: "" });
    expect(await store.findByEmail("")).toBeUndefined();
    expect(await store.findByEmail(DEMO_ADMIN.email)).toBeTruthy();
  });

  it("production (SEED_DEMO=0) : crée le vrai admin et suspend les comptes de démo existants", async () => {
    const store = createMemoryAuthStore();
    await seedAccounts(store); // base déjà utilisée en démo
    const demoArtisan = (await store.findByEmail(DEMO_ARTISAN.email))!;
    const token = await openSession(store, demoArtisan.id);

    await seedAccounts(store, { adminEmail: " Comite@Example.org ", adminPassword: "un-mot-de-passe-solide", seedDemo: false });
    expect(await checkCredentials(store, "comite@example.org", "un-mot-de-passe-solide")).toBeTruthy();
    expect((await store.findByEmail(DEMO_ADMIN.email))!.status).toBe("suspended");
    expect((await store.findByEmail(DEMO_ARTISAN.email))!.status).toBe("suspended");
    expect(await sessionAccount(store, token)).toBeUndefined();
  });

  it("production sans ADMIN_EMAIL : aucun admin au mot de passe connu, avertissement", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const store = createMemoryAuthStore();
    await seedAccounts(store, { seedDemo: false });
    expect(await store.findByEmail(DEMO_ADMIN.email)).toBeUndefined();
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });

  it("production : un ADMIN_EMAIL de démo reste suspendu, avec un avertissement", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const store = createMemoryAuthStore();
    await seedAccounts(store);
    await seedAccounts(store, { adminEmail: DEMO_ADMIN.email, adminPassword: DEMO_ADMIN.password, seedDemo: false });
    expect((await store.findByEmail(DEMO_ADMIN.email))!.status).toBe("suspended");
    expect(warn.mock.calls.flat().join(" ")).toMatch(/compte de démo/);
    warn.mockRestore();
  });
});

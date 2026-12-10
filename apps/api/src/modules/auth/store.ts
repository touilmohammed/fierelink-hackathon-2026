/**
 * Comptes, sessions et formulaires, en mémoire (un seul processus), en attendant Supabase.
 * Mots de passe : scrypt avec sel aléatoire. Sessions : jeton aléatoire, seule son empreinte SHA-256 est gardée.
 */
import type { Account, AccountStatus, ArtisanForm, FormResponse, Role } from "@fierelink/shared";
import { createHash, randomBytes, randomUUID, scryptSync, timingSafeEqual } from "node:crypto";

export interface StoredAccount extends Account {
  passwordHash: string;
}

export interface AuthStore {
  accounts: Map<string, StoredAccount>;
  /** empreinte du jeton → session */
  sessions: Map<string, { accountId: string; expiresAt: number }>;
  forms: Map<string, ArtisanForm>;
  /** `${formId}:${artisanId}` → réponse */
  responses: Map<string, FormResponse>;
}

export const SESSION_TTL_MS = 12 * 60 * 60_000;

export function hashPassword(password: string): string {
  const salt = randomBytes(16);
  const hash = scryptSync(password, salt, 32);
  return `scrypt$${salt.toString("base64")}$${hash.toString("base64")}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [scheme, salt, hash] = stored.split("$");
  if (scheme !== "scrypt" || !salt || !hash) return false;
  const expected = Buffer.from(hash, "base64");
  const actual = scryptSync(password, Buffer.from(salt, "base64"), expected.length);
  return timingSafeEqual(actual, expected);
}

/** Empreinte de mot de passe factice : même coût de calcul quand l'e-mail est inconnu (pas d'énumération par le temps). */
const DUMMY_HASH = hashPassword(randomUUID());

export const tokenDigest = (token: string) => createHash("sha256").update(token).digest("base64url");

export function publicAccount(a: StoredAccount): Account {
  const { passwordHash: _hash, ...account } = a;
  return account;
}

export function findByEmail(store: AuthStore, email: string): StoredAccount | undefined {
  const wanted = email.trim().toLowerCase();
  return [...store.accounts.values()].find((a) => a.email === wanted);
}

/** Vérifie e-mail + mot de passe ; renvoie le compte ou undefined (sans dire lequel des deux est faux). */
export function checkCredentials(store: AuthStore, email: string, password: string): StoredAccount | undefined {
  const account = findByEmail(store, email);
  const ok = verifyPassword(password, account?.passwordHash ?? DUMMY_HASH);
  return ok && account ? account : undefined;
}

export function addAccount(
  store: AuthStore,
  data: { email: string; password: string; role: Role; status: AccountStatus; name: string } & Partial<Pick<Account, "business" | "craft" | "town" | "phone">>,
): StoredAccount {
  const { password, ...rest } = data;
  const account: StoredAccount = {
    ...rest,
    email: rest.email.trim().toLowerCase(),
    id: randomUUID(),
    createdAt: new Date().toISOString(),
    passwordHash: hashPassword(password),
  };
  store.accounts.set(account.id, account);
  return account;
}

export function openSession(store: AuthStore, accountId: string): string {
  const token = randomBytes(32).toString("base64url");
  const now = Date.now();
  for (const [k, s] of store.sessions) if (s.expiresAt <= now) store.sessions.delete(k);
  store.sessions.set(tokenDigest(token), { accountId, expiresAt: now + SESSION_TTL_MS });
  return token;
}

export function sessionAccount(store: AuthStore, token: string | undefined): StoredAccount | undefined {
  if (!token) return undefined;
  const key = tokenDigest(token);
  const session = store.sessions.get(key);
  if (!session) return undefined;
  if (session.expiresAt <= Date.now()) { store.sessions.delete(key); return undefined; }
  const account = store.accounts.get(session.accountId);
  if (!account || account.status === "suspended") { store.sessions.delete(key); return undefined; }
  return account;
}

export function closeSession(store: AuthStore, token: string | undefined): void {
  if (token) store.sessions.delete(tokenDigest(token));
}

/** Ferme toutes les sessions d'un compte (suspension). */
export function closeAccountSessions(store: AuthStore, accountId: string): void {
  for (const [k, s] of store.sessions) if (s.accountId === accountId) store.sessions.delete(k);
}

/** Identifiants de démonstration (documentés dans le README) : à remplacer par ADMIN_EMAIL / ADMIN_PASSWORD hors démo. */
export const DEMO_ADMIN = { email: "admin@fierelink.demo", password: "FiereLink2027" };
export const DEMO_ARTISAN = { email: "artisan@fierelink.demo", password: "Artisan2027" };

export function createAuthStore(opts: { adminEmail?: string; adminPassword?: string; seedDemo?: boolean } = {}): AuthStore {
  const store: AuthStore = { accounts: new Map(), sessions: new Map(), forms: new Map(), responses: new Map() };
  addAccount(store, {
    email: opts.adminEmail ?? DEMO_ADMIN.email,
    password: opts.adminPassword ?? DEMO_ADMIN.password,
    role: "admin",
    status: "active",
    name: "Comité de la foire",
  });
  if (opts.seedDemo ?? true) {
    addAccount(store, {
      ...DEMO_ARTISAN, role: "artisan", status: "active",
      name: "Anto Albertini", business: "Coutellerie du Venachese", craft: "Coutelier", town: "Vezzani", phone: "06 11 22 33 44",
    });
    addAccount(store, {
      email: "tourneur@fierelink.demo", password: randomUUID(), role: "artisan", status: "pending",
      name: "Marie Santoni", business: "Bois tourné de Noceta", craft: "Tourneuse sur bois", town: "Noceta", phone: "06 55 66 77 88",
    });
  }
  return store;
}

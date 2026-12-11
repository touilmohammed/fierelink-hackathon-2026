/**
 * Comptes, sessions et formulaires : un dépôt (AuthStore) avec deux implémentations,
 * en mémoire (tests, CI, démo hors ligne) ou dans Supabase (tables app_accounts, app_sessions,
 * artisan_forms, artisan_form_responses — voir supabase/migrations/20261211000000_prototype_api_store.sql).
 * Mots de passe : scrypt avec sel aléatoire. Sessions : jeton aléatoire, seule son empreinte SHA-256 est gardée.
 */
import type { Account, AccountStatus, ArtisanForm, FormResponse, Role } from "@fierelink/shared";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createHash, randomBytes, randomUUID, scryptSync, timingSafeEqual } from "node:crypto";
import { ok, okList } from "../../lib/supabase";

export interface StoredAccount extends Account {
  passwordHash: string;
  decidedAt?: string;
  decidedBy?: string;
}

export class AccountEmailTaken extends Error {}

function artisanStatusChanges(expected: AccountStatus, status: AccountStatus, actorId: string) {
  return expected === "pending"
    ? { status, decidedAt: new Date().toISOString(), decidedBy: actorId }
    : { status };
}

export type NewAccount = { email: string; password: string; role: Role; status: AccountStatus; name: string } & Partial<Pick<Account, "business" | "craft" | "town" | "phone">>;

export interface AuthStore {
  findByEmail(email: string): Promise<StoredAccount | undefined>;
  getAccount(id: string): Promise<StoredAccount | undefined>;
  listArtisans(): Promise<StoredAccount[]>;
  insertAccount(account: StoredAccount): Promise<void>;
  setStatus(id: string, status: AccountStatus): Promise<void>;
  compareArtisanStatus(id: string, expected: AccountStatus, status: AccountStatus, actorId: string): Promise<StoredAccount | undefined>;
  insertSession(tokenHash: string, accountId: string, expiresAt: number): Promise<void>;
  getSession(tokenHash: string): Promise<{ accountId: string; expiresAt: number } | undefined>;
  deleteSession(tokenHash: string): Promise<void>;
  deleteAccountSessions(accountId: string): Promise<void>;
  listForms(): Promise<ArtisanForm[]>;
  getForm(id: string): Promise<ArtisanForm | undefined>;
  insertForm(form: ArtisanForm): Promise<void>;
  listResponses(formId: string): Promise<FormResponse[]>;
  getResponse(formId: string, artisanId: string): Promise<FormResponse | undefined>;
  upsertResponse(response: FormResponse): Promise<void>;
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
  const { passwordHash: _hash, decidedAt: _decidedAt, decidedBy: _decidedBy, ...account } = a;
  return account;
}

/** Vérifie e-mail + mot de passe ; renvoie le compte ou undefined (sans dire lequel des deux est faux). */
export async function checkCredentials(store: AuthStore, email: string, password: string): Promise<StoredAccount | undefined> {
  const account = await store.findByEmail(email);
  const valid = verifyPassword(password, account?.passwordHash ?? DUMMY_HASH);
  return valid && account ? account : undefined;
}

export async function addAccount(store: AuthStore, data: NewAccount): Promise<StoredAccount> {
  const { password, ...rest } = data;
  const account: StoredAccount = {
    ...rest,
    email: rest.email.trim().toLowerCase(),
    id: randomUUID(),
    createdAt: new Date().toISOString(),
    passwordHash: hashPassword(password),
  };
  await store.insertAccount(account);
  return account;
}

export async function openSession(store: AuthStore, accountId: string): Promise<string> {
  const token = randomBytes(32).toString("base64url");
  await store.insertSession(tokenDigest(token), accountId, Date.now() + SESSION_TTL_MS);
  return token;
}

export async function sessionAccount(store: AuthStore, token: string | undefined): Promise<StoredAccount | undefined> {
  if (!token) return undefined;
  const key = tokenDigest(token);
  const session = await store.getSession(key);
  if (!session) return undefined;
  if (session.expiresAt <= Date.now()) { await store.deleteSession(key); return undefined; }
  const account = await store.getAccount(session.accountId);
  if (!account || account.status === "suspended") { await store.deleteSession(key); return undefined; }
  return account;
}

export async function closeSession(store: AuthStore, token: string | undefined): Promise<void> {
  if (token) await store.deleteSession(tokenDigest(token));
}

/** Identifiants de démonstration (documentés dans le README) : à remplacer par ADMIN_EMAIL / ADMIN_PASSWORD hors démo. */
export const DEMO_ADMIN = { email: "admin@fierelink.demo", password: "FiereLink2027" };
export const DEMO_ARTISAN = { email: "artisan@fierelink.demo", password: "Artisan2027" };

/**
 * Crée le compte admin s'il n'existe pas (et, pour la démo, deux artisans). Sans effet sur une base déjà remplie :
 * un mot de passe admin changé ensuite n'est pas écrasé.
 */
const DEMO_EMAILS = [DEMO_ADMIN.email, DEMO_ARTISAN.email, "tourneur@fierelink.demo"];

/**
 * Comptes au démarrage (idempotent).
 * - Démo (par défaut) : admin et artisans de démo aux mots de passe connus, pour le prototype.
 * - Production (SEED_DEMO=0) : seul l'admin ADMIN_EMAIL / ADMIN_PASSWORD est créé, et les comptes de
 *   démo déjà présents dans la base sont suspendus (connexion refusée, sessions fermées).
 */
export async function seedAccounts(store: AuthStore, opts: { adminEmail?: string; adminPassword?: string; seedDemo?: boolean } = {}): Promise<void> {
  const seedDemo = opts.seedDemo ?? true;
  const email = opts.adminEmail?.trim().toLowerCase() || "";
  const password = opts.adminPassword || "";
  if (email && password) {
    if (!seedDemo && DEMO_EMAILS.includes(email)) {
      console.warn(`[comptes] ADMIN_EMAIL=${email} est un compte de démo (mot de passe public) : il reste suspendu. Choisissez une autre adresse.`);
    }
    if (!(await store.findByEmail(email))) {
      await addAccount(store, { email, password, role: "admin", status: "active", name: "Comité de la foire" });
    }
  } else if (!seedDemo) {
    console.warn("[comptes] SEED_DEMO=0 sans ADMIN_EMAIL / ADMIN_PASSWORD : aucun compte admin n'est créé.");
  }

  if (!seedDemo) {
    for (const demoEmail of DEMO_EMAILS) {
      const demo = await store.findByEmail(demoEmail);
      if (demo && demo.status !== "suspended") {
        await store.setStatus(demo.id, "suspended");
        await store.deleteAccountSessions(demo.id);
      }
    }
    return;
  }

  if (!(await store.findByEmail(DEMO_ADMIN.email))) {
    await addAccount(store, { ...DEMO_ADMIN, role: "admin", status: "active", name: "Comité de la foire" });
  }
  if (!(await store.findByEmail(DEMO_ARTISAN.email))) {
    await addAccount(store, {
      ...DEMO_ARTISAN, role: "artisan", status: "active",
      name: "Anto Albertini", business: "Coutellerie du Venachese", craft: "Coutelier", town: "Vezzani", phone: "06 11 22 33 44",
    });
  }
  if (!(await store.findByEmail("tourneur@fierelink.demo"))) {
    await addAccount(store, {
      email: "tourneur@fierelink.demo", password: randomUUID(), role: "artisan", status: "pending",
      name: "Marie Santoni", business: "Bois tourné de Noceta", craft: "Tourneuse sur bois", town: "Noceta", phone: "06 55 66 77 88",
    });
  }
}

// ---------- En mémoire ----------

export function createMemoryAuthStore(): AuthStore {
  const accounts = new Map<string, StoredAccount>();
  const sessions = new Map<string, { accountId: string; expiresAt: number }>();
  const forms = new Map<string, ArtisanForm>();
  const responses = new Map<string, FormResponse>();
  return {
    findByEmail: async (email) => [...accounts.values()].find((a) => a.email === email.trim().toLowerCase()),
    getAccount: async (id) => accounts.get(id),
    listArtisans: async () => [...accounts.values()].filter((a) => a.role === "artisan").sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    insertAccount: async (a) => {
      if ([...accounts.values()].some((account) => account.email === a.email)) throw new AccountEmailTaken();
      accounts.set(a.id, a);
    },
    setStatus: async (id, status) => { const a = accounts.get(id); if (a) a.status = status; },
    compareArtisanStatus: async (id, expected, status, actorId) => {
      const current = accounts.get(id);
      if (current?.role !== "artisan" || current.status !== expected) return undefined;
      const account = { ...current, ...artisanStatusChanges(expected, status, actorId) };
      accounts.set(id, account);
      return account;
    },
    insertSession: async (hash, accountId, expiresAt) => {
      const now = Date.now();
      for (const [k, s] of sessions) if (s.expiresAt <= now) sessions.delete(k);
      sessions.set(hash, { accountId, expiresAt });
    },
    getSession: async (hash) => sessions.get(hash),
    deleteSession: async (hash) => { sessions.delete(hash); },
    deleteAccountSessions: async (accountId) => { for (const [k, s] of sessions) if (s.accountId === accountId) sessions.delete(k); },
    listForms: async () => [...forms.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    getForm: async (id) => forms.get(id),
    insertForm: async (f) => { forms.set(f.id, f); },
    listResponses: async (formId) => [...responses.values()].filter((r) => r.formId === formId),
    getResponse: async (formId, artisanId) => responses.get(`${formId}:${artisanId}`),
    upsertResponse: async (r) => { responses.set(`${r.formId}:${r.artisanId}`, r); },
  };
}

// ---------- Supabase ----------

interface AccountRow {
  id: string; email: string; role: Role; status: AccountStatus; name: string;
  business: string | null; craft: string | null; town: string | null; phone: string | null;
  password_hash: string; created_at: string;
  decided_at?: string | null; decided_by?: string | null;
}
const fromAccountRow = (r: AccountRow): StoredAccount => ({
  id: r.id, email: r.email, role: r.role, status: r.status, name: r.name,
  ...(r.business ? { business: r.business } : {}), ...(r.craft ? { craft: r.craft } : {}),
  ...(r.town ? { town: r.town } : {}), ...(r.phone ? { phone: r.phone } : {}),
  passwordHash: r.password_hash, createdAt: new Date(r.created_at).toISOString(),
  ...(r.decided_at && r.decided_by ? { decidedAt: r.decided_at, decidedBy: r.decided_by } : {}),
});
interface FormRow { id: string; title: string; message: string; fields: ArtisanForm["fields"]; recipient_ids: string[]; created_at: string }
const fromFormRow = (r: FormRow): ArtisanForm => ({
  id: r.id, title: r.title, message: r.message, fields: r.fields, recipientIds: r.recipient_ids, createdAt: new Date(r.created_at).toISOString(),
});
interface ResponseRow { form_id: string; artisan_id: string; answers: Record<string, string>; submitted_at: string }
const fromResponseRow = (r: ResponseRow): FormResponse => ({
  formId: r.form_id, artisanId: r.artisan_id, answers: r.answers, submittedAt: new Date(r.submitted_at).toISOString(),
});

export function createSupabaseAuthStore(db: SupabaseClient): AuthStore {
  return {
    findByEmail: async (email) => {
      const row = ok(await db.from("app_accounts").select("*").eq("email", email.trim().toLowerCase()).maybeSingle<AccountRow>());
      return row ? fromAccountRow(row) : undefined;
    },
    getAccount: async (id) => {
      const row = ok(await db.from("app_accounts").select("*").eq("id", id).maybeSingle<AccountRow>());
      return row ? fromAccountRow(row) : undefined;
    },
    listArtisans: async () =>
      okList(await db.from("app_accounts").select("*").eq("role", "artisan").order("created_at", { ascending: false }).returns<AccountRow[]>()).map(fromAccountRow),
    insertAccount: async (a) => {
      const result = await db.from("app_accounts").insert({
        id: a.id, email: a.email, role: a.role, status: a.status, name: a.name,
        business: a.business ?? null, craft: a.craft ?? null, town: a.town ?? null, phone: a.phone ?? null,
        password_hash: a.passwordHash, created_at: a.createdAt,
      });
      if (result.error?.code === "23505") throw new AccountEmailTaken();
      ok(result);
    },
    setStatus: async (id, status) => { ok(await db.from("app_accounts").update({ status }).eq("id", id)); },
    compareArtisanStatus: async (id, expected, status, actorId) => {
      const changes = artisanStatusChanges(expected, status, actorId);
      const row = ok(await db.from("app_accounts")
        .update({ status, ...(changes.decidedAt ? { decided_at: changes.decidedAt, decided_by: changes.decidedBy } : {}) })
        .eq("id", id).eq("role", "artisan").eq("status", expected).select("*").maybeSingle<AccountRow>());
      return row ? fromAccountRow(row) : undefined;
    },
    insertSession: async (hash, accountId, expiresAt) => {
      ok(await db.from("app_sessions").delete().lt("expires_at", new Date().toISOString()));
      ok(await db.from("app_sessions").insert({ token_hash: hash, account_id: accountId, expires_at: new Date(expiresAt).toISOString() }));
    },
    getSession: async (hash) => {
      const row = ok(await db.from("app_sessions").select("account_id, expires_at").eq("token_hash", hash).maybeSingle<{ account_id: string; expires_at: string }>());
      return row ? { accountId: row.account_id, expiresAt: Date.parse(row.expires_at) } : undefined;
    },
    deleteSession: async (hash) => { ok(await db.from("app_sessions").delete().eq("token_hash", hash)); },
    deleteAccountSessions: async (accountId) => { ok(await db.from("app_sessions").delete().eq("account_id", accountId)); },
    listForms: async () => okList(await db.from("artisan_forms").select("*").order("created_at", { ascending: false }).returns<FormRow[]>()).map(fromFormRow),
    getForm: async (id) => {
      const row = ok(await db.from("artisan_forms").select("*").eq("id", id).maybeSingle<FormRow>());
      return row ? fromFormRow(row) : undefined;
    },
    insertForm: async (f) => {
      ok(await db.from("artisan_forms").insert({ id: f.id, title: f.title, message: f.message, fields: f.fields, recipient_ids: f.recipientIds, created_at: f.createdAt }));
    },
    listResponses: async (formId) => okList(await db.from("artisan_form_responses").select("*").eq("form_id", formId).returns<ResponseRow[]>()).map(fromResponseRow),
    getResponse: async (formId, artisanId) => {
      const row = ok(await db.from("artisan_form_responses").select("*").eq("form_id", formId).eq("artisan_id", artisanId).maybeSingle<ResponseRow>());
      return row ? fromResponseRow(row) : undefined;
    },
    upsertResponse: async (r) => {
      ok(await db.from("artisan_form_responses").upsert({ form_id: r.formId, artisan_id: r.artisanId, answers: r.answers, submitted_at: r.submittedAt }));
    },
  };
}

/**
 * Connexion (admin, artisan), création de compte artisan, validation des artisans
 * et formulaires admin → artisans. Monté sur /api dans apps/api/src/app.ts.
 *
 * Session : cookie HttpOnly SameSite=Strict (illisible par le JavaScript de la page,
 * jamais envoyé par un autre site, ce qui protège aussi les envois POST/PATCH).
 */
import {
  ArtisanSignupInputSchema,
  CreateFormInputSchema,
  FormAnswersInputSchema,
  LoginInputSchema,
  SetAccountStatusInputSchema,
  type ArtisanFormWithResponses,
  type ArtisanInboxItem,
  type Role,
} from "@fierelink/shared";
import { randomUUID } from "node:crypto";
import { Router, type Request, type RequestHandler, type Response } from "express";
import { rateLimit } from "../../lib/security";
import {
  SESSION_TTL_MS,
  addAccount,
  checkCredentials,
  closeAccountSessions,
  closeSession,
  findByEmail,
  openSession,
  publicAccount,
  sessionAccount,
  type AuthStore,
  type StoredAccount,
} from "./store";

export const SESSION_COOKIE = "fl_session";

export function readCookie(req: Request, name: string): string | undefined {
  for (const part of (req.get("cookie") ?? "").split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === name) return decodeURIComponent(v.join("="));
  }
  return undefined;
}

function setSessionCookie(req: Request, res: Response, token: string) {
  const secure = req.secure ? "; Secure" : "";
  res.setHeader("Set-Cookie", `${SESSION_COOKIE}=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${SESSION_TTL_MS / 1000}${secure}`);
}
const clearSessionCookie = (res: Response) =>
  res.setHeader("Set-Cookie", `${SESSION_COOKIE}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0`);

/**
 * Réservé à un rôle. 401 sans session valide, 403 pour un autre rôle ou un compte pas encore validé.
 * Le compte connecté est disponible dans res.locals.account.
 */
export function requireRole(store: AuthStore, role: Role, { activeOnly = true } = {}): RequestHandler {
  return (req, res, next) => {
    const account = sessionAccount(store, readCookie(req, SESSION_COOKIE));
    if (!account) return void res.status(401).json({ error: "login_required" });
    if (account.role !== role) return void res.status(403).json({ error: "forbidden" });
    if (activeOnly && account.status !== "active") return void res.status(403).json({ error: "account_pending" });
    res.locals.account = account;
    next();
  };
}

export interface AuthRouterOptions {
  limits?: { logins?: number; signups?: number };
}

export function authRouter(store: AuthStore, opts: AuthRouterOptions = {}): Router {
  const r = Router();
  const admin = requireRole(store, "admin");
  const artisan = requireRole(store, "artisan");
  // 10 essais de connexion par IP et par 10 minutes : contre l'essai systématique des mots de passe.
  const loginLimit = rateLimit({ windowMs: 10 * 60_000, max: opts.limits?.logins ?? 10 });
  const signupLimit = rateLimit({ windowMs: 10 * 60_000, max: opts.limits?.signups ?? 10 });

  // ---------- Session ----------

  r.post("/auth/login", loginLimit, (req, res) => {
    const { email, password } = LoginInputSchema.parse(req.body);
    const account = checkCredentials(store, email, password);
    if (!account) return void res.status(401).json({ error: "invalid_credentials" });
    if (account.status === "suspended") return void res.status(403).json({ error: "account_suspended" });
    setSessionCookie(req, res, openSession(store, account.id));
    res.json({ account: publicAccount(account) });
  });

  r.post("/auth/logout", (req, res) => {
    closeSession(store, readCookie(req, SESSION_COOKIE));
    clearSessionCookie(res);
    res.status(204).end();
  });

  r.get("/auth/me", (req, res) => {
    const account = sessionAccount(store, readCookie(req, SESSION_COOKIE));
    if (!account) return void res.status(401).json({ error: "login_required" });
    res.json({ account: publicAccount(account) });
  });

  /** L'artisan crée son compte : en attente jusqu'à validation par un admin. Il est connecté tout de suite pour voir où en est sa demande. */
  r.post("/auth/signup", signupLimit, (req, res) => {
    const input = ArtisanSignupInputSchema.parse(req.body);
    if (findByEmail(store, input.email)) return void res.status(409).json({ error: "email_taken" });
    const account = addAccount(store, { ...input, role: "artisan", status: "pending" });
    setSessionCookie(req, res, openSession(store, account.id));
    res.status(201).json({ account: publicAccount(account) });
  });

  // ---------- Admin : artisans ----------

  r.get("/admin/artisans", admin, (_req, res) => {
    const artisans = [...store.accounts.values()]
      .filter((a) => a.role === "artisan")
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map(publicAccount);
    res.json({ artisans });
  });

  r.patch("/admin/artisans/:id", admin, (req, res) => {
    const { status } = SetAccountStatusInputSchema.parse(req.body);
    const target = store.accounts.get(String(req.params.id));
    if (!target || target.role !== "artisan") return void res.status(404).json({ error: "not_found" });
    target.status = status;
    if (status === "suspended") closeAccountSessions(store, target.id);
    res.json({ account: publicAccount(target) });
  });

  // ---------- Admin : formulaires ----------

  const withResponses = (formId: string): ArtisanFormWithResponses => {
    const form = store.forms.get(formId)!;
    const recipients = form.recipientIds
      .map((id) => store.accounts.get(id))
      .filter((a): a is StoredAccount => !!a)
      .map(({ id, name, business, email }) => ({ id, name, business, email }));
    const responses = [...store.responses.values()].filter((x) => x.formId === formId);
    return { ...form, recipients, responses };
  };

  r.get("/admin/forms", admin, (_req, res) => {
    const forms = [...store.forms.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map((f) => withResponses(f.id));
    res.json({ forms });
  });

  r.post("/admin/forms", admin, (req, res) => {
    const input = CreateFormInputSchema.parse(req.body);
    const recipientIds = [...new Set(input.recipientIds)];
    const unknown = recipientIds.filter((id) => store.accounts.get(id)?.role !== "artisan" || store.accounts.get(id)?.status !== "active");
    if (unknown.length) return void res.status(400).json({ error: "invalid_recipients", ids: unknown });
    const id = randomUUID();
    store.forms.set(id, {
      id,
      title: input.title,
      message: input.message,
      fields: input.fields.map((f) => ({ ...f, id: randomUUID() })),
      recipientIds,
      createdAt: new Date().toISOString(),
    });
    res.status(201).json({ form: withResponses(id) });
  });

  // ---------- Artisan : formulaires reçus ----------

  r.get("/artisan/forms", artisan, (_req, res) => {
    const me = res.locals.account as StoredAccount;
    const forms: ArtisanInboxItem[] = [...store.forms.values()]
      .filter((f) => f.recipientIds.includes(me.id))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map(({ recipientIds: _others, ...f }) => ({ ...f, recipientIds: [me.id], response: store.responses.get(`${f.id}:${me.id}`) }));
    res.json({ forms });
  });

  r.put("/artisan/forms/:id/response", artisan, (req, res) => {
    const me = res.locals.account as StoredAccount;
    const form = store.forms.get(String(req.params.id));
    if (!form || !form.recipientIds.includes(me.id)) return void res.status(404).json({ error: "not_found" });
    const { answers } = FormAnswersInputSchema.parse(req.body);
    const known = new Set(form.fields.map((f) => f.id));
    const clean = Object.fromEntries(Object.entries(answers).filter(([k]) => known.has(k)).map(([k, v]) => [k, v.trim()]));
    const response = { formId: form.id, artisanId: me.id, answers: clean, submittedAt: new Date().toISOString() };
    store.responses.set(`${form.id}:${me.id}`, response);
    res.json({ response });
  });

  return r;
}

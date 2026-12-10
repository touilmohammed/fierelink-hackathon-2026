/**
 * Client Supabase côté serveur (clé service_role : jamais envoyée au navigateur).
 * Sans SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY, l'API garde tout en mémoire (tests, CI, démo hors ligne).
 * STORAGE=memory force la mémoire même si le .env contient les clés (tests e2e : ne jamais toucher la vraie base).
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export function supabaseFromEnv(env: NodeJS.ProcessEnv = process.env): SupabaseClient | null {
  if (env.STORAGE === "memory") return null;
  const url = env.SUPABASE_URL?.trim();
  const key = env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

/** Résultat d'une requête Supabase : la donnée, ou une erreur explicite. */
export function ok<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(`Supabase : ${res.error.message}`);
  return res.data;
}

/** Liste renvoyée par Supabase (vide plutôt que null). */
export function okList<T>(res: { data: T[] | null; error: { message: string } | null }): T[] {
  return ok(res) ?? [];
}

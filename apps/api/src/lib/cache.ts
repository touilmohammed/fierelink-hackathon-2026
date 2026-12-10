/**
 * Cache des réponses d'APIs externes. Il protège la démo d'une API lente ou en panne
 * et respecte les quotas (Nominatim, Overpass).
 * MemoryCache pour le dev et les tests ; une implémentation adossée à la table
 * Supabase `api_cache` prendra le relais en production (même interface).
 */
export interface Cache {
  get<T>(key: string): Promise<T | undefined>;
  set<T>(key: string, value: T, ttlSec: number): Promise<void>;
}

export class MemoryCache implements Cache {
  private store = new Map<string, { value: unknown; expiresAt: number }>();

  /** Toutes les entrées encore valides (utilisé pour enregistrer l'instantané de démo). */
  entries(): Record<string, unknown> {
    const now = Date.now();
    return Object.fromEntries([...this.store].filter(([, v]) => v.expiresAt >= now).map(([k, v]) => [k, v.value]));
  }

  async get<T>(key: string): Promise<T | undefined> {
    const hit = this.store.get(key);
    if (!hit) return undefined;
    if (hit.expiresAt < Date.now()) {
      this.store.delete(key);
      return undefined;
    }
    return hit.value as T;
  }

  async set<T>(key: string, value: T, ttlSec: number): Promise<void> {
    this.store.set(key, { value, expiresAt: Date.now() + ttlSec * 1000 });
  }
}

/**
 * Dernier recours si une API externe est en panne : instantané des réponses pour les foires
 * de démo (apps/api/data/demo-snapshot.json, régénéré par `npm run snapshot:demo`).
 * Parade au risque « dépendance aux APIs externes en démo » du PRD.
 */
let fallback: Record<string, unknown> = {};
export function setFallbackSnapshot(snapshot: Record<string, unknown>) {
  fallback = snapshot;
}

const refreshing = new Set<string>();

export interface CachedOptions {
  /**
   * Données stables (lieux, équipements) : sert l'instantané tout de suite s'il existe,
   * et rafraîchit en arrière-plan. Overpass peut mettre plus de 20 s à répondre : la démo n'attend pas.
   */
  snapshotFirst?: boolean;
}

/** Renvoie la valeur en cache, sinon la calcule puis la stocke ; en cas d'échec, sert l'instantané s'il existe. */
export async function cached<T>(cache: Cache, key: string, ttlSec: number, fn: () => Promise<T>, opts: CachedOptions = {}): Promise<T> {
  const hit = await cache.get<T>(key);
  if (hit !== undefined) return hit;
  if (opts.snapshotFirst && key in fallback) {
    if (!refreshing.has(key)) {
      refreshing.add(key);
      fn()
        .then((value) => cache.set(key, value, ttlSec))
        .catch(() => console.warn(`[cache] rafraîchissement impossible pour ${key}, instantané conservé`))
        .finally(() => refreshing.delete(key));
    }
    return fallback[key] as T;
  }
  try {
    const value = await fn();
    await cache.set(key, value, ttlSec);
    return value;
  } catch (e) {
    if (key in fallback) {
      console.warn(`[cache] API indisponible, instantané servi pour ${key}`);
      return fallback[key] as T;
    }
    throw e;
  }
}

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

/** Renvoie la valeur en cache, sinon la calcule puis la stocke. */
export async function cached<T>(cache: Cache, key: string, ttlSec: number, fn: () => Promise<T>): Promise<T> {
  const hit = await cache.get<T>(key);
  if (hit !== undefined) return hit;
  const value = await fn();
  await cache.set(key, value, ttlSec);
  return value;
}

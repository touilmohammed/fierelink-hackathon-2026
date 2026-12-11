/**
 * Données modifiables de la foire (stands, zones, photo du plan, programme).
 * Source de vérité : l'API (/api/fairs/:demo/plan, stockée dans Supabase quand elle est branchée).
 * Le stockage local du navigateur sert de cache hors ligne : le plan reste affiché sans réseau,
 * et les modifications de l'organisateur faites hors ligne partent dès le retour du réseau.
 * Entre onglets d'un même navigateur, l'évènement "storage" garde la mise à jour instantanée.
 */
import { FESTA_FAIR_KEY, type PlanOverlay, type ProgramItem, type Stand, type Zone } from "@fierelink/shared";
import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "./api";

export interface FairData {
  stands: Stand[];
  zones: Zone[];
  overlays: PlanOverlay[];
  program: ProgramItem[];
}

/** local : rien de partagé (API absente) ; saved : à jour avec le serveur ; pending : en attente d'envoi. */
export type SyncState = "local" | "saving" | "saved" | "pending";

/** Clé de stockage historique de la Festa di u Legnu ; les foires créées ont chacune la leur. */
const FESTA_STORAGE_KEY = "fierelink:demo:v1";
const storageKey = (fairKey: string) => (fairKey === FESTA_FAIR_KEY ? FESTA_STORAGE_KEY : `fierelink:fair:${fairKey}:v1`);

const SEND_DELAY_MS = 800; // regroupe les glisser-déposer en un seul envoi
const REFRESH_MS = 30_000; // les visiteurs relisent le plan toutes les 30 s (et au retour sur l'onglet)

function load(KEY: string): FairData | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as FairData) : null;
  } catch {
    return null;
  }
}

function save(KEY: string, data: FairData): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
    return true;
  } catch {
    return false; // quota dépassé (photo trop lourde) : on garde en mémoire seulement
  }
}

/** Modifications pas encore reçues par le serveur (survit à un rechargement hors ligne). */
const pending = {
  get: (KEY: string) => { try { return localStorage.getItem(`${KEY}:pending`) === "1"; } catch { return false; } },
  set: (KEY: string, on: boolean) => {
    try { if (on) localStorage.setItem(`${KEY}:pending`, "1"); else localStorage.removeItem(`${KEY}:pending`); } catch { /* navigation privée */ }
  },
};

/** Date (updatedAt) de la version serveur déjà connue sur cet appareil : on n'applique que plus récent. */
const known = {
  get: (KEY: string) => { try { return localStorage.getItem(`${KEY}:at`) ?? ""; } catch { return ""; } },
  set: (KEY: string, at: string | null) => {
    try { if (at) localStorage.setItem(`${KEY}:at`, at); else localStorage.removeItem(`${KEY}:at`); } catch { /* navigation privée */ }
  },
};

const upsert = <T extends { id: string }>(list: T[], item: T) =>
  list.some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? item : x)) : [...list, item];

export function useFairData(initial: () => FairData, fairKey: string = FESTA_FAIR_KEY) {
  const KEY = storageKey(fairKey);
  // Données enregistrées avant l'ajout du programme : on complète avec le programme de départ.
  const complete = useCallback((d: FairData) => ({ ...d, program: d.program ?? initial().program }), [initial]);
  const [data, setData] = useState<FairData>(() => {
    const saved = load(KEY);
    return saved ? complete(saved) : initial();
  });
  const [saveFailed, setSaveFailed] = useState(false);
  const [sync, setSync] = useState<SyncState>(() => (pending.get(KEY) ? "pending" : "local"));
  const latest = useRef(data);
  const dirty = useRef(pending.get(KEY));
  const timer = useRef<number | undefined>(undefined);

  const apply = useCallback((d: FairData) => {
    latest.current = d;
    setData(d);
  }, []);

  /** Envoie la dernière version au serveur (réservé à l'admin : l'API refuse les autres). */
  const push = useCallback(async () => {
    window.clearTimeout(timer.current);
    if (!dirty.current) return;
    const sent = latest.current;
    setSync("saving");
    try {
      const { updatedAt } = await api.putFairPlan(fairKey, sent);
      known.set(KEY, updatedAt);
      if (latest.current === sent) {
        dirty.current = false;
        pending.set(KEY, false);
        setSync("saved");
      }
    } catch {
      setSync("pending"); // hors ligne ou session expirée : on réessaiera
    }
  }, []);

  /** Relit le plan partagé ; des modifications locales non envoyées passent d'abord. */
  const pull = useCallback(async () => {
    if (dirty.current) return push();
    try {
      const plan = await api.fairPlan(fairKey);
      if (dirty.current) return;
      const seen = known.get(KEY);
      if (plan) {
        // Réponse plus ancienne que ce qu'un autre onglet vient d'envoyer : on l'ignore.
        if (seen && plan.updatedAt <= seen) return setSync("saved");
        const next = complete(plan.data as FairData);
        known.set(KEY, plan.updatedAt);
        save(KEY, next);
        apply(next);
      } else if (seen) {
        // Le serveur avait un plan et n'en a plus : l'organisateur a tout remis à zéro.
        known.set(KEY, null);
        localStorage.removeItem(KEY);
        apply(initial());
      }
      setSync("saved");
    } catch {
      /* API injoignable : on garde le cache local */
    }
  }, [complete, initial, apply, push]);

  useEffect(() => {
    void pull();
    const onVisible = () => { if (document.visibilityState === "visible") void pull(); };
    const onOnline = () => void pull();
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY) apply(e.newValue ? complete(JSON.parse(e.newValue) as FairData) : initial());
    };
    const every = window.setInterval(() => { if (document.visibilityState === "visible") void pull(); }, REFRESH_MS);
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("online", onOnline);
    window.addEventListener("storage", onStorage);
    return () => {
      window.clearInterval(every);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("storage", onStorage);
    };
  }, [pull, apply, complete, initial]);

  const commit = useCallback((fn: (d: FairData) => FairData) => {
    const next = fn(latest.current);
    apply(next);
    setSaveFailed(!save(KEY, next));
    dirty.current = true;
    pending.set(KEY, true);
    setSync("saving"); // "pending" seulement si l'envoi échoue (évite un message à chaque glisser)
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => void push(), SEND_DELAY_MS);
  }, [apply, push]);

  return {
    data,
    saveFailed,
    sync,
    upsertStand: (s: Stand) => commit((d) => ({ ...d, stands: upsert(d.stands, s) })),
    removeStand: (id: string) => commit((d) => ({ ...d, stands: d.stands.filter((s) => s.id !== id) })),
    upsertZone: (z: Zone) => commit((d) => ({ ...d, zones: upsert(d.zones, z) })),
    removeZone: (id: string) => commit((d) => ({ ...d, zones: d.zones.filter((z) => z.id !== id) })),
    /** Une seule photo de plan par site. */
    setOverlay: (siteId: string, overlay: PlanOverlay | null) =>
      commit((d) => ({ ...d, overlays: [...d.overlays.filter((o) => o.siteId !== siteId), ...(overlay ? [overlay] : [])] })),
    upsertProgram: (p: ProgramItem) => commit((d) => ({ ...d, program: upsert(d.program, p) })),
    removeProgram: (id: string) => commit((d) => ({ ...d, program: d.program.filter((p) => p.id !== id) })),
    reset: () => {
      window.clearTimeout(timer.current);
      dirty.current = false;
      pending.set(KEY, false);
      known.set(KEY, null);
      localStorage.removeItem(KEY);
      apply(initial());
      api.resetFairPlan(fairKey).then(() => setSync("saved"), () => setSync("local"));
    },
  };
}

/** Réduit une photo (souvent 4000 px) à une taille raisonnable avant stockage / envoi. */
export async function downscaleImage(file: File, maxSide = 1600): Promise<{ dataUrl: string; width: number; height: number }> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return { dataUrl: canvas.toDataURL("image/jpeg", 0.8), width: canvas.width, height: canvas.height };
}

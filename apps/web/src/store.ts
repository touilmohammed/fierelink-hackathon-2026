/**
 * Données modifiables de la foire (stands, zones, photo du plan).
 * Prototype : stockage local du navigateur, synchronisé entre onglets (évènement "storage"),
 * ce qui permet de montrer en démo la mise à jour du plan visiteur pendant que l'organisateur édite.
 * À remplacer par les routes /api/fairs/:id/... + Supabase Realtime (même interface).
 */
import type { PlanOverlay, ProgramItem, Stand, Zone } from "@fierelink/shared";
import { useCallback, useEffect, useState } from "react";

export interface FairData {
  stands: Stand[];
  zones: Zone[];
  overlays: PlanOverlay[];
  program: ProgramItem[];
}

/** Clé de stockage par foire de démo (la Festa garde la clé d'origine : rien n'est perdu). */
export const storageKey = (demo: string) => (demo === "festa" ? "fierelink:demo:v1" : `fierelink:demo:${demo}:v1`);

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

const upsert = <T extends { id: string }>(list: T[], item: T) =>
  list.some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? item : x)) : [...list, item];

export function useFairData(initial: () => FairData, KEY = storageKey("festa")) {
  // Données enregistrées avant l'ajout du programme : on complète avec le programme de départ.
  const [data, setData] = useState<FairData>(() => {
    const saved = load(KEY);
    return saved ? { ...saved, program: saved.program ?? initial().program } : initial();
  });
  const [saveFailed, setSaveFailed] = useState(false);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY) setData(e.newValue ? (JSON.parse(e.newValue) as FairData) : initial());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [initial, KEY]);

  const commit = useCallback((fn: (d: FairData) => FairData) => {
    setData((prev) => {
      const next = fn(prev);
      setSaveFailed(!save(KEY, next));
      return next;
    });
  }, []);

  return {
    data,
    saveFailed,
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
      localStorage.removeItem(KEY);
      setData(initial());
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

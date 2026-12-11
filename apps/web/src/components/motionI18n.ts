/** Noms accessibles des boussoles (logo et bandeau), en français, corse, anglais et italien. */
import type { Lang } from "@fierelink/shared";

export const MOTION_TEXT: Record<Lang, { home: (fair: string) => string; compass: string }> = {
  fr: { home: (fair) => `FiereLink, ${fair} : revenir au plan`, compass: "Boussole : faire un tour" },
  co: { home: (fair) => `FiereLink, ${fair} : vultà à u pianu`, compass: "Bussula : fà un giru" },
  en: { home: (fair) => `FiereLink, ${fair}: back to the map`, compass: "Compass: spin it" },
  it: { home: (fair) => `FiereLink, ${fair}: torna alla mappa`, compass: "Bussola: falla girare" },
};

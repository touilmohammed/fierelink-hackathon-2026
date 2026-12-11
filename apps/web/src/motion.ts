/**
 * Mouvement de l'interface visiteur : préférences et petits outils partagés.
 * Toutes les durées et courbes viennent des jetons CSS (tokens.css, --motion-*).
 */
import { useCallback, useState, type AnimationEvent } from "react";

/** Vrai si la personne a demandé de réduire les animations (réglage du système). */
export const prefersReducedMotion = () =>
  typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Valeur brute d'un jeton CSS (ex. --motion-ease), lue sur :root. */
export const cssToken = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

/** Durée d'un jeton CSS (« 150ms », « 0.6s ») en millisecondes, lue sur :root. */
export function motionToken(name: string): number {
  const raw = cssToken(name);
  const n = parseFloat(raw);
  return Number.isFinite(n) ? (raw.endsWith("ms") ? n : n * 1000) : 0;
}

/**
 * Tour de boussole : `spin()` lance une rotation de 360° (classe CSS, data-spin) ;
 * avec « réduire les animations », pas de rotation : l'aiguille change de cap d'un coup (quart de tour).
 */
export function useSpin() {
  const [spinning, setSpinning] = useState(false);
  const [heading, setHeading] = useState(0);
  const spin = useCallback(() => {
    if (prefersReducedMotion()) setHeading((h) => (h + 90) % 360);
    else setSpinning(true);
  }, []);
  const onAnimationEnd = useCallback((event: AnimationEvent) => {
    if (event.animationName === "fl-spin") setSpinning(false);
  }, []);
  return { spinning, heading, spin, onAnimationEnd };
}

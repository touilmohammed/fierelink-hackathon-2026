/**
 * Tracé d'exploration : un chemin pointillé courbe dans chaque marge latérale (terre cuite à gauche,
 * olive à droite), parcouru par trois points en un cycle lent (jeton --route-cycle).
 *
 * - Décor seulement : aria-hidden, pointer-events: none, sous le contenu (main, positionné, vient après), jamais sur la carte.
 * - Dessiné uniquement dans les marges vides, à côté de la colonne de contenu : aucun texte ne passe
 *   dessus, donc les contrastes du texte (7:1 et plus) ne changent pas. Masqué quand les marges sont trop étroites.
 * - Points en HTML animés en transform seulement (Web Animations API, composité), en pause quand l'onglet est caché ;
 *   avec « réduire les animations », les points restent immobiles le long du tracé.
 */
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { cssToken, motionToken, prefersReducedMotion } from "../motion";

interface Props { active: boolean }

/** Points par côté : 1 à gauche, 2 à droite. */
const SIDES = [
  { key: "left", dots: [0] },
  { key: "right", dots: [0.15, 0.6] },
] as const;
/** Nombre de positions échantillonnées sur le tracé pour les images clés. */
const SAMPLES = 48;

/** Courbe en S de haut en bas, dans une marge de largeur w et de hauteur h (tangentes verticales aux nœuds : sans angle). */
function routePath(w: number, h: number, mirror: boolean) {
  const x = (f: number) => Math.round((mirror ? 1 - f : f) * w);
  const turns = Math.max(2, Math.round(h / 240));
  const step = (h - 24) / turns;
  let d = `M ${x(0.3)} 12`;
  for (let i = 0; i < turns; i++) {
    const y0 = 12 + i * step, y1 = y0 + step;
    const [from, to] = i % 2 === 0 ? [0.3, 0.7] : [0.7, 0.3];
    d += ` C ${x(from)} ${Math.round(y0 + step / 2)}, ${x(to)} ${Math.round(y1 - step / 2)}, ${x(to)} ${Math.round(y1)}`;
  }
  return d;
}

export function RouteDecoration({ active }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const paths = useRef<(SVGPathElement | null)[]>([]);
  const dots = useRef<(HTMLSpanElement | null)[]>([]);

  // Taille d'une marge : (largeur totale - colonne de contenu) / 2.
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => {
      const column = parseFloat(cssToken("--content-max")) || 960;
      const w = Math.floor((el.clientWidth - column) / 2) - 16;
      setSize(w >= parseFloat(cssToken("--route-min-gutter")) && el.clientHeight > 0 ? { w, h: el.clientHeight } : null);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Points : positions échantillonnées sur le tracé, animées en boucle (transform), pause si l'onglet est caché.
  useEffect(() => {
    if (!size || !active) return;
    const still = prefersReducedMotion();
    const cycle = motionToken("--route-cycle");
    const animations: Animation[] = [];
    let n = 0;
    SIDES.forEach((side, s) => {
      const path = paths.current[s];
      if (!path) return;
      const length = path.getTotalLength();
      const at = (f: number) => { const p = path.getPointAtLength(f * length); return `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`; };
      side.dots.forEach((start) => {
        const dot = dots.current[n++];
        if (!dot) return;
        if (still || !cycle) { dot.style.transform = at(start); return; }
        dot.style.transform = "";
        const frames = Array.from({ length: SAMPLES + 1 }, (_, i) => ({ transform: at(i / SAMPLES) }));
        const animation = dot.animate(frames, { duration: cycle, iterations: Infinity, iterationStart: start, easing: "linear" });
        animations.push(animation);
      });
    });
    const onVisibility = () => animations.forEach((a) => (document.hidden ? a.pause() : a.play()));
    onVisibility();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      animations.forEach((a) => a.cancel());
    };
  }, [size, active]);

  let n = 0;
  return (
    <div ref={box} className="route-decoration" aria-hidden="true" hidden={!active}>
      {size && SIDES.map((side, s) => (
        <div key={side.key} className={`route-side route-${side.key}`} style={{ width: size.w, height: size.h }}>
          <svg width={size.w} height={size.h} viewBox={`0 0 ${size.w} ${size.h}`} focusable="false">
            <path ref={(el) => { paths.current[s] = el; }} className="route-line" d={routePath(size.w, size.h, side.key === "right")} />
          </svg>
          {/* Points en HTML (pas en SVG) : leur transform est composité, sans recalcul de mise en page. */}
          {side.dots.map(() => {
            const i = n++;
            return <span key={i} ref={(el) => { dots.current[i] = el; }} className="route-dot" />;
          })}
        </div>
      ))}
    </div>
  );
}

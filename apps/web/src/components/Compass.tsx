/**
 * Petite boussole (bandeau de titre) : un bouton qui fait un tour complet au clic ou au clavier.
 * Dessin en SVG à la couleur du texte (currentColor) ; taille et durée dans les jetons CSS.
 */
import { useSpin } from "../motion";

export function Compass({ label, className = "" }: { label: string; className?: string }) {
  const { spinning, heading, spin, onAnimationEnd } = useSpin();
  return (
    <button type="button" className={`compass ${className}`} aria-label={label} title={label} onClick={spin}>
      <svg className="compass-rose" viewBox="0 0 48 48" aria-hidden="true" focusable="false"
        data-spin={spinning || undefined} onAnimationEnd={onAnimationEnd}>
        <circle cx="24" cy="24" r="21" fill="none" stroke="currentColor" strokeWidth="2" />
        <circle cx="24" cy="24" r="16" fill="none" stroke="currentColor" strokeWidth="1" strokeDasharray="2 3" />
        <g className="compass-needle" style={{ transform: `rotate(${heading}deg)` }}>
          {/* Nord plein, sud en contour ; branches est-ouest fines. */}
          <path d="M24 5 L28.5 24 L19.5 24 Z" fill="currentColor" />
          <path d="M24 43 L28.5 24 L19.5 24 Z" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M8 24 L24 21.5 L40 24 L24 26.5 Z" fill="none" stroke="currentColor" strokeWidth="1" strokeLinejoin="round" />
          <circle cx="24" cy="24" r="2.5" fill="currentColor" />
        </g>
      </svg>
    </button>
  );
}

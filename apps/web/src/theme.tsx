import { useLayoutEffect, type ReactNode } from "react";

/**
 * Une seule apparence, claire, pour garder la cohérence et le contraste en plein soleil.
 * L'ancien choix « sombre » éventuellement mémorisé est effacé.
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  useLayoutEffect(() => {
    const root = document.documentElement;
    delete root.dataset.theme;
    try { localStorage.removeItem("fierelink.theme"); } catch { /* stockage indisponible */ }
    const color = getComputedStyle(root).getPropertyValue("--bg").trim();
    document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')?.setAttribute("content", color);
  }, []);
  return <>{children}</>;
}

import { defineConfig } from "vitest/config";

/**
 * Configuration des tests unitaires du front, séparée de vite.config.ts :
 * - pas de plugin PWA (inutile pour des tests de logique pure) ;
 * - cache distinct de celui du serveur de dev, pour que `npm test` reste fiable
 *   pendant que `npm run dev` tourne et recompile.
 */
export default defineConfig({
  cacheDir: "node_modules/.vitest-cache",
  test: { include: ["src/**/*.test.ts"], environment: "node" },
});

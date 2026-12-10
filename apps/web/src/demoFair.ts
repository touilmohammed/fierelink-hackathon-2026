/**
 * Foire de démonstration chargée depuis le jeu anonymisé (supabase/seed).
 * Remplacée par GET /api/fairs/:id/map dès que la base du bloc A est en place.
 */
import { getTemplate, type FairMap, type Stand, type Zone } from "@fierelink/shared";
import seed from "../../../supabase/seed/demo-festa-legnu.json";

export interface DemoFair extends FairMap {
  name: string;
  templateId: string;
  startDate: string;
  endDate: string;
  rules: string[];
}

export function loadDemoFair(): DemoFair {
  const template = getTemplate(seed.fair.templateId);
  if (!template) throw new Error(`Modèle inconnu : ${seed.fair.templateId}`);
  return {
    name: seed.fair.name,
    templateId: seed.fair.templateId,
    startDate: seed.fair.startDate,
    endDate: seed.fair.endDate,
    rules: seed.fair.rules,
    sites: seed.sites.map((s) => ({ ...s, fairId: "demo" })),
    categories: template.categories,
    stands: seed.stands.map((s, i) => ({ ...s, id: `stand-${i}`, fairId: "demo" }) as Stand),
    zones: seed.zones.map((z, i) => ({ ...z, id: `zone-${i}`, fairId: "demo" }) as Zone),
    overlays: [],
  };
}

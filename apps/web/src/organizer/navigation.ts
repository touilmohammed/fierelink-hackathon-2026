export const ORGANIZER_SECTIONS = {
  dashboard: "#organiser",
  fairs: "#organiser/foires",
  program: "#organiser/programme",
  map: "#organiser/carte",
  planning: "#organiser/planning",
  team: "#organiser/equipe",
  communicate: "#organiser/communiquer",
  artisans: "#organiser/artisans",
  statistics: "#organiser/statistiques",
} as const;

export type OrganizerSection = keyof typeof ORGANIZER_SECTIONS;

export const isOrganizerHash = (hash: string) => hash === "#organiser" || hash.startsWith("#organiser/");

export function organizerSection(hash: string): OrganizerSection {
  if (hash === "#organiser/postes") return "planning";
  for (const section of Object.keys(ORGANIZER_SECTIONS) as OrganizerSection[]) {
    if (ORGANIZER_SECTIONS[section] === hash) return section;
  }
  return "dashboard";
}

import {
  ACCOUNT_STATUSES, label, planningTotals, sortProgram, VOLUNTEER_TIME_SLOTS,
  type Account, type ArtisanFormWithResponses, type FairSite, type Lang, type Stand, type VolunteerPlanning,
} from "@fierelink/shared";
import type { VolunteerRoster } from "../api";
import type { DemoFair } from "../demoFair";
import { compareSlots } from "../export";
import { siteRows } from "../planning";
import type { FairData } from "../store";
import { STATISTICS } from "./statisticsI18n";

interface StatisticsInput {
  fair: DemoFair;
  data: FairData;
  siteId: string;
  lang: Lang;
  roster?: VolunteerRoster;
  planning?: VolunteerPlanning;
  artisans?: Account[];
  forms?: ArtisanFormWithResponses[];
}

function standTotals(stands: Stand[]) {
  return {
    count: stands.length,
    metres: stands.reduce((sum, stand) => sum + (stand.linearMeters ?? 0), 0),
    powered: stands.filter((stand) => stand.electricity && stand.electricity !== "none").length,
    canopies: stands.filter((stand) => stand.barnum === "needed").length,
  };
}

export function buildStatistics({ fair, data, siteId, lang, roster, planning, artisans, forms }: StatisticsInput) {
  const t = STATISTICS[lang];
  const selected = fair.sites.find((site) => site.id === siteId);
  const sites: Pick<FairSite, "id" | "name">[] = selected ? [selected] : [...fair.sites];
  const knownIds = new Set(fair.sites.map((site) => site.id));
  const matches = (id: string) => !selected || id === selected.id;
  const stands = data.stands.filter((stand) => matches(stand.siteId));
  const program = sortProgram(data.program.filter((event) => matches(event.siteId)));
  const zones = data.zones.filter((zone) => matches(zone.siteId));
  if ([...stands, ...program, ...zones].some((item) => !knownIds.has(item.siteId))) {
    sites.push({ id: "", name: t.unnamedSite });
  }
  const sameSite = (itemId: string, groupId: string) => groupId ? itemId === groupId : !knownIds.has(itemId);
  const bySite = sites.map((site) => {
    const listing = stands.filter((stand) => sameSite(stand.siteId, site.id)).sort(
      (a, b) => compareSlots(a.slot, b.slot) || a.name.localeCompare(b.name, lang),
    );
    return {
      ...site,
      stands: listing,
      totals: standTotals(listing),
      events: program.filter((event) => sameSite(event.siteId, site.id)).length,
      zones: zones.filter((zone) => sameSite(zone.siteId, site.id)).length,
    };
  });
  const categories = new Map(fair.categories.map((cat) => [cat.key, label(cat.labels, lang)]));
  const byCategory = [...new Set(stands.map((stand) => stand.category))].map((key) => ({
    key,
    name: categories.get(key) ?? key,
    ...standTotals(stands.filter((stand) => stand.category === key)),
  })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, lang));

  const rows = selected && planning ? siteRows(planning.rows, selected.id) : planning?.rows;
  const bySlot = VOLUNTEER_TIME_SLOTS.map((slot) => ({
    slot,
    available: roster?.volunteers.filter((volunteer) => volunteer.availabilities.includes(slot)).length ?? null,
    places: rows ? planningTotals(rows.filter((row) => row.shift.timeSlot === slot)) : null,
  }));
  const artisanCounts = ACCOUNT_STATUSES.map((status) => ({
    status,
    count: artisans?.filter((artisan) => artisan.status === status).length ?? null,
  }));

  return {
    fair, selected, bySite, categories, byCategory, program, bySlot, artisanCounts, artisans, forms,
    scope: selected?.name ?? t.allSites,
    totals: standTotals(stands),
    registrations: roster?.volunteers.length ?? null,
    places: rows ? planningTotals(rows) : null,
    formResponses: forms?.reduce((sum, form) => sum + form.responses.length, 0) ?? null,
  };
}

export type FairStatistics = ReturnType<typeof buildStatistics>;

/** Exemples inventés. Le registre de la foire ne stocke pas de données de sponsoring. */
export const SAMPLE_SPONSORS = [
  { company: "Partenaire démo A", amount: 350, received: 350, payment: "cheque", artwork: true, invoice: true, pages: 2 },
  { company: "Partenaire démo B", amount: 200, received: 200, payment: "transfer", artwork: false, invoice: true, pages: 1 },
  { company: "Partenaire démo C", amount: 150, received: 0, payment: "unpaid", artwork: true, invoice: false, pages: 0.5 },
] as const;

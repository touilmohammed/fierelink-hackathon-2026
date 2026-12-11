import { type AccountStatus, type FormFieldType, type Lang } from "@fierelink/shared";
import writeXlsxFile, { type Row } from "write-excel-file/universal-single-thread";
import { ORG, PROGRAM_KIND_LABELS } from "../i18n";
import { SLOT_LABELS } from "../planning";
import { PRO } from "../pro/i18n";
import { UI } from "../uiI18n";
import { NEW_FAIR } from "./newFairI18n";
import { SAMPLE_SPONSORS, type FairStatistics } from "./statisticsReport";
import { STATISTICS } from "./statisticsI18n";

function sheet(name: string, headers: string[], rows: Row[]) {
  const header = headers.map((value) => ({
    value, fontWeight: "bold" as const, backgroundColor: "#6b3e1f", textColor: "#ffffff", wrap: true,
  }));
  return {
    sheet: name,
    stickyRowsCount: 1,
    orientation: "landscape" as const,
    columns: headers.map((label, index) => {
      const length = rows.reduce((max, row) => {
        const cell = row[index];
        const value = typeof cell === "object" && cell !== null && "value" in cell ? cell.value : cell;
        return typeof value === "string" ? Math.max(max, value.length) : max;
      }, label.length);
      return { width: Math.min(42, Math.max(12, length + 3)) };
    }),
    data: [header, ...rows],
  };
}

function sheetName(label: string, used: Set<string>) {
  const base = label.replace(/[\\/?*\[\]:]/g, " ").trim().replace(/^'+|'+$/g, "");
  let name = base.slice(0, 31).trimEnd().replace(/'+$/g, "");
  let index = 2;
  while (used.has(name.toLowerCase())) {
    const suffix = ` (${index++})`;
    name = base.slice(0, 31 - suffix.length).trimEnd() + suffix;
  }
  used.add(name.toLowerCase());
  return name;
}

const dateCell = (date: string) => ({ value: new Date(`${date.slice(0, 10)}T00:00:00Z`), format: "dd/mm/yyyy" });
const metresCell = (value: number | null) => value == null ? null : { value, format: "0.00" };
const euroCell = (value: number) => ({ value, format: '#,##0.00 "€"' });

function answerCell(answer: string | undefined, type: FormFieldType, lang: Lang) {
  if (!answer?.trim()) return null;
  if (type === "yesno" && answer === "oui") return PRO[lang].yes;
  if (type === "yesno" && answer === "non") return PRO[lang].no;
  if (type !== "number") return answer;
  const value = Number(answer.replace(",", "."));
  return Number.isFinite(value) ? value : answer;
}

export function statisticsWorkbook(report: FairStatistics, lang: Lang, withExample: boolean): Promise<Blob> {
  const t = STATISTICS[lang];
  const d = UI[lang];
  const o = ORG[lang];
  const p = PRO[lang];
  const scope = report.scope;
  const artisanStatus: Record<AccountStatus, string> = { active: p.statusActive, pending: p.statusPending, suspended: p.statusSuspended };

  const summaries: Row[] = [
    [d.name, report.fair.name, scope],
    [NEW_FAIR[lang].start, dateCell(report.fair.startDate)],
    [NEW_FAIR[lang].end, dateCell(report.fair.endDate)],
    [d.stands, report.totals.count, scope],
    [o.meters, metresCell(report.totals.metres), scope],
    [t.powered, report.totals.powered, scope],
    [t.canopies, report.totals.canopies, scope],
    [t.eventCount, report.program.length, scope],
    [d.registered, report.registrations, t.volunteersScope],
    [t.staffed, report.places?.filled ?? null, scope],
    [o.toFill, report.places?.missing ?? null, scope],
    ...report.artisanCounts.map(({ status, count }) => [`${p.navArtisans} · ${artisanStatus[status]}`, count, t.artisansScope]),
    [p.formsTitle, report.forms?.length ?? null, t.artisansScope],
    [t.responses, report.formResponses, t.artisansScope],
    [d.overview, t.blankFields],
  ];

  const sponsorHeadings = [
    t.company, p.name, t.committed, t.received, t.payment, t.reference,
    t.artwork, t.invoice, p.email, p.phone, t.pages,
  ];
  const responseRows: Row[] = (report.forms ?? []).flatMap((form) => form.responses.flatMap((response) => {
    const recipient = form.recipients.find((person) => person.id === response.artisanId);
    return form.fields.map((field) => [
      form.title, recipient?.business, recipient?.name, dateCell(response.submittedAt),
      field.label, answerCell(response.answers[field.id], field.type, lang),
    ]);
  }));
  const sheets = [
    sheet(t.summary, [t.report, t.value, t.source], summaries),
    sheet(d.sites, [d.site, d.stands, o.meters, t.powered, t.canopies, d.zones, t.eventCount],
      report.bySite.map(({ name, totals, zones, events }) =>
        [name, totals.count, metresCell(totals.metres), totals.powered, totals.canopies, zones, events])),
    sheet(d.category, [d.category, d.stands, o.meters, t.powered, t.canopies],
      report.byCategory.map((row) => [row.name, row.count, metresCell(row.metres), row.powered, row.canopies])),
    sheet(d.program, [d.day, d.time, t.endTime, d.site, d.title, d.category, o.progAt],
      report.program.map((event) => [
        dateCell(event.start), event.start.slice(11, 16), event.end.slice(11, 16),
        report.fair.sites.find((site) => site.id === event.siteId)?.name ?? t.unnamedSite,
        event.title, PROGRAM_KIND_LABELS[event.kind]?.[lang] ?? event.kind, event.placeLabel,
      ])),
    sheet(t.volunteers, [o.printSlot, t.applications, t.places, t.staffed, o.toFill],
      report.bySlot.map(({ slot, available, places }) =>
        [SLOT_LABELS[slot][lang], available, places?.total, places?.filled, places?.missing])),
    sheet(t.artisanDirectory, [p.business, p.name, p.craft, p.town, p.email, p.phone, d.status],
      (report.artisans ?? []).map((artisan) =>
        [artisan.business, artisan.name, artisan.craft, artisan.town, artisan.email, artisan.phone, artisanStatus[artisan.status]])),
    sheet(t.responses, [p.formsTitle, p.business, p.name, d.day, p.questions, t.answer], responseRows),
    sheet(t.sponsors, sponsorHeadings, []),
  ];

  if (withExample) {
    sheets.push(sheet(t.sponsorsExample, [t.fictional, ...sponsorHeadings], SAMPLE_SPONSORS.map((sponsor) => [
      t.fictional, sponsor.company, null, euroCell(sponsor.amount), euroCell(sponsor.received), t[sponsor.payment],
      null, sponsor.artwork ? t.yes : t.no, sponsor.invoice ? t.yes : t.no, null, null, sponsor.pages,
    ])));
  }

  const names = new Set(sheets.map((value) => value.sheet.toLowerCase()));
  const standHeadings = [
    t.slot, t.exhibitor, o.name, d.category, d.description, t.products, t.businessId, p.name, p.email, p.phone,
    t.dossier, t.settlement, o.meters, o.barnum, o.electricity, t.power, t.demonstration,
  ];
  const barnum = { none: o.none, own: o.barnumOwn, needed: o.barnumNeeded };
  for (const site of report.bySite) {
    sheets.push(sheet(sheetName(`${d.stands} ${site.name}`, names), standHeadings, site.stands.map((stand) => [
      stand.slot, stand.exhibitor, stand.name, report.categories.get(stand.category) ?? stand.category, stand.description,
      null, null, null, null, null, null, null, metresCell(stand.linearMeters),
      barnum[stand.barnum], stand.electricity === "none" ? o.none : stand.electricity?.replace("v", " V"),
      stand.powerW, stand.demonstration,
    ])));
  }

  return writeXlsxFile(sheets).toBlob();
}

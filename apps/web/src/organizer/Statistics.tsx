import type { Lang, VolunteerPlanning } from "@fierelink/shared";
import { useState } from "react";
import { api, type VolunteerRoster } from "../api";
import { fairDates } from "../communication";
import { DataTable } from "../components/DataTable";
import type { DemoFair } from "../demoFair";
import { downloadBlob } from "../export";
import { useAsync } from "../hooks";
import { ORG, STRINGS } from "../i18n";
import { localeOf } from "../lib";
import { SLOT_LABELS } from "../planning";
import { PRO } from "../pro/i18n";
import type { FairData } from "../store";
import { UI } from "../uiI18n";
import { buildStatistics, SAMPLE_SPONSORS } from "./statisticsReport";
import { STATISTICS } from "./statisticsI18n";

interface Resource<T> {
  data?: T;
  error?: unknown;
  loading: boolean;
}

interface Props {
  fair: DemoFair;
  fairKey: string;
  data: FairData;
  lang: Lang;
  planning: Resource<VolunteerPlanning>;
  roster: Resource<VolunteerRoster>;
  refreshKey: number;
  onRefresh: () => void;
  toast: (message: string) => void;
}

export function Statistics({ fair, fairKey, data, lang, planning, roster, refreshKey, onRefresh, toast }: Props) {
  const t = STATISTICS[lang];
  const d = UI[lang];
  const o = ORG[lang];
  const p = PRO[lang];
  const [siteId, setSiteId] = useState("");
  const [withExample, setWithExample] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportFailed, setExportFailed] = useState(false);
  const artisans = useAsync(api.artisans, `statistics-artisans:${refreshKey}`);
  const forms = useAsync(api.forms, `statistics-forms:${refreshKey}`);
  const loading = planning.loading || roster.loading || artisans.loading || forms.loading;
  const partial = Boolean(planning.error || roster.error || artisans.error || forms.error);
  const report = buildStatistics({
    fair, data, siteId, lang,
    roster: roster.data, planning: planning.data, artisans: artisans.data?.artisans, forms: forms.data?.forms,
  });
  const number = new Intl.NumberFormat(localeOf(lang), { maximumFractionDigits: 2 });
  const euros = new Intl.NumberFormat(localeOf(lang), { style: "currency", currency: "EUR", maximumFractionDigits: 2 });
  const count = (value: number | null | undefined) => value == null ? "—" : number.format(value);
  const statuses = { pending: p.statusPending, active: p.statusActive, suspended: p.statusSuspended };
  const metrics = [
    { label: d.stands, value: report.totals.count },
    { label: o.meters, value: report.totals.metres },
    { label: t.powered, value: report.totals.powered },
    { label: t.canopies, value: report.totals.canopies },
  ];

  async function exportWorkbook() {
    setExporting(true);
    setExportFailed(false);
    try {
      const { statisticsWorkbook } = await import("./statisticsWorkbook");
      const blob = await statisticsWorkbook(report, lang, withExample);
      const siteSuffix = report.selected ? `-site-${fair.sites.indexOf(report.selected) + 1}` : "";
      downloadBlob(blob, `statistiques-${fairKey}${siteSuffix}.xlsx`);
      toast(o.exported);
    } catch {
      setExportFailed(true);
    } finally {
      setExporting(false);
    }
  }

  return (
    <main className="section-scroll statistics">
      <section className="hero statistics-hero" aria-labelledby="statistics-report">
        <div className="hero-body">
          <div>
            <h2 className="hero-title" id="statistics-report">{t.report}</h2>
            <p className="hero-meta">{fairDates(fair.startDate, fair.endDate, lang)}</p>
          </div>
          <button type="button" className="big-btn statistics-export" onClick={() => void exportWorkbook()} disabled={loading || exporting}>
            {exporting ? t.exporting : `${t.export} (.xlsx)`}
          </button>
        </div>
      </section>

      <div className="statistics-toolbar">
        {fair.sites.length > 1 && (
          <label className="field">
            {d.site}
            <select value={siteId} onChange={(event) => setSiteId(event.target.value)}>
              <option value="">{t.allSites}</option>
              {fair.sites.map((site) => <option key={site.id} value={site.id}>{site.name}</option>)}
            </select>
          </label>
        )}
        <button type="button" className="text-link" disabled={loading} onClick={onRefresh}>{o.refresh}</button>
      </div>
      {loading && <p className="muted small" role="status">{STRINGS[lang].loading}</p>}
      {partial && <p className="error" role="status">{t.partial}</p>}
      {exportFailed && <p className="error" role="alert">{t.exportError}</p>}

      <dl className="stats">
        {metrics.map((metric) => (
          <div className="stat" key={metric.label}>
            <dt className="stat-label">{metric.label}</dt>
            <dd className="stat-value">{count(metric.value)}</dd>
          </div>
        ))}
      </dl>

      <div className="statistics-sections">
        <section className="panel-card statistics-by-site" aria-labelledby="statistics-sites">
          <header className="panel-head"><h2 id="statistics-sites">{t.bySite}</h2></header>
          <DataTable label={t.bySite} columns={[d.site, d.stands, o.meters, t.powered, t.canopies, d.zones, t.eventCount]}>
            {report.bySite.map((site) => (
              <tr key={site.id}>
                <th scope="row">{site.name}</th><td>{count(site.totals.count)}</td><td>{count(site.totals.metres)}</td>
                <td>{count(site.totals.powered)}</td><td>{count(site.totals.canopies)}</td><td>{count(site.zones)}</td><td>{count(site.events)}</td>
              </tr>
            ))}
          </DataTable>
        </section>

        <section className="panel-card" aria-labelledby="statistics-categories">
          <header className="panel-head"><h2 id="statistics-categories">{t.byCategory}</h2></header>
          {report.byCategory.length === 0 ? <p className="muted">{t.emptyStands}</p> : (
            <DataTable label={t.byCategory} columns={[d.category, d.stands, o.meters]}>
              {report.byCategory.map((row) => (
                <tr key={row.key}><th scope="row">{row.name}</th><td>{count(row.count)}</td><td>{count(row.metres)}</td></tr>
              ))}
            </DataTable>
          )}
        </section>

        <section className="panel-card" aria-labelledby="statistics-volunteers">
          <header className="panel-head"><h2 id="statistics-volunteers">{t.volunteers}</h2></header>
          <p><strong>{count(report.registrations)}</strong> {d.registered.toLocaleLowerCase(localeOf(lang))}</p>
          <p className="muted small">{t.volunteersScope}</p>
          <DataTable label={t.volunteers} columns={[o.printSlot, t.applications, t.staffed, o.toFill]}>
            {report.bySlot.map(({ slot, available, places }) => (
              <tr key={slot}>
                <th scope="row">{SLOT_LABELS[slot][lang]}</th><td>{count(available)}</td>
                <td>{count(places?.filled)}</td><td>{count(places?.missing)}</td>
              </tr>
            ))}
          </DataTable>
        </section>

        <section className="panel-card statistics-sponsors" aria-labelledby="statistics-booklet">
          <header className="panel-head"><h2 id="statistics-booklet">{t.sponsors}</h2></header>
          <p className="muted small">{t.sponsorsHelp}</p>
          <label className="statistics-example">
            <input type="checkbox" checked={withExample} onChange={(event) => setWithExample(event.target.checked)} />
            {t.includeExample}
          </label>
          {withExample && (
            <>
              <p className="stamp is-info">{t.fictional}</p>
              <DataTable label={t.sponsorsExample} columns={[t.company, t.committed, t.received, t.pages]}>
                {SAMPLE_SPONSORS.map((sponsor) => (
                  <tr key={sponsor.company}>
                    <th scope="row">{sponsor.company}</th><td>{euros.format(sponsor.amount)}</td>
                    <td>{euros.format(sponsor.received)}</td><td>{count(sponsor.pages)}</td>
                  </tr>
                ))}
              </DataTable>
            </>
          )}
        </section>

        <section className="panel-card" aria-labelledby="statistics-artisans">
          <header className="panel-head"><h2 id="statistics-artisans">{t.artisanDirectory}</h2></header>
          <p className="muted small">{t.artisansScope}</p>
          <DataTable label={t.artisanDirectory} columns={[d.status, p.navArtisans]}>
            {report.artisanCounts.map(({ status, count: total }) => (
              <tr key={status}><th scope="row">{statuses[status]}</th><td>{count(total)}</td></tr>
            ))}
          </DataTable>
          <p className="small">{t.responses} <strong>{count(report.formResponses)}</strong></p>
        </section>
      </div>
    </main>
  );
}

import { QrCode } from "../components/QrCode";
import { categoryColor, shortSlot, visitorUrl } from "../lib";
import { label, type CategoryDef, type FairSite, type Lang, type Stand } from "@fierelink/shared";
import { compareSlots } from "../export";
import { ORG } from "../i18n";

/** Liste des stands, visible uniquement à l'impression (sous le plan), pour l'affichage le jour J. */
export function PrintList({ site, stands, categories, lang }: { site: FairSite; stands: Stand[]; categories: CategoryDef[]; lang: Lang }) {
  const t = ORG[lang];
  const sorted = [...stands].sort((a, b) => compareSlots(a.slot, b.slot) || a.name.localeCompare(b.name, "fr"));
  return (
    <section className="print-only print-list">
      <div className="print-head">
        <div>
          <h2>{site.name} · {stands.length} {t.sumStands}</h2>
          <p>{t.qrPrint}</p>
        </div>
        <QrCode text={visitorUrl(window.location.href, site.id)} size={110} title={t.qr} />
      </div>
      <table>
        <thead><tr><th>N°</th><th>{t.name}</th><th>{t.electricity}</th><th>{t.barnum}</th></tr></thead>
        <tbody>
          {sorted.map((s) => {
            const cat = categories.find((c) => c.key === s.category);
            return (
              <tr key={s.id}>
                <td>{s.slot ? shortSlot(s.slot) : "–"}</td>
                <td><span className="dot" style={{ background: categoryColor(cat?.color) }} /> {s.name}{cat ? ` · ${label(cat.labels, lang)}` : ""}</td>
                <td>{s.electricity === "none" ? "" : s.electricity.replace("v", " V")}</td>
                <td>{s.barnum === "needed" ? t.barnumNeeded : s.barnum === "own" ? t.barnumOwn : ""}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}


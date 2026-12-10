/** Bonnes adresses autour de la foire, regroupées par type et triées par distance. */
import { POI_CATEGORIES, type Lang, type Poi } from "@fierelink/shared";
import { POI_LABELS, STRINGS } from "../i18n";
import { POI_COLORS, directionsUrl, distanceM, formatDistance } from "../lib";

interface Props { pois: Poi[]; center: { lat: number; lng: number }; lang: Lang; loading: boolean; failed: boolean }

export function NearbyList({ pois, center, lang, loading, failed }: Props) {
  const t = STRINGS[lang];
  if (loading) return <p className="pad">{t.loading}</p>;
  if (failed && pois.length === 0) return <p className="pad">{t.unavailable}</p>;
  return (
    <div className="list">
      <h2 className="pad">{t.nearby}</h2>
      {POI_CATEGORIES.map((cat) => {
        const items = pois.filter((p) => p.category === cat).slice(0, 15);
        if (items.length === 0) return null;
        return (
          <section key={cat}>
            <h3 className="pad" style={{ color: POI_COLORS[cat] }}>{POI_LABELS[cat][lang]} ({items.length})</h3>
            {items.map((p) => (
              <article key={p.id} className="card">
                <div>
                  <strong>{p.name}</strong> {p.partner && <span className="badge">{t.partner}</span>}
                  <div className="muted">{formatDistance(distanceM(center, p), lang)}{p.address ? ` · ${p.address}` : ""}</div>
                </div>
                <div className="actions">
                  {p.phone && <a className="btn" href={`tel:${p.phone.replace(/\s/g, "")}`}>📞 {t.call}</a>}
                  <a className="btn" href={directionsUrl(p)} target="_blank" rel="noreferrer">🧭 {t.directions}</a>
                  {p.website && <a className="btn" href={p.website} target="_blank" rel="noreferrer">🌐 {t.website}</a>}
                </div>
              </article>
            ))}
          </section>
        );
      })}
      <p className="pad muted small">Sources : © contributeurs OpenStreetMap (ODbL) · data.corsica (Licence Ouverte)</p>
    </div>
  );
}

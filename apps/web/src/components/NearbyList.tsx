/** Bonnes adresses autour de la foire, regroupées par type et triées par distance. */
import { POI_CATEGORIES, type AccessKind, type PoiCategory, type AccessPoint, type Lang, type Poi, type Zone } from "@fierelink/shared";
import { useState } from "react";
import { UI } from "../uiI18n";
import { ACCESS_LABELS, POI_LABELS, STRINGS } from "../i18n";
import { directionsUrl, distanceM, formatDistance } from "../lib";

interface Props {
  pois: Poi[];
  access: AccessPoint[];
  /** Parkings placés par l'organisateur : prioritaires sur ceux d'OSM. */
  parkingZones: Zone[];
  center: { lat: number; lng: number };
  lang: Lang;
  loading: boolean;
  failed: boolean;
}

/** Ce qui intéresse le visiteur pour venir (le reste sert à l'organisateur). */
const GETTING_THERE: AccessKind[] = ["train_station", "bus_stop", "parking", "fuel", "pharmacy"];

/** Lien externe issu des données ouvertes : seulement http(s), jamais javascript: ou data:. */
const isWebUrl = (u: string) => /^https?:\/\//i.test(u);

export function NearbyList({ pois, access, parkingZones, center, lang, loading, failed }: Props) {
  const t = STRINGS[lang];
  const d = UI[lang];
  const [category, setCategory] = useState<PoiCategory | "">("");
  const zoneCenter = (z: Zone) => (z.shape.kind === "circle" ? z.shape : { lat: (z.shape.south + z.shape.north) / 2, lng: (z.shape.west + z.shape.east) / 2 });
  const access2 = GETTING_THERE.flatMap((k) => access.filter((p) => p.kind === k).slice(0, 2));
  return (
    <div className="list nearby">
      {(parkingZones.length > 0 || access2.length > 0) && (
        <section>
          <h2 className="pad">{t.gettingThere}</h2>
          {parkingZones.map((z) => {
            const c = zoneCenter(z);
            return (
              <article key={z.id} className="card row-card">
                <div><strong>{z.label ?? t.plannedParking}</strong><div className="muted">{formatDistance(distanceM(center, c), lang)}</div></div>
                <a className="btn" href={directionsUrl(c)} target="_blank" rel="noreferrer">{t.directions}</a>
              </article>
            );
          })}
          {access2.map((p) => (
            <article key={p.id} className="card row-card">
              <div>
                <strong>{ACCESS_LABELS[p.kind][lang]}{p.name ? ` · ${p.name}` : ""}</strong>
                <div className="muted">{formatDistance(p.distanceM, lang)}</div>
              </div>
              <a className="btn" href={directionsUrl(p)} target="_blank" rel="noreferrer">{t.directions}</a>
            </article>
          ))}
        </section>
      )}
      <h2 className="pad">{t.nearby}</h2>
      {loading && <p className="pad" role="status">{t.loading}</p>}
      {failed && <p className="pad" role="status">{t.unavailable}</p>}
      {!loading && !failed && pois.length === 0 && <p className="pad muted">{t.noNearby}</p>}
      {pois.length > 0 && <label className="field nearby-filter">{d.category}
        <select value={category} onChange={(event) =>
          setCategory(POI_CATEGORIES.find((value) => value === event.target.value) ?? "")}>
          <option value="">{d.all}</option>
          {POI_CATEGORIES.map((value) => <option key={value} value={value}>{POI_LABELS[value][lang]}</option>)}
        </select>
      </label>}
      {POI_CATEGORIES.filter((value) => !category || value === category).map((cat) => {
        const items = pois.filter((p) => p.category === cat).slice(0, 15);
        if (items.length === 0) return category ? <p key={cat} className="pad muted">{d.noResults}</p> : null;
        return (
          <section key={cat}>
            <h3 className="pad">{POI_LABELS[cat][lang]} ({items.length})</h3>
            {items.map((p) => (
              <article key={p.id} className="card">
                <div>
                  <strong>{p.name}</strong> {p.partner && <span className="badge">{t.partner}</span>}
                  <div className="muted">{formatDistance(distanceM(center, p), lang)}{p.address ? ` · ${p.address}` : ""}</div>
                </div>
                <div className="actions">
                  {p.phone && <a className="btn" href={`tel:${p.phone.replace(/\s/g, "")}`}>{t.call}</a>}
                  <a className="btn" href={directionsUrl(p)} target="_blank" rel="noreferrer">{t.directions}</a>
                  {p.website && isWebUrl(p.website) && <a className="btn" href={p.website} target="_blank" rel="noreferrer">{t.website}</a>}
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

import { label, type FairSite, type Lang, type Stand } from "@fierelink/shared";
import { lazy, Suspense, useState, type CSSProperties } from "react";
import { api } from "../../api";
import { Compass } from "../../components/Compass";
import { MOTION_TEXT } from "../../components/motionI18n";
import { fairDates } from "../../communication";
import type { Highlight } from "../../components/FairMapView";
import { Icon } from "../../components/Icon";
import { StandSearch } from "../../components/StandSearch";
import { StandSheet } from "../../components/StandSheet";
import { DEMOS, type DemoFair, type DemoKey } from "../../demoFair";
import { useAsync } from "../../hooks";
import { STRINGS } from "../../i18n";
import { categoryColor, shortSlot } from "../../lib";
import type { FairData } from "../../store";
import { UI } from "../../uiI18n";
import { NearbyPlaces } from "./NearbyPlaces";

const FairMapView = lazy(() => import("../../components/FairMapView").then((module) => ({ default: module.FairMapView })));
const demos = Object.keys(DEMOS) as DemoKey[];
const labels = {
  fr: { fair: "Foire", stands: "Stands" },
  co: { fair: "Fiera", stands: "Banchi" },
  en: { fair: "Fair", stands: "Stalls" },
  it: { fair: "Fiera", stands: "Banchi" },
};

interface Props {
  fair: DemoFair;
  data: FairData;
  site: FairSite;
  lang: Lang;
  selected: Stand | null;
  highlight: Highlight | null;
  showPoi: boolean;
  onSite: (id: string) => void;
  onFair: (key: DemoKey) => void;
  onSelect: (stand: Stand) => void;
  onClose: () => void;
  onTogglePoi: () => void;
  onHighlight: (point: Highlight) => void;
}

export function VisitorMap({ fair, data, site, lang, selected, highlight, showPoi, onSite, onFair, onSelect, onClose, onTogglePoi, onHighlight }: Props) {
  const t = STRINGS[lang];
  const d = UI[lang];
  const [filter, setFilter] = useState<{ site: string; category: string } | null>(null);
  const category = filter?.site === site.id ? filter.category : null;
  const siteStands = data.stands.filter((stand) => stand.siteId === site.id);
  const categories = fair.categories.filter((option) => siteStands.some((stand) => stand.category === option.key));
  const stands = category ? siteStands.filter((stand) => stand.category === category) : siteStands;
  const pois = useAsync(() => api.poi(site.lat, site.lng, 10_000), "poi:" + site.id, showPoi);

  function chooseCategory(next: string | null) {
    setFilter(next === null ? null : { site: site.id, category: next });
    if (selected && next !== null && selected.category !== next) onClose();
  }

  function pickStand(stand: Stand) {
    setFilter(null);
    onSelect(stand);
  }

  return (
    <div className="visitor-map">
      <aside className="visitor-map-sidebar" aria-labelledby="visitor-fair-name">
        <div className="visitor-map-tools">
          <div className="visitor-fair-title">
            <div className="visitor-band-text">
              <h1 id="visitor-fair-name">{fair.name}</h1>
              <p>{fairDates(fair.startDate, fair.endDate, lang)}</p>
            </div>
            <Compass label={MOTION_TEXT[lang].compass} className="band-compass" />
          </div>
          <label className="visitor-fair-picker">
            <span>{labels[lang].fair}</span>
            <select value={fair.key} onChange={(event) => onFair(event.target.value as DemoKey)}>
              {demos.map((key) => <option key={key} value={key}>{DEMOS[key].seed.fair.name}</option>)}
            </select>
          </label>
          {fair.sites.length > 1 && (
            <div className="sites" role="group" aria-label={d.site}>
              {fair.sites.map((option) => (
                <button key={option.id} type="button" className={option.id === site.id ? "on" : ""}
                  aria-pressed={option.id === site.id}
                  onClick={() => { setFilter(null); onSite(option.id); }}>{option.name}</button>
              ))}
            </div>
          )}
          <div className="visitor-map-searchline">
            <StandSearch stands={data.stands} categories={fair.categories} sites={fair.sites}
              siteId={site.id} lang={lang} onPick={pickStand} />
            <button type="button" className="visitor-poi-toggle" aria-pressed={showPoi} onClick={onTogglePoi}>
              <Icon name="pin" />{t.around}
            </button>
          </div>
          <div className="chips" role="group" aria-label={d.category}>
            <button type="button" className={category === null ? "on" : ""} aria-pressed={category === null}
              onClick={() => chooseCategory(null)}>
              <span className="chip-name">{t.all}</span><span className="chip-count">{siteStands.length}</span>
            </button>
            {categories.map((option) => (
              <button key={option.key} type="button" className={category === option.key ? "on" : ""}
                aria-pressed={category === option.key} onClick={() => chooseCategory(option.key)}>
                <span className="dot" style={{ backgroundColor: categoryColor(option.color) }} />
                <span className="chip-name">{label(option.labels, lang)}</span>
                <span className="chip-count">{siteStands.filter((stand) => stand.category === option.key).length}</span>
              </button>
            ))}
          </div>
          {showPoi && <NearbyPlaces lang={lang} places={pois.data} unavailable={Boolean(pois.error)}
            loading={pois.loading} onSelect={(place) => onHighlight({ lat: place.lat, lng: place.lng, label: place.name })} />}
        </div>
        <section className="visitor-stand-directory" aria-labelledby="visitor-stands-title">
          <h2 id="visitor-stands-title">{labels[lang].stands} <span>{stands.length}</span></h2>
          <ul>
            {stands.map((stand) => {
              const info = fair.categories.find((option) => option.key === stand.category);
              return (
                <li key={stand.id}>
                  <button type="button" aria-pressed={stand.id === selected?.id} onClick={() => onSelect(stand)}>
                    <span className="visitor-directory-slot" style={{ "--slot": categoryColor(info?.color) } as CSSProperties}>{shortSlot(stand.slot) || "—"}</span>
                    <span className="visitor-directory-description">
                      <strong>{stand.name}</strong>
                      {info && <small>{label(info.labels, lang)}</small>}
                    </span>
                    <Icon name="arrowRight" />
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      </aside>
      <section className="visitor-map-canvas" aria-label={t.plan}>
        <div className="visitor-map-label"><Icon name="pin" />{site.name}</div>
        <Suspense fallback={<div className="map pad" role="status">{t.loading}</div>}>
          <FairMapView site={site} siteStands={siteStands} stands={stands}
            zones={data.zones.filter((zone) => zone.siteId === site.id)}
            overlays={data.overlays.filter((overlay) => overlay.siteId === site.id)}
            categories={fair.categories} pois={showPoi ? pois.data ?? [] : []}
            lang={lang} selectedId={selected?.id ?? null} onSelect={onSelect} highlight={highlight} />
          {selected && <StandSheet stand={selected}
            category={fair.categories.find((option) => option.key === selected.category)}
            siteName={fair.sites.find((option) => option.id === selected.siteId)?.name}
            lang={lang} onClose={onClose} />}
        </Suspense>
      </section>
    </div>
  );
}

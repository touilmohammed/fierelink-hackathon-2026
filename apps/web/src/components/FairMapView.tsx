/**
 * Carte d'un site de la foire : zones, stands numérotés comme sur le plan papier,
 * et (en option) les bonnes adresses autour. Leaflet + tuiles OpenStreetMap.
 */
import { label, type CategoryDef, type FairSite, type Lang, type Poi, type Stand, type Zone } from "@fierelink/shared";
import L from "leaflet";
import { useEffect, useMemo } from "react";
import { Circle, CircleMarker, MapContainer, Marker, Rectangle, TileLayer, Tooltip, useMap } from "react-leaflet";
import { ZONE_LABELS } from "../i18n";
import { POI_COLORS, ZONE_COLORS, shortSlot } from "../lib";

interface Props {
  site: FairSite;
  /** Tous les stands du site (pour le cadrage), avant filtre par catégorie. */
  siteStands: Stand[];
  stands: Stand[];
  zones: Zone[];
  categories: CategoryDef[];
  pois: Poi[];
  lang: Lang;
  selectedId: string | null;
  onSelect: (stand: Stand) => void;
}

/** Cadre la carte sur les stands du site (ou son centre s'il n'y en a pas) quand on change de site. */
function FitSite({ site, stands }: { site: FairSite; stands: Stand[] }) {
  const map = useMap();
  useEffect(() => {
    // Zoom du site (19 = numéros lisibles), centré sur les stands : on fait défiler plutôt
    // que de dézoomer, sinon les pastilles se chevauchent.
    const center = stands.length > 0 ? L.latLngBounds(stands.map((s) => [s.lat, s.lng])).getCenter() : L.latLng(site.lat, site.lng);
    map.setView(center, site.zoom);
    // On ne recadre qu'au changement de site, pas à chaque filtre de catégorie.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, site.id]);
  return null;
}

function standIcon(color: string, text: string, selected: boolean) {
  const w = text.length > 3 ? 48 : 34; // "51-53" a besoin de plus de place que "4"
  return L.divIcon({
    className: "",
    html: `<span class="stand-pin${selected ? " selected" : ""}" style="background:${color};width:${w}px">${text}</span>`,
    iconSize: [w, 24],
    iconAnchor: [w / 2, 12],
  });
}

export function FairMapView({ site, siteStands, stands, zones, categories, pois, lang, selectedId, onSelect }: Props) {
  const colorOf = useMemo(() => new Map(categories.map((c) => [c.key, c.color])), [categories]);
  const catLabel = useMemo(() => new Map(categories.map((c) => [c.key, label(c.labels, lang)])), [categories, lang]);

  return (
    <MapContainer center={[site.lat, site.lng]} zoom={site.zoom} className="map" zoomControl={false}>
      <TileLayer
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">contributeurs OpenStreetMap</a>'
        maxZoom={19}
      />
      <FitSite site={site} stands={siteStands} />

      {zones.map((z) => {
        const color = ZONE_COLORS[z.type];
        const style = { color, weight: 2, dashArray: "6 4", fillOpacity: 0.15 };
        const tip = <Tooltip direction="center">{z.label ?? ZONE_LABELS[z.type][lang]}</Tooltip>;
        return z.shape.kind === "circle" ? (
          <Circle key={z.id} center={[z.shape.lat, z.shape.lng]} radius={z.shape.radiusM} pathOptions={style}>{tip}</Circle>
        ) : (
          <Rectangle key={z.id} bounds={[[z.shape.south, z.shape.west], [z.shape.north, z.shape.east]]} pathOptions={style}>{tip}</Rectangle>
        );
      })}

      {pois.map((p) => (
        <CircleMarker
          key={p.id}
          center={[p.lat, p.lng]}
          radius={p.partner ? 9 : 6}
          pathOptions={{ color: "#fff", weight: 2, fillColor: POI_COLORS[p.category], fillOpacity: 0.95 }}
        >
          <Tooltip>{p.name}</Tooltip>
        </CircleMarker>
      ))}

      {stands.map((s) => (
        <Marker
          key={s.id}
          position={[s.lat, s.lng]}
          icon={standIcon(colorOf.get(s.category) ?? "#555", shortSlot(s.slot) || "•", s.id === selectedId)}
          eventHandlers={{ click: () => onSelect(s) }}
          title={`${s.name} — ${catLabel.get(s.category) ?? ""}`}
        />
      ))}
    </MapContainer>
  );
}

/**
 * Carte d'un site de la foire : photo du plan papier, zones, stands numérotés comme sur
 * le plan papier, et (en option) les points d'intérêt à proximité. Leaflet + tuiles OpenStreetMap.
 * En mode organisateur : toucher la carte pour placer, glisser un stand pour le déplacer,
 * poignées pour caler la photo du plan.
 */
import { label, type CategoryDef, type FairSite, type LatLng, type Lang, type PlanOverlay, type Poi, type Stand, type Zone, type ZoneType } from "@fierelink/shared";
import L from "leaflet";
import { useCallback, useEffect, useMemo } from "react";
import { Circle, CircleMarker, MapContainer, Marker, Rectangle, TileLayer, Tooltip, useMap, useMapEvents } from "react-leaflet";
import { ZONE_LABELS } from "../i18n";
import { POI_COLORS, ZONE_COLORS, categoryColor, resolveColor, shortSlot } from "../lib";
import { RotatedImage, type Corners } from "./RotatedImage";
import { PIN_HEIGHT, ZoneLabels, pinWidth } from "./ZoneLabels";

export interface Ghost { lat: number; lng: number; color: string; text: string }
export interface GhostZone { lat: number; lng: number; radiusM: number; type: ZoneType }
export interface OverlayEdit { corners: Corners; onChange: (corner: keyof Corners, p: LatLng) => void }

interface Props {
  site: FairSite;
  /** Tous les stands du site (pour le cadrage), avant filtre par catégorie. */
  siteStands: Stand[];
  stands: Stand[];
  zones: Zone[];
  categories: CategoryDef[];
  pois: Poi[];
  overlays?: PlanOverlay[];
  lang: Lang;
  selectedId: string | null;
  onSelect: (stand: Stand) => void;
  // --- mode organisateur ---
  draggable?: boolean;
  onStandMove?: (stand: Stand, p: LatLng) => void;
  onZoneSelect?: (zone: Zone) => void;
  /** Si défini, la carte est en mode « toucher pour placer ». */
  onMapClick?: (p: LatLng) => void;
  ghost?: Ghost | null;
  ghostZone?: GhostZone | null;
  overlayEdit?: OverlayEdit | null;
  /** Donne accès à l'objet carte (calcul des coins initiaux de la photo). */
  onMapReady?: (map: L.Map) => void;
  /** Lieu à montrer (créneau du programme sans stand) : repère pulsant + centrage. */
  highlight?: Highlight | null;
}

export interface Highlight { lat: number; lng: number; label: string }

/** Centre la carte sur les stands du site quand on change de site. */
function FitSite({ site, stands }: { site: FairSite; stands: Stand[] }) {
  const map = useMap();
  useEffect(() => {
    // Zoom du site (19 = numéros lisibles), centré sur les stands : on fait défiler plutôt
    // que de dézoomer, sinon les pastilles se chevauchent.
    const center = stands.length > 0 ? L.latLngBounds(stands.map((s) => [s.lat, s.lng])).getCenter() : L.latLng(site.lat, site.lng);
    map.setView(center, site.zoom);
    // On ne recentre qu'au changement de site, pas à chaque ajout de stand.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, site.id]);
  return null;
}

/** Amène le stand sélectionné (recherche, fiche) dans la partie visible de la carte. */
function FocusSelected({ stand, zoom }: { stand: Stand | undefined; zoom: number }) {
  const map = useMap();
  useEffect(() => {
    if (!stand) return;
    // La fiche du stand couvre le bas de l'écran : le stand doit rester dans le haut de la carte.
    const p = L.latLng(stand.lat, stand.lng);
    if (map.getZoom() < zoom) map.setView(p, zoom, { animate: false });
    const { x: w, y: h } = map.getSize();
    const pt = map.latLngToContainerPoint(p);
    if (pt.x < 0.1 * w || pt.x > 0.9 * w || pt.y < 0.1 * h || pt.y > 0.4 * h) map.panBy([pt.x - w / 2, pt.y - 0.25 * h]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, stand?.id]);
  return null;
}

/** Centre la carte sur un lieu mis en avant (programme → « Voir sur le plan »). */
function FocusPoint({ point, zoom }: { point: Highlight | null | undefined; zoom: number }) {
  const map = useMap();
  useEffect(() => {
    if (!point) return;
    map.setView([point.lat, point.lng], Math.max(map.getZoom(), zoom), { animate: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, point?.lat, point?.lng]);
  return null;
}

function ClickToPlace({ onMapClick }: { onMapClick?: (p: LatLng) => void }) {
  const map = useMapEvents({ click: (e) => onMapClick?.({ lat: e.latlng.lat, lng: e.latlng.lng }) });
  // react-leaflet n'applique className qu'à la création : on pose la classe nous-mêmes.
  // Elle rend stands et zones « transparents » au toucher pendant le placement (voir styles.css).
  useEffect(() => {
    const container = map.getContainer();
    container.classList.toggle("placing", !!onMapClick);
    if (!onMapClick) return;
    const placeAtCenter = (event: KeyboardEvent) => {
      if (event.target !== container || event.key !== "Enter") return;
      event.preventDefault();
      const { lat, lng } = map.getCenter();
      onMapClick({ lat, lng });
    };
    container.addEventListener("keydown", placeAtCenter);
    return () => container.removeEventListener("keydown", placeAtCenter);
  }, [map, onMapClick]);
  return null;
}

function MapReady({ onMapReady }: { onMapReady?: (map: L.Map) => void }) {
  const map = useMap();
  useEffect(() => { onMapReady?.(map); }, [map, onMapReady]);
  // Quand un panneau apparaît ou disparaît, la carte change de taille : Leaflet doit le savoir,
  // sinon il laisse une bande grise sans tuiles.
  useEffect(() => {
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(map.getContainer());
    return () => observer.disconnect();
  }, [map]);
  return null;
}

function standIcon(color: string, text: string, selected: boolean, ghost = false) {
  const marker = document.createElement("span");
  const w = pinWidth(text);
  const cls = `stand-pin${selected ? " selected" : ""}${ghost ? " ghost" : ""}`;
  marker.className = cls;
  marker.style.backgroundColor = color;
  marker.style.width = `${w}px`;
  marker.textContent = text;
  return L.divIcon({
    className: "",
    html: marker,
    iconSize: [w, PIN_HEIGHT],
    iconAnchor: [w / 2, PIN_HEIGHT / 2],
  });
}

const handleIcon = (text: string) =>
  L.divIcon({ className: "", html: `<span class="corner-handle">${text}</span>`, iconSize: [44, 44], iconAnchor: [22, 22] });

export function FairMapView(props: Props) {
  const { site, siteStands, stands, zones, categories, pois, overlays = [], lang, selectedId, onSelect } = props;
  const colorOf = useMemo(() => new Map(categories.map((c) => [c.key, categoryColor(c.color)])), [categories]);
  const catLabel = useMemo(() => new Map(categories.map((c) => [c.key, label(c.labels, lang)])), [categories, lang]);
  const placing = !!props.onMapClick;
  const zoneLabel = useCallback((z: Zone) => z.label ?? ZONE_LABELS[z.type][lang], [lang]);

  return (
    <MapContainer center={[site.lat, site.lng]} zoom={site.zoom} className="map" zoomControl>
      <TileLayer
        className="fl-tiles"
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">contributeurs OpenStreetMap</a>'
        maxZoom={19}
      />
      <FitSite site={site} stands={siteStands} />
      <FocusSelected stand={siteStands.find((s) => s.id === selectedId)} zoom={site.zoom} />
      <FocusPoint point={props.highlight} zoom={site.zoom} />
      <MapReady onMapReady={props.onMapReady} />
      <ClickToPlace onMapClick={props.onMapClick} />

      {overlays.map((o) => (
        <RotatedImage key={o.id} url={o.imageUrl} corners={o} opacity={o.opacity} />
      ))}

      {zones.map((z) => {
        // Contour en tirets sans remplissage (l'intérieur reste cliquable) ; le nom est posé par ZoneLabels.
        const color = resolveColor(ZONE_COLORS[z.type]);
        const style = { color, weight: 2, opacity: 1, dashArray: "6 5", fillColor: color, fillOpacity: 0 };
        const handlers = props.onZoneSelect && !placing ? { click: () => props.onZoneSelect!(z) } : {};
        return z.shape.kind === "circle" ? (
          <Circle key={z.id} center={[z.shape.lat, z.shape.lng]} radius={z.shape.radiusM} pathOptions={style} eventHandlers={handlers} interactive={!placing} />
        ) : (
          <Rectangle key={z.id} bounds={[[z.shape.south, z.shape.west], [z.shape.north, z.shape.east]]} pathOptions={style} eventHandlers={handlers} interactive={!placing} />
        );
      })}

      <ZoneLabels zones={zones} stands={stands} labelOf={zoneLabel} lang={lang} />

      {props.ghostZone && (
        <Circle
          center={[props.ghostZone.lat, props.ghostZone.lng]}
          radius={props.ghostZone.radiusM}
          pathOptions={{ color: resolveColor(ZONE_COLORS[props.ghostZone.type]), weight: 2, dashArray: "6 5", fillOpacity: 0 }}
          interactive={false}
        />
      )}

      {pois.map((p) => (
        <CircleMarker
          key={p.id}
          center={[p.lat, p.lng]}
          radius={p.partner ? 9 : 6}
          className="poi-dot"
          pathOptions={{ weight: 2, fillColor: resolveColor(POI_COLORS[p.category]), fillOpacity: 1 }}
        >
          <Tooltip>{p.name}</Tooltip>
        </CircleMarker>
      ))}

      {stands.map((s) => (
        <Marker
          key={s.id}
          position={[s.lat, s.lng]}
          icon={standIcon(colorOf.get(s.category) ?? "var(--cat-none)", shortSlot(s.slot) || "•", s.id === selectedId)}
          draggable={!!props.draggable && !placing}
          interactive={!placing}
          eventHandlers={{
            click: () => onSelect(s),
            dragend: (e) => {
              const p = (e.target as L.Marker).getLatLng();
              props.onStandMove?.(s, { lat: p.lat, lng: p.lng });
            },
          }}
          title={`${s.name} — ${catLabel.get(s.category) ?? ""}`}
        />
      ))}

      {props.highlight && (
        <CircleMarker
          center={[props.highlight.lat, props.highlight.lng]}
          radius={16}
          className="program-highlight"
          pathOptions={{ weight: 3, dashArray: "6 5", fillOpacity: 0 }}
          interactive={false}
        >
          <Tooltip permanent direction="top" offset={[0, -14]}>{props.highlight.label}</Tooltip>
        </CircleMarker>
      )}

      {props.ghost && (
        <Marker position={[props.ghost.lat, props.ghost.lng]} icon={standIcon(props.ghost.color, props.ghost.text || "＋", true, true)} interactive={false} />
      )}

      {props.overlayEdit && (
        <>
          {(["topLeft", "topRight", "bottomLeft"] as const).map((corner) => (
            <Marker
              key={corner}
              position={[props.overlayEdit!.corners[corner].lat, props.overlayEdit!.corners[corner].lng]}
              icon={handleIcon(corner === "topLeft" ? "1" : corner === "topRight" ? "2" : "3")}
              draggable
              eventHandlers={{
                drag: (e) => {
                  const p = (e.target as L.Marker).getLatLng();
                  props.overlayEdit!.onChange(corner, { lat: p.lat, lng: p.lng });
                },
              }}
            />
          ))}
        </>
      )}
    </MapContainer>
  );
}

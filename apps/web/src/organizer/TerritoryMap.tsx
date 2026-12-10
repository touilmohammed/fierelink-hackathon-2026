/** Petite carte du territoire : un repère cyan par site de chaque foire de l'espace organisateur. */
import L from "leaflet";
import { useEffect } from "react";
import { CircleMarker, MapContainer, TileLayer, Tooltip, useMap } from "react-leaflet";
import type { DemoFair } from "../demoFair";

function Fit({ fairs }: { fairs: DemoFair[] }) {
  const map = useMap();
  useEffect(() => {
    const pts = fairs.flatMap((f) => f.sites.map((s) => [s.lat, s.lng] as [number, number]));
    if (pts.length) map.fitBounds(L.latLngBounds(pts), { padding: [28, 28], maxZoom: 9 });
  }, [map, fairs]);
  return null;
}

export function TerritoryMap({ fairs, currentKey, onPick }: { fairs: DemoFair[]; currentKey: string; onPick: (f: DemoFair) => void }) {
  return (
    <MapContainer className="map territory-map" center={[41.5, 9.1]} zoom={6} scrollWheelZoom={false} attributionControl>
      <TileLayer
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">contributeurs OpenStreetMap</a>'
        maxZoom={19}
      />
      <Fit fairs={fairs} />
      {fairs.flatMap((f) => f.sites.map((s) => (
        <CircleMarker
          key={`${f.key}-${s.id}`} center={[s.lat, s.lng]} radius={f.key === currentKey ? 10 : 8}
          pathOptions={{ color: "#ffffff", weight: 2, fillColor: f.key === currentKey ? "#00c8e8" : "#d9a441", fillOpacity: 0.95 }}
          eventHandlers={{ click: () => onPick(f) }}
        >
          <Tooltip direction="top">{f.name} · {s.name}</Tooltip>
        </CircleMarker>
      )))}
    </MapContainer>
  );
}

/**
 * Noms des zones sur la carte, placés pour ne jamais recouvrir un repère numéroté.
 * À chaque déplacement ou zoom : on essaie le centre de la zone, puis au-dessus, en dessous,
 * à droite, à gauche et en diagonale. Si aucune place n'est libre, la zone prend une lettre
 * (A, B…) et son nom passe dans une petite légende en bas de la carte.
 */
import type { Lang, Stand, Zone } from "@fierelink/shared";
import { shortSlot } from "../lib";
import L from "leaflet";
import { useCallback, useEffect, useState } from "react";
import { Marker, useMapEvents } from "react-leaflet";

export const PIN_HEIGHT = 26;
/** Largeur d'un repère numéroté (« 51-53 » a besoin de plus de place que « 4 »). */
export function pinWidth(text: string): number {
  return text.length > 3 ? 48 : text.length === 3 ? 38 : 30;
}

interface Box { x: number; y: number; w: number; h: number }
interface Placed { id: string; text: string; lat: number; lng: number; w: number; h: number; key?: string }

const LABEL_H = 24;
const KEY_W = 26;
const GAP = 4;
const MARGIN = 3;

const overlaps = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const around = (cx: number, cy: number, w: number, h: number): Box => ({ x: cx - w / 2, y: cy - h / 2, w, h });

let canvas: CanvasRenderingContext2D | null | undefined;
function textWidth(text: string): number {
  if (canvas === undefined) canvas = document.createElement("canvas").getContext("2d");
  if (!canvas) return text.length * 9;
  const family = getComputedStyle(document.documentElement).getPropertyValue("--sans").trim() || "sans-serif";
  canvas.font = `700 15px ${family}`;
  return canvas.measureText(text).width;
}

interface Props { zones: Zone[]; stands: Stand[]; labelOf: (zone: Zone) => string; lang: Lang }

export function ZoneLabels({ zones, stands, labelOf }: Props) {
  const [placed, setPlaced] = useState<Placed[]>([]);

  const place = useCallback((map: L.Map) => {
    // Carte démontée (changement d'écran) : ses panneaux n'existent plus, rien à placer.
    if (!map.getPane("mapPane")?.isConnected) return;
    const pt = (lat: number, lng: number) => map.latLngToContainerPoint([lat, lng]);
    const taken: Box[] = stands.map((s) => {
      const p = pt(s.lat, s.lng);
      const w = pinWidth(shortSlot(s.slot) || "•") + 2 * MARGIN;
      return around(p.x, p.y, w, PIN_HEIGHT + 2 * MARGIN);
    });
    let letter = 0;
    const result = zones.map((zone): Placed => {
      const text = labelOf(zone);
      let left: number, right: number, top: number, bottom: number, cx: number, cy: number;
      if (zone.shape.kind === "circle") {
        const c = pt(zone.shape.lat, zone.shape.lng);
        const r = Math.abs(c.y - pt(zone.shape.lat + zone.shape.radiusM / 111_320, zone.shape.lng).y);
        [cx, cy, left, right, top, bottom] = [c.x, c.y, c.x - r, c.x + r, c.y - r, c.y + r];
      } else {
        const nw = pt(zone.shape.north, zone.shape.west);
        const se = pt(zone.shape.south, zone.shape.east);
        [left, right, top, bottom] = [nw.x, se.x, nw.y, se.y];
        [cx, cy] = [(left + right) / 2, (top + bottom) / 2];
      }
      const candidates = (w: number, h: number): Box[] => [
        around(cx, cy, w, h),
        around(cx, top - GAP - h / 2, w, h),
        around(cx, bottom + GAP + h / 2, w, h),
        around(right + GAP + w / 2, cy, w, h),
        around(left - GAP - w / 2, cy, w, h),
        around(right + w / 2, top - h / 2, w, h),
        around(left - w / 2, top - h / 2, w, h),
        around(right + w / 2, bottom + h / 2, w, h),
        around(left - w / 2, bottom + h / 2, w, h),
      ];
      const w = Math.ceil(textWidth(text)) + 12;
      let box = candidates(w, LABEL_H).find((b) => !taken.some((t) => overlaps(b, t)));
      let key: string | undefined;
      if (!box) {
        key = String.fromCharCode(65 + (letter++ % 26));
        const keyBoxes = candidates(KEY_W, LABEL_H);
        box = keyBoxes.find((b) => !taken.some((t) => overlaps(b, t))) ?? keyBoxes[1];
      }
      taken.push(box);
      const at = map.containerPointToLatLng([box.x + box.w / 2, box.y + box.h / 2]);
      return { id: zone.id, text, lat: at.lat, lng: at.lng, w: box.w, h: box.h, key };
    });
    setPlaced(result);
  }, [zones, stands, labelOf]);

  const map = useMapEvents({ moveend: () => place(map), zoomend: () => place(map) });
  useEffect(() => {
    let active = true;
    place(map);
    // Les largeurs dépendent de la police : on recalcule une fois qu'elle est chargée.
    void document.fonts?.ready.then(() => { if (active) place(map); });
    return () => { active = false; };
  }, [map, place]);

  const keyed = placed.filter((p) => p.key);
  return (
    <>
      {placed.map((p) => (
        <Marker key={p.id} position={[p.lat, p.lng]} interactive={false} keyboard={false} zIndexOffset={-1000}
          icon={L.divIcon({
            className: "",
            html: `<span class="zone-label${p.key ? " zone-key" : ""}" style="width:${p.w}px;height:${p.h}px">${escapeHtml(p.key ?? p.text)}</span>`,
            iconSize: [p.w, p.h],
            iconAnchor: [p.w / 2, p.h / 2],
          })} />
      ))}
      {keyed.length > 0 && (
        <ul className="zone-legend">
          {keyed.map((p) => <li key={p.id}><span className="zone-key">{p.key}</span>{p.text}</li>)}
        </ul>
      )}
    </>
  );
}

function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

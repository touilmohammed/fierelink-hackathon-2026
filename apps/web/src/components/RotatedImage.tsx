/**
 * Photo du plan papier posée sur la carte et calée par 3 coins (haut-gauche, haut-droit,
 * bas-gauche) : une transformation affine gère l'échelle, la rotation et une photo un peu de biais.
 * Même principe que Leaflet.ImageOverlay.Rotated, réécrit en module autonome.
 */
import type { LatLng } from "@fierelink/shared";
import L from "leaflet";
import { useEffect, useRef } from "react";
import { useMap } from "react-leaflet";

export interface Corners { topLeft: LatLng; topRight: LatLng; bottomLeft: LatLng }

class RotatedImageLayer extends L.Layer {
  private img = document.createElement("img");

  constructor(url: string, private corners: Corners, opacity: number) {
    super();
    this.img.src = url;
    this.img.alt = "";
    this.img.className = "plan-photo";
    this.img.style.opacity = String(opacity);
  }

  onAdd(map: L.Map): this {
    map.getPane("planPhoto")!.appendChild(this.img);
    map.on("zoomend viewreset", this.reset, this);
    map.on("zoomstart", this.hide, this);
    this.img.onload = () => this.reset();
    this.reset();
    return this;
  }

  onRemove(map: L.Map): this {
    this.img.remove();
    map.off("zoomend viewreset", this.reset, this);
    map.off("zoomstart", this.hide, this);
    return this;
  }

  update(url: string, corners: Corners, opacity: number) {
    if (this.img.src !== url) this.img.src = url;
    this.corners = corners;
    this.img.style.opacity = String(opacity);
    this.reset();
  }

  private hide() {
    this.img.style.visibility = "hidden"; // évite un saut visuel pendant l'animation de zoom
  }

  private reset() {
    const map = this._map;
    const w = this.img.naturalWidth;
    const h = this.img.naturalHeight;
    if (!map || !w || !h) return;
    const tl = map.latLngToLayerPoint(this.corners.topLeft);
    const vx = map.latLngToLayerPoint(this.corners.topRight).subtract(tl);
    const vy = map.latLngToLayerPoint(this.corners.bottomLeft).subtract(tl);
    Object.assign(this.img.style, {
      width: `${w}px`,
      height: `${h}px`,
      transform: `matrix(${vx.x / w}, ${vx.y / w}, ${vy.x / h}, ${vy.y / h}, ${tl.x}, ${tl.y})`,
      visibility: "visible",
    });
  }
}

export function RotatedImage({ url, corners, opacity }: { url: string; corners: Corners; opacity: number }) {
  const map = useMap();
  const layer = useRef<RotatedImageLayer | null>(null);

  useEffect(() => {
    if (!map.getPane("planPhoto")) map.createPane("planPhoto").style.zIndex = "350"; // sous les zones et stands
    const l = new RotatedImageLayer(url, corners, opacity).addTo(map);
    layer.current = l;
    return () => { l.remove(); layer.current = null; };
    // Création unique ; les changements passent par update() ci-dessous.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map]);

  useEffect(() => {
    layer.current?.update(url, corners, opacity);
  }, [url, corners, opacity]);

  return null;
}

/** Coins initiaux : la photo occupe le centre de la vue, en gardant ses proportions. */
export function initialCorners(map: L.Map, imgW: number, imgH: number): Corners {
  const size = map.getSize();
  const scale = Math.min((size.x * 0.8) / imgW, (size.y * 0.6) / imgH);
  const w = imgW * scale;
  const h = imgH * scale;
  const x0 = (size.x - w) / 2;
  const y0 = (size.y - h) / 2;
  const toLatLng = (x: number, y: number) => {
    const p = map.containerPointToLatLng([x, y]);
    return { lat: p.lat, lng: p.lng };
  };
  return { topLeft: toLatLng(x0, y0), topRight: toLatLng(x0 + w, y0), bottomLeft: toLatLng(x0, y0 + h) };
}

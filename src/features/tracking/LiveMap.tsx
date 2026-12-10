import { useEffect, useRef, useState } from "react";
import * as L from "leaflet";
import { LocateFixed } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Point } from "./model";

export default function LiveMap({
  points,
  follow,
  onUnavailable,
}: {
  points: Point[];
  follow: boolean;
  onUnavailable: () => void;
}) {
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const marker = useRef<L.Marker | null>(null);
  const circle = useRef<L.Circle | null>(null);
  const trail = useRef<L.Polyline | null>(null);
  const latest = useRef(points);
  latest.current = points;
  const pannedRef = useRef(false);
  const [panned, setPanned] = useState(false);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!container.current) return;
    const last = latest.current.at(-1);
    const map = L.map(container.current, {
      scrollWheelZoom: true,
      zoomSnap: 0.25,
      wheelPxPerZoomLevel: 120,
    }).setView(last ? [last.lat, last.lng] : [-26.237, 27.915], 16);
    mapRef.current = map;
    const tiles = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map);
    const timer = setTimeout(onUnavailable, 20000);
    tiles.once("load", () => clearTimeout(timer));
    let failed = 0;
    tiles.on("tileerror", () => {
      if (++failed >= 4) {
        clearTimeout(timer);
        onUnavailable();
      }
    });
    const theme = getComputedStyle(document.documentElement);
    trail.current = L.polyline([], {
      color: theme.getPropertyValue("--primary").trim(),
      weight: 4,
    }).addTo(map);
    circle.current = L.circle([0, 0], {
      radius: 0,
      color: theme.getPropertyValue("--success").trim(),
      fillOpacity: 0.14,
      weight: 1,
    });
    marker.current = L.marker([0, 0], {
      icon: L.divIcon({ className: "live-position-pin", iconSize: [20, 20], iconAnchor: [10, 10] }),
    });
    const pan = () => {
      pannedRef.current = true;
      setPanned(true);
    };
    map.on("dragstart", pan);
    const userZoom = () => pan();
    container.current.addEventListener("wheel", userZoom, { passive: true });
    const element = container.current;
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(element);
    setReady(true);
    return () => {
      clearTimeout(timer);
      observer.disconnect();
      element.removeEventListener("wheel", userZoom);
      map.remove();
      mapRef.current = null;
    };
  }, [onUnavailable]);
  useEffect(() => {
    const last = points.at(-1),
      map = mapRef.current;
    if (!last || !map || !ready) return;
    const coords: L.LatLngTuple = [last.lat, last.lng];
    marker.current?.setLatLng(coords).addTo(map);
    circle.current?.setLatLng(coords).setRadius(Math.max(0, last.accuracy)).addTo(map);
    trail.current?.setLatLngs(points.slice(-500).map((p) => [p.lat, p.lng] as L.LatLngTuple));
    if (follow && !pannedRef.current) map.panTo(coords, { animate: false });
  }, [points, follow, ready]);
  return (
    <>
      <div ref={container} className="live-map" role="region" aria-label="Live GPS map" />
      {panned && points.length > 0 && (
        <Button
          variant="secondary"
          className="map-recenter"
          onClick={() => {
            const last = latest.current.at(-1);
            if (!last) return;
            pannedRef.current = false;
            setPanned(false);
            mapRef.current?.panTo([last.lat, last.lng]);
          }}
        >
          <LocateFixed />
          Re-center
        </Button>
      )}
    </>
  );
}

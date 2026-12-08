import { useEffect, useRef, useState } from "react";
import * as maplibregl from "maplibre-gl";
import type { GeoJSONSource } from "maplibre-gl";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import { LocateFixed } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Point } from "./model";
import { accuracyRing } from "./trip";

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
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markerRef = useRef<maplibregl.Marker | null>(null);
  const latest = useRef(points);
  latest.current = points;
  const [ready, setReady] = useState(false);
  const [panned, setPanned] = useState(false);
  const pannedRef = useRef(false);

  useEffect(() => {
    if (!container.current) return;
    let map: maplibregl.Map;
    try {
      maplibregl.setWorkerUrl(workerUrl);
      const last = latest.current.at(-1);
      map = new maplibregl.Map({
        container: container.current,
        style: "https://tiles.openfreemap.org/styles/positron",
        center: last ? [last.lng, last.lat] : [27.915, -26.237],
        zoom: 16,
        attributionControl: { compact: true },
      });
    } catch {
      onUnavailable();
      return;
    }
    mapRef.current = map;
    const timer = setTimeout(() => {
      if (!map.isStyleLoaded()) onUnavailable();
    }, 20000);
    map.on("load", () => {
      clearTimeout(timer);
      const theme = getComputedStyle(document.documentElement);
      const primary = theme.getPropertyValue("--primary").trim();
      const success = theme.getPropertyValue("--success").trim();
      // Convert semantic CSS colors for MapLibre's paint parser.
      const canvas = document.createElement("canvas");
      const context = canvas.getContext("2d");
      const color = (token: string) => {
        if (!context) return token;
        context.fillStyle = token;
        context.fillRect(0, 0, 1, 1);
        const channels = context.getImageData(0, 0, 1, 1).data;
        return `rgb(${channels[0]}, ${channels[1]}, ${channels[2]})`;
      };
      map.addSource("trip", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      map.addSource("accuracy", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });
      map.addLayer({
        id: "accuracy-fill",
        type: "fill",
        source: "accuracy",
        paint: { "fill-color": color(success), "fill-opacity": 0.14 },
      });
      map.addLayer({
        id: "accuracy-outline",
        type: "line",
        source: "accuracy",
        paint: { "line-color": color(success), "line-opacity": 0.5, "line-width": 1 },
      });
      map.addLayer({
        id: "trip-trail",
        type: "line",
        source: "trip",
        layout: { "line-join": "round", "line-cap": "round" },
        paint: { "line-color": color(primary), "line-width": 4 },
      });
      const pin = document.createElement("div");
      pin.className = "live-position-pin";
      pin.setAttribute("aria-label", "Current GPS position");
      markerRef.current = new maplibregl.Marker({ element: pin });
      setReady(true);
    });
    map.on("dragstart", () => {
      pannedRef.current = true;
      setPanned(true);
    });
    map.on("zoomstart", (event) => {
      if (event.originalEvent) {
        pannedRef.current = true;
        setPanned(true);
      }
    });
    const observer = new ResizeObserver(() => map.resize());
    observer.observe(container.current);
    return () => {
      clearTimeout(timer);
      observer.disconnect();
      markerRef.current?.remove();
      markerRef.current = null;
      mapRef.current = null;
      map.remove();
    };
  }, [onUnavailable]);

  useEffect(() => {
    const map = mapRef.current;
    const last = points.at(-1);
    if (!ready || !map || !last) return;
    const recent = points.slice(-500).map((p) => [p.lng, p.lat]);
    if (recent.length === 1) recent.push([last.lng, last.lat]);
    (map.getSource("trip") as GeoJSONSource).setData({
      type: "Feature",
      properties: {},
      geometry: { type: "LineString", coordinates: recent },
    });
    (map.getSource("accuracy") as GeoJSONSource).setData({
      type: "Feature",
      properties: {},
      geometry: { type: "Polygon", coordinates: [accuracyRing(last)] },
    });
    markerRef.current?.setLngLat([last.lng, last.lat]).addTo(map);
    if (follow && !pannedRef.current) map.easeTo({ center: [last.lng, last.lat], duration: 500 });
  }, [points, follow, ready]);

  return (
    <>
      <div ref={container} className="live-map" aria-label="Live GPS map" />
      {panned && points.length > 0 && (
        <Button
          variant="secondary"
          className="map-recenter"
          onClick={() => {
            const last = latest.current.at(-1);
            if (!last) return;
            pannedRef.current = false;
            setPanned(false);
            mapRef.current?.easeTo({ center: [last.lng, last.lat], duration: 500 });
          }}
        >
          <LocateFixed />
          Recenter
        </Button>
      )}
    </>
  );
}

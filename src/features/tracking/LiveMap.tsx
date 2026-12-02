import { useEffect, useRef } from "react";
import L from "leaflet";
import { MapContainer, Polyline, CircleMarker, Popup, Marker, useMap } from "react-leaflet";
import { setWorkerUrl } from "maplibre-gl";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import { maplibreGL } from "@maplibre/maplibre-gl-leaflet";
import { shieldMarkup, type Point } from "./model";
setWorkerUrl(workerUrl);
function MapLayers({ points, follow }: { points: Point[]; follow: boolean }) {
  const map = useMap();
  const installed = useRef(false);
  useEffect(() => {
    if (installed.current) return;
    installed.current = true;
    const layer = maplibreGL({ style: "https://tiles.openfreemap.org/styles/dark" }).addTo(map);
    map.attributionControl.addAttribution(
      '<a href="https://openfreemap.org">OpenFreeMap</a> © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    );
    return () => {
      map.removeLayer(layer);
      installed.current = false;
    };
  }, [map]);
  const last = points.at(-1);
  useEffect(() => {
    if (last && follow) map.panTo([last.lat, last.lng], { animate: true });
  }, [map, last, follow]);
  return (
    <>
      <Polyline
        positions={points.map((p) => [p.lat, p.lng] as [number, number])}
        pathOptions={{ className: "route-glow", color: "var(--primary)", weight: 4 }}
      />
      {points
        .filter((_, i) => i % 5 === 0)
        .map((p) => (
          <CircleMarker
            key={p.id}
            center={[p.lat, p.lng]}
            radius={4}
            pathOptions={{
              color: "var(--primary)",
              fillColor: "var(--background)",
              fillOpacity: 1,
            }}
          >
            <Popup>
              {new Date(p.recorded_at).toLocaleTimeString()} · {p.speed_kmh.toFixed(1)} km/h
            </Popup>
          </CircleMarker>
        ))}
      {last && (
        <Marker
          position={[last.lat, last.lng]}
          icon={L.divIcon({
            html: shieldMarkup,
            className: "shield-pin",
            iconSize: [34, 52],
            iconAnchor: [17, 26],
          })}
        >
          <Popup>Live position · ±{Math.round(last.accuracy)} m</Popup>
        </Marker>
      )}
    </>
  );
}
export default function LiveMap({ points, follow }: { points: Point[]; follow: boolean }) {
  const p = points.at(-1);
  return (
    <MapContainer
      center={p ? [p.lat, p.lng] : [-26.237, 27.915]}
      zoom={16}
      zoomControl
      className="live-map"
    >
      <MapLayers points={points} follow={follow} />
    </MapContainer>
  );
}

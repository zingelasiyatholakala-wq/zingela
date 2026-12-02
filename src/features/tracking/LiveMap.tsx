import { useEffect } from "react";
import L from "leaflet";
import { MapContainer, Polyline, CircleMarker, Popup, Marker, useMap, TileLayer } from "react-leaflet";
import { shieldMarkup, type Point } from "./model";
function MapLayers({ points, follow }: { points: Point[]; follow: boolean }) {
  const map = useMap();
  useEffect(() => {
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(map.getContainer());
    return () => observer.disconnect();
  }, [map]);
  const last = points.at(-1);
  useEffect(() => {
    if (last && follow) map.panTo([last.lat, last.lng], { animate: true });
  }, [map, last, follow]);
  return (
    <>
      <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" attribution={'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'} />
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

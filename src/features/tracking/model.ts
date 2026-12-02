export type TravelMode = "Stationary" | "Walking" | "Running" | "Cycling" | "In vehicle";
export interface Point {
  id: string;
  lat: number;
  lng: number;
  speed_kmh: number;
  travel_mode: TravelMode;
  accuracy: number;
  battery: number | null;
  recorded_at: string;
}
export interface TrackingSession {
  id: string;
  write_token: string;
  expires_at: string;
}
export const SESSION_HOURS = 8;
export function travelMode(speed: number): TravelMode {
  if (speed < 1.5) return "Stationary";
  if (speed < 7) return "Walking";
  if (speed < 15) return "Running";
  if (speed <= 28) return "Cycling";
  return "In vehicle";
}
export function haversine(a: Pick<Point, "lat" | "lng">, b: Pick<Point, "lat" | "lng">) {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad,
    dLng = (b.lng - a.lng) * rad;
  const x =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
}
export function totalDistance(points: Point[]) {
  return points.reduce((sum, p, i) => {
    const prev = points[i - 1];
    return sum + (prev ? haversine(prev, p) : 0);
  }, 0);
}
export function sessionExpired(expiresAt: string, now = Date.now()) {
  return new Date(expiresAt).getTime() <= now;
}
export const SOWETO_ROUTE = [
  [-26.2384, 27.9097],
  [-26.2381, 27.9106],
  [-26.2378, 27.9115],
  [-26.2374, 27.9124],
  [-26.2371, 27.9134],
  [-26.2367, 27.9143],
  [-26.2363, 27.9152],
  [-26.2359, 27.9161],
  [-26.2355, 27.917],
  [-26.2351, 27.9178],
  [-26.2347, 27.9185],
  [-26.2343, 27.9192],
  [-26.2339, 27.9198],
  [-26.2335, 27.9205],
  [-26.2331, 27.9212],
  [-26.2327, 27.9219],
] as const;
export const shieldMarkup =
  '<svg viewBox="0 0 100 160" xmlns="http://www.w3.org/2000/svg"><path d="M50 4C22 26 9 49 10 80c1 32 17 56 40 76 23-20 39-44 40-76C91 49 78 26 50 4Z" fill="var(--card)" stroke="var(--primary)" stroke-width="3"/><path d="M50 15v130" stroke="var(--primary)" stroke-width="2"/><path d="M34 48h32M34 61h32M34 74h32M34 87h32M34 100h32M34 113h32" stroke="var(--primary)" stroke-width="4"/><path d="m28 60-7 20 7 20m44-40 7 20-7 20" fill="none" stroke="var(--primary)" stroke-width="2"/></svg>';

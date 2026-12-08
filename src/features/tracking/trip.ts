import type { Point } from "./model";

export function countdown(expiresAt: string, now: number) {
  const remaining = Math.max(0, Math.ceil((Date.parse(expiresAt) - now) / 1000));
  if (!Number.isFinite(remaining)) return "00:00:00";
  return [Math.floor(remaining / 3600), Math.floor((remaining % 3600) / 60), remaining % 60]
    .map((value) => String(value).padStart(2, "0"))
    .join(":");
}

export function tripViewingUrl(sessionId: string, origin: string) {
  const url = new URL("/", origin);
  url.searchParams.set("session", sessionId);
  url.searchParams.set("mode", "view");
  return url.toString();
}

export function whatsappTripUrl(shareUrl: string) {
  return `https://wa.me/?text=${encodeURIComponent(`Sawubona — I'm sharing my live trip with you on Zingela. Track me here: ${shareUrl} (Private link · auto-expires in 8 hours).`)}`;
}

export const safeArrivalUrl = `https://wa.me/?text=${encodeURIComponent("Made it safely! My Zingela live tracking link has been closed.")}`;

export async function copyViewingLink(url: string, device: Pick<Navigator, "clipboard" | "share">) {
  try {
    await device.clipboard.writeText(url);
    return "copied" as const;
  } catch {
    if (!device.share) throw new Error("Copy unavailable. Use Share on WhatsApp instead.");
    await device.share({ title: "Zingela live trip", url });
    return "shared" as const;
  }
}

export function accuracyRing(point: Pick<Point, "lat" | "lng" | "accuracy">): [number, number][] {
  const radius = Math.max(0, point.accuracy) / 6371000;
  const lat = (point.lat * Math.PI) / 180;
  const lng = (point.lng * Math.PI) / 180;
  return Array.from({ length: 65 }, (_, i) => {
    const angle = ((i % 64) / 64) * Math.PI * 2;
    const y = Math.asin(
      Math.sin(lat) * Math.cos(radius) + Math.cos(lat) * Math.sin(radius) * Math.cos(angle),
    );
    const x =
      lng +
      Math.atan2(
        Math.sin(angle) * Math.sin(radius) * Math.cos(lat),
        Math.cos(radius) - Math.sin(lat) * Math.sin(y),
      );
    return [(x * 180) / Math.PI, (y * 180) / Math.PI];
  });
}

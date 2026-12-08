import { describe, expect, it, vi } from "vitest";
import {
  accuracyRing,
  copyViewingLink,
  countdown,
  safeArrivalUrl,
  tripViewingUrl,
  whatsappTripUrl,
} from "@/features/tracking/trip";
import { haversine } from "@/features/tracking/model";

describe("live trip", () => {
  it("counts down an eight-hour session and clamps at expiry", () => {
    const now = Date.UTC(2026, 11, 8);
    const expiry = new Date(now + 8 * 3600000).toISOString();
    expect(countdown(expiry, now)).toBe("08:00:00");
    expect(countdown(expiry, now + 1000)).toBe("07:59:59");
    expect(countdown(expiry, now + 8 * 3600000)).toBe("00:00:00");
    expect(countdown(expiry, now + 9 * 3600000)).toBe("00:00:00");
  });
  it("shares only the viewing capability, never a device token", () => {
    const link = tripViewingUrl(
      "b0fec5ce-2ab1-45a8-b12d-6e474bbe2573",
      "https://zingela.lovable.app",
    );
    const message = new URL(whatsappTripUrl(link)).searchParams.get("text");
    expect(link).toBe(
      "https://zingela.lovable.app/?session=b0fec5ce-2ab1-45a8-b12d-6e474bbe2573&mode=view",
    );
    expect(message).toContain(link);
    expect(new URL(link).searchParams.has("write_token")).toBe(false);
    expect(new URL(safeArrivalUrl).searchParams.get("text")).not.toContain("session=");
  });
  it("falls back to native sharing when copying fails", async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    const device = {
      clipboard: { writeText: vi.fn().mockRejectedValue(new Error("blocked")) },
      share,
    } as unknown as Pick<Navigator, "clipboard" | "share">;
    expect(await copyViewingLink("https://zingela.lovable.app/?mode=view", device)).toBe("shared");
    expect(share).toHaveBeenCalledWith({
      title: "Zingela live trip",
      url: "https://zingela.lovable.app/?mode=view",
    });
  });
  it("scales the accuracy circle in GPS metres", () => {
    const point = { lat: -26.2384, lng: 27.9097, accuracy: 30 };
    const ring = accuracyRing(point);
    const first = ring[0];
    if (!first) throw new Error("Missing circle");
    expect(haversine(point, { lng: first[0], lat: first[1] }) * 1000).toBeCloseTo(30, 1);
    expect(ring.at(-1)).toEqual(first);
  });
});

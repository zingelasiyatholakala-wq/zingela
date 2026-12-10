import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { SosControl } from "@/features/tracking/SosControl";
import {
  compassHeading,
  sosHoldComplete,
  sosWhatsappUrl,
  validSessionHours,
} from "@/features/tracking/trip";
import type { Point } from "@/features/tracking/model";
const point: Point = {
  id: "p",
  lat: 0,
  lng: 0,
  accuracy: 10,
  battery: null,
  speed_kmh: 4,
  travel_mode: "Walking",
  recorded_at: "2026-12-10T10:30:00Z",
};
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});
describe("manual trip safety", () => {
  it("allows only the requested 1, 4 and 8 hour durations", () => {
    for (const hours of [1, 4, 8]) expect(validSessionHours(hours)).toBe(true);
    for (const hours of [0, 2, 9, NaN]) expect(validSessionHours(hours)).toBe(false);
  });
  it("requires a full two second hold", () => {
    expect(sosHoldComplete(100, 2099)).toBe(false);
    expect(sosHoldComplete(100, 2100)).toBe(true);
  });
  it("cancels an early keyboard release, then triggers after a full hold", () => {
    vi.useFakeTimers();
    const trigger = vi.fn().mockResolvedValue(undefined);
    render(
      <SosControl
        active
        viewer={false}
        sos={false}
        last={point}
        onTrigger={trigger}
        onClear={vi.fn()}
      />,
    );
    const button = screen.getByRole("button", { name: "Hold for SOS" });
    fireEvent.keyDown(button, { key: " " });
    act(() => vi.advanceTimersByTime(1999));
    fireEvent.keyUp(button, { key: " " });
    act(() => vi.advanceTimersByTime(100));
    expect(trigger).not.toHaveBeenCalled();
    fireEvent.keyDown(button, { key: "Enter" });
    act(() => vi.advanceTimersByTime(2001));
    expect(trigger).toHaveBeenCalledTimes(1);
  });
  it("cancels a hold on loss of focus", () => {
    vi.useFakeTimers();
    const trigger = vi.fn();
    render(
      <SosControl
        active
        viewer={false}
        sos={false}
        last={point}
        onTrigger={trigger}
        onClear={vi.fn()}
      />,
    );
    fireEvent.keyDown(screen.getByRole("button", { name: "Hold for SOS" }), { key: " " });
    fireEvent.blur(window);
    act(() => vi.advanceTimersByTime(2100));
    expect(trigger).not.toHaveBeenCalled();
  });
  it("does not give viewers a trigger and does not invent missing GPS", () => {
    const { rerender } = render(
      <SosControl active viewer sos={false} last={point} onTrigger={vi.fn()} onClear={vi.fn()} />,
    );
    expect(screen.queryByRole("button", { name: "Hold for SOS" })).toBeNull();
    rerender(
      <SosControl active viewer sos last={undefined} onTrigger={vi.fn()} onClear={vi.fn()} />,
    );
    expect(screen.queryByRole("button", { name: "Send SOS via WhatsApp" })).toBeNull();
  });
  it("shares the exact GPS coordinates without session credentials", () => {
    const message = new URL(sosWhatsappUrl({ lat: -26.2384, lng: 27.9097 })).searchParams.get(
      "text",
    );
    expect(message).toBe(
      "SOS EMERGENCY — I need help. My last GPS location: https://maps.google.com/?q=-26.2384,27.9097",
    );
  });
  it("estimates compass heading from movement, not stationary fixes", () => {
    expect(compassHeading([point])).toBeNull();
    expect(compassHeading([point, point])).toBeNull();
    expect(compassHeading([point, { ...point, lng: 1 }])).toBeCloseTo(90);
  });
});

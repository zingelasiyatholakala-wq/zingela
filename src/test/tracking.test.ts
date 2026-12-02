import { describe, it, expect } from "vitest";
import { travelMode, haversine, sessionExpired, SESSION_HOURS } from "@/features/tracking/model";
describe("Travel mode thresholds", () => {
  it("stationary below 1.5 km/h", () => expect(travelMode(1.49)).toBe("Stationary"));
  it("walking from 1.5 to below 7 km/h", () => {
    expect(travelMode(1.5)).toBe("Walking");
    expect(travelMode(6.99)).toBe("Walking");
  });
  it("running from 7 to below 15 km/h", () => {
    expect(travelMode(7)).toBe("Running");
    expect(travelMode(14.99)).toBe("Running");
  });
  it("cycling from 15 through 28 km/h", () => {
    expect(travelMode(15)).toBe("Cycling");
    expect(travelMode(28)).toBe("Cycling");
  });
  it("vehicle above 28 km/h", () => expect(travelMode(28.01)).toBe("In vehicle"));
});
it("calculates route distance using Haversine", () =>
  expect(haversine({ lat: 0, lng: 0 }, { lat: 0, lng: 1 })).toBeCloseTo(111.195, 2));
it("expires after exactly eight hours", () => {
  expect(SESSION_HOURS).toBe(8);
  const start = Date.UTC(2026, 11, 2);
  const expiry = new Date(start + 8 * 3600000).toISOString();
  expect(sessionExpired(expiry, start + 8 * 3600000 - 1)).toBe(false);
  expect(sessionExpired(expiry, start + 8 * 3600000)).toBe(true);
});

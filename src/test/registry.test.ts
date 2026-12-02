import { expect, it } from "vitest";
import { registerPhone } from "@/features/tracking/registry";
const link = "https://zingela.example/?session=609abca1-bcc8-4601-b74c-cc1710388620&mode=view";
it("ten viewers can register the same target without changing its capability", () => {
  const registrations = Array.from({length: 10}, () => registerPhone("Thabo", "+27821234567", "123456789012345", link, "https://zingela.example"));
  expect(registrations).toHaveLength(10);
  expect(new Set(registrations.map(phone => phone.link))).toEqual(new Set([link]));
});
it("phone and IMEI identifiers alone never grant location access", () => {
  expect(() => registerPhone("Thabo", "+27821234567", "123456789012345", "", "https://zingela.example")).toThrow();
});
it("rejects malformed IMEI registration", () => {
  expect(() => registerPhone("Thabo", "", "123", link, "https://zingela.example")).toThrow("15 digits");
});
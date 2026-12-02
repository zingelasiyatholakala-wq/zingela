import { it, expect } from "vitest";
import { canShare, validatePhoto } from "@/features/tracking/profile";
import { acceptanceUrl } from "@/features/tracking/invitations";
it("requires explicit consent and a name before sharing", () => {
  expect(canShare("Thabo", false)).toBe(false);
  expect(canShare("", true)).toBe(false);
  expect(canShare("Thabo", true)).toBe(true);
});
it("allows JPEG PNG WebP profile photos", () => {
  for (const type of ["image/jpeg", "image/png", "image/webp"])
    expect(() => validatePhoto({ size: 100, type })).not.toThrow();
  expect(() => validatePhoto({ size: 100, type: "image/svg+xml" })).toThrow();
});
it("rejects profile photos above 2 MB", () => {
  expect(() => validatePhoto({ size: 2097152, type: "image/jpeg" })).not.toThrow();
  expect(() => validatePhoto({ size: 2097153, type: "image/jpeg" })).toThrow();
});
it("personal invitations carry no session or device tokens", () => {
  const u = new URL(acceptanceUrl("Thabo", "https://zingela.example/?session=secret&mode=track"));
  expect(u.searchParams.get("invite")).toBe("Thabo");
  expect(u.searchParams.has("session")).toBe(false);
  expect(u.searchParams.has("mode")).toBe(false);
});

import { expect, it } from "vitest";
import { invitationUrl, viewingUrl } from "@/features/tracking/invitations";
it("phone numbers invite but do not create tracking sessions", () => {
  const u = invitationUrl(
    "+27 82 123 4567",
    "Thabo",
    "https://zingela.example/?session=private&mode=track",
  );
  expect(u.startsWith("sms:+27821234567?body=")).toBe(true);
  expect(decodeURIComponent(u)).not.toContain("session=private");
  expect(decodeURIComponent(u)).toContain("Share only if you consent");
});
it("email invitations ask recipient to allow GPS", () => {
  expect(invitationUrl("thabo@example.com", "Thabo", "https://zingela.example")).toContain(
    "mailto:thabo%40example.com",
  );
  expect(
    decodeURIComponent(invitationUrl("thabo@example.com", "Thabo", "https://zingela.example")),
  ).toContain("allow location");
});
it("rejects phone numbers as a viewing location", () => {
  expect(() => viewingUrl("+27821234567", "https://zingela.example")).toThrow();
});
it("opens only viewer links at the app origin", () => {
  expect(
    viewingUrl(
      "https://other.example/?session=609abca1-bcc8-4601-b74c-cc1710388620&mode=view",
      "https://zingela.example",
    ),
  ).toBe("https://zingela.example/?session=609abca1-bcc8-4601-b74c-cc1710388620&mode=view");
  expect(() =>
    viewingUrl(
      "https://zingela.example/?session=609abca1-bcc8-4601-b74c-cc1710388620&mode=track",
      "https://zingela.example",
    ),
  ).toThrow();
});

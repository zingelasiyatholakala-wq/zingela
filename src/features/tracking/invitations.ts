export function acceptanceUrl(name: string, appUrl: string) {
  const base = new URL(appUrl);
  base.search = "";
  base.hash = "";
  base.searchParams.set("invite", name.trim().slice(0, 80) || "Guest");
  return base.toString();
}
export function invitationUrl(contact: string, name: string, appUrl: string) {
  const base = acceptanceUrl(name, appUrl);
  const message = `Hi ${name.trim() || "there"}, please open ${base} on your phone, accept the invitation, allow location, and send me your Magic Viewing Link. Share only if you consent. Keep ZINGELA open while sharing; you can stop at any time.`;
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.trim()))
    return `mailto:${encodeURIComponent(contact.trim())}?subject=${encodeURIComponent("ZINGELA location-sharing invitation")}&body=${encodeURIComponent(message)}`;
  const phone = contact.replace(/[\s()-]/g, "");
  if (!/^\+?\d{7,15}$/.test(phone))
    throw new Error("Enter a valid email or phone number, including country code.");
  return `sms:${phone}?body=${encodeURIComponent(message)}`;
}
export function viewingUrl(input: string, appOrigin: string) {
  const url = new URL(input);
  const id = url.searchParams.get("session");
  if (
    !id ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id) ||
    url.searchParams.get("mode") !== "view"
  )
    throw new Error("Paste the Magic Viewing Link sent by the person sharing.");
  const result = new URL("/", appOrigin);
  result.searchParams.set("session", id);
  result.searchParams.set("mode", "view");
  return result.toString();
}

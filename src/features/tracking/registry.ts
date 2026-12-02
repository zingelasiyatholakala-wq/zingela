import { viewingUrl } from "./invitations";
export interface RegisteredPhone {
  name: string;
  contact: string;
  imei: string;
  link: string;
}
export function registerPhone(name: string, contact: string, imei: string, link: string, origin: string): RegisteredPhone {
  if (!name.trim()) throw new Error("Enter the person’s name.");
  if (imei.trim() && !/^\d{15}$/.test(imei.trim())) throw new Error("An IMEI must contain 15 digits.");
  return { name: name.trim().slice(0, 80), contact: contact.trim().slice(0, 120), imei: imei.trim(), link: viewingUrl(link, origin) };
}
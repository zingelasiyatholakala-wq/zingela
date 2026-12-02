import { useEffect, useState } from "react";
import { UserPlus, Send, MapPin, Copy, Check, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { invitationUrl, viewingUrl, acceptanceUrl } from "./invitations";
import { registerPhone, type RegisteredPhone } from "./registry";
export function ContactControls() {
  const [open, setOpen] = useState(false),
    [name, setName] = useState(""),
    [contact, setContact] = useState(""),
    [link, setLink] = useState(""),
    [imei, setImei] = useState(""),
    [phones, setPhones] = useState<RegisteredPhone[]>([]),
    [error, setError] = useState(""),
    [copied, setCopied] = useState(false);
  useEffect(() => {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem("zingela-registry") || "[]");
      if (Array.isArray(saved)) setPhones(saved.flatMap((entry: RegisteredPhone) => {
        try { return [registerPhone(entry.name, entry.contact, entry.imei, entry.link, window.location.origin)]; } catch { return []; }
      }));
    } catch { setPhones([]); }
  }, []);
  const persist = (next: RegisteredPhone[]) => {
    localStorage.setItem("zingela-registry", JSON.stringify(next));
    setPhones(next);
  };
  return (
    <>
      <Button variant="outline" className="royal-outline" onClick={() => setOpen(true)}>
        <UserPlus />
        Track a consenting person
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="consent-dialog">
          <DialogHeader>
            <DialogTitle>Phone registry · consented sharing</DialogTitle>
            <DialogDescription>
              Phone numbers and emails are for invitations, not location lookup. The person opens a
              personal invitation, accepts sharing, allows GPS, and sends you their viewing link.
              The same link can be opened by five, ten or more viewers. Registration does not enable GPS lookup.
            </DialogDescription>
          </DialogHeader>
          <form
            className="contact-form"
            onSubmit={(e) => {
              e.preventDefault();
              try {
                window.location.href = invitationUrl(contact, name, window.location.origin);
              } catch (e) {
                setError(e instanceof Error ? e.message : "Check the contact details.");
              }
            }}
          >
            <label htmlFor="person-name">Person’s name</label>
            <Input
              id="person-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="name"
              required
              maxLength={80}
            />
            <label htmlFor="person-contact">Phone number or email</label>
            <Input
              id="person-contact"
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              required
              placeholder="+27… or name@example.com"
            />
            <Button
              type="button"
              variant="outline"
              onClick={async () => {
                try {
                  if (!name.trim()) throw new Error("Enter the person’s name first.");
                  await navigator.clipboard.writeText(acceptanceUrl(name, window.location.origin));
                  setCopied(true);
                  setError("");
                } catch (e) {
                  setError(e instanceof Error ? e.message : "Could not copy the invitation.");
                }
              }}
            >
              {copied ? <Check /> : <Copy />}
              {copied ? "Invitation copied" : "Copy personal invitation"}
            </Button>
            <Button type="submit">
              <Send />
              Prepare invitation
            </Button>
            <p className="text-xs text-muted-foreground">
              Opens your SMS or email app. No invitation is sent automatically; contact details are
              only saved on this browser when you register a viewing link below.
            </p>
          </form>
          <form
            className="contact-form border-t border-border pt-4"
            onSubmit={(e) => {
              e.preventDefault();
              try {
                window.location.assign(viewingUrl(link, window.location.origin));
              } catch (e) {
                setError(e instanceof Error ? e.message : "Check the viewing link.");
              }
            }}
          >
            <label htmlFor="viewing-link">Person’s Magic Viewing Link</label>
            <Input
              id="viewing-link"
              value={link}
              onChange={(e) => setLink(e.target.value)}
              required
              type="url"
              placeholder="https://…?session=…&mode=view"
            />
            <label htmlFor="phone-imei">IMEI · optional reference only</label>
            <Input id="phone-imei" inputMode="numeric" maxLength={15} value={imei} onChange={(e) => setImei(e.target.value)} />
            <Button type="button" onClick={() => {
              try {
                const phone = registerPhone(name, contact, imei, link, window.location.origin);
                persist([...phones.filter((p) => p.link !== phone.link), phone]);
                setError("");
              } catch (e) { setError(e instanceof Error ? e.message : "Could not save registration."); }
            }}><UserPlus />Register phone on this browser</Button>
            <p className="text-xs text-muted-foreground">Saved only on this browser, not synced between phones. Viewing access ends when sharing stops or expires. IMEI cannot locate a phone.</p>
            <Button type="submit" variant="outline">
              <MapPin />
              View live location
            </Button>
          </form>
          {phones.map((phone) => <div key={phone.link} className="flex items-center gap-2 border-t border-border pt-3">
            <div className="min-w-0 flex-1"><strong className="block truncate text-sm">{phone.name}</strong><span className="block truncate text-xs text-muted-foreground">{phone.contact || "Consented viewing link"}</span></div>
            <Button size="icon" variant="outline" aria-label={`View ${phone.name}`} onClick={() => window.location.assign(phone.link)}><MapPin /></Button>
            <Button size="icon" variant="ghost" aria-label={`Remove ${phone.name}`} onClick={() => { try { persist(phones.filter((p) => p.link !== phone.link)); } catch { setError("Could not remove registration."); } }}><Trash2 /></Button>
          </div>)}
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

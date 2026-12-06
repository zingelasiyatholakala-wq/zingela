import { useEffect, useState } from "react";
import { UserPlus, Send, MapPin, Copy, Check, Trash2, Users } from "lucide-react";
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
    [tab, setTab] = useState<"invite" | "saved">("invite"),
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
      if (Array.isArray(saved))
        setPhones(
          saved.flatMap((entry: RegisteredPhone) => {
            try {
              return [
                registerPhone(
                  entry.name,
                  entry.contact,
                  entry.imei,
                  entry.link,
                  window.location.origin,
                ),
              ];
            } catch {
              return [];
            }
          }),
        );
    } catch {
      setPhones([]);
    }
  }, []);

  const persist = (next: RegisteredPhone[]) => {
    localStorage.setItem("zingela-registry", JSON.stringify(next));
    setPhones(next);
  };
  const selectTab = (next: "invite" | "saved") => {
    setTab(next);
    setError("");
    setCopied(false);
  };

  return (
    <>
      <Button variant="outline" className="royal-outline" onClick={() => setOpen(true)}>
        <UserPlus />
        Track a consenting person
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="consent-dialog contact-dialog">
          <DialogHeader>
            <DialogTitle>Connect with a person</DialogTitle>
            <DialogDescription>
              Invite them to consent and share GPS, then open the private viewing link they send
              you.
            </DialogDescription>
          </DialogHeader>
          <div className="connection-steps" aria-label="How connecting works">
            <span>
              <b>1</b> Invite
            </span>
            <span>
              <b>2</b> They consent
            </span>
            <span>
              <b>3</b> View live
            </span>
          </div>
          <div className="contact-tabs" role="tablist" aria-label="Person connections">
            <Button
              type="button"
              variant={tab === "invite" ? "default" : "ghost"}
              role="tab"
              aria-selected={tab === "invite"}
              aria-controls="invite-panel"
              onClick={() => selectTab("invite")}
            >
              <UserPlus /> Invite person
            </Button>
            <Button
              type="button"
              variant={tab === "saved" ? "default" : "ghost"}
              role="tab"
              aria-selected={tab === "saved"}
              aria-controls="saved-panel"
              onClick={() => selectTab("saved")}
            >
              <Users /> Saved people {phones.length > 0 && `(${phones.length})`}
            </Button>
          </div>

          {tab === "invite" ? (
            <form
              id="invite-panel"
              role="tabpanel"
              className="contact-form"
              onSubmit={(e) => {
                e.preventDefault();
                try {
                  setError("");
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
                placeholder="Who would you like to invite?"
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
                    await navigator.clipboard.writeText(
                      acceptanceUrl(name, window.location.origin),
                    );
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
                Prepare SMS or email
              </Button>
              <p className="form-help">
                Your SMS or email app opens so you can review and send the invitation. Phone
                numbers, emails, and IMEIs cannot locate a phone.
              </p>
            </form>
          ) : (
            <div id="saved-panel" role="tabpanel" className="saved-panel">
              {phones.length === 0 ? (
                <p className="empty-registry">
                  No saved people yet. Add their consented viewing link below.
                </p>
              ) : (
                <div className="registry-list" aria-label="Saved people">
                  {phones.map((phone) => (
                    <div key={phone.link} className="registry-person">
                      <div>
                        <strong>{phone.name}</strong>
                        <span>{phone.contact || "Consented viewing link"}</span>
                      </div>
                      <Button
                        size="icon"
                        variant="outline"
                        aria-label={`View ${phone.name}`}
                        onClick={() => window.location.assign(phone.link)}
                      >
                        <MapPin />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label={`Remove ${phone.name}`}
                        onClick={() => {
                          try {
                            persist(phones.filter((p) => p.link !== phone.link));
                          } catch {
                            setError("Could not remove registration.");
                          }
                        }}
                      >
                        <Trash2 />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
              <form
                className="contact-form saved-link-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  try {
                    setError("");
                    window.location.assign(viewingUrl(link, window.location.origin));
                  } catch (e) {
                    setError(e instanceof Error ? e.message : "Check the viewing link.");
                  }
                }}
              >
                <h3>Add a consented viewing link</h3>
                <label htmlFor="registered-person-name">Person’s name</label>
                <Input
                  id="registered-person-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={80}
                  required
                />
                <label htmlFor="registered-person-contact">Phone or email · optional</label>
                <Input
                  id="registered-person-contact"
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                  placeholder="Saved only on this browser"
                />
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
                <Input
                  id="phone-imei"
                  inputMode="numeric"
                  maxLength={15}
                  value={imei}
                  onChange={(e) => setImei(e.target.value)}
                />
                <div className="saved-link-actions">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      try {
                        const phone = registerPhone(
                          name,
                          contact,
                          imei,
                          link,
                          window.location.origin,
                        );
                        persist([...phones.filter((p) => p.link !== phone.link), phone]);
                        setError("");
                      } catch (e) {
                        setError(e instanceof Error ? e.message : "Could not save registration.");
                      }
                    }}
                  >
                    <UserPlus /> Save person
                  </Button>
                  <Button type="submit">
                    <MapPin /> View live location
                  </Button>
                </div>
                <p className="form-help">
                  Saved only on this browser. Access ends when the person stops sharing or the
                  session expires.
                </p>
              </form>
            </div>
          )}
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

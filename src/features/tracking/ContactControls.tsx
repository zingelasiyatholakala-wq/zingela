import { useState } from "react";
import { UserPlus, Send, MapPin, Copy, Check } from "lucide-react";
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
export function ContactControls() {
  const [open, setOpen] = useState(false),
    [name, setName] = useState(""),
    [contact, setContact] = useState(""),
    [link, setLink] = useState(""),
    [error, setError] = useState(""),
    [copied, setCopied] = useState(false);
  return (
    <>
      <Button variant="outline" className="royal-outline" onClick={() => setOpen(true)}>
        <UserPlus />
        Track a consenting person
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Connect with a person</DialogTitle>
            <DialogDescription>
              Phone numbers and emails are for invitations, not location lookup. The person opens a
              personal invitation, accepts sharing, allows GPS, and sends you their viewing link.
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
              not stored.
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
            <Button type="submit" variant="outline">
              <MapPin />
              View live location
            </Button>
          </form>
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

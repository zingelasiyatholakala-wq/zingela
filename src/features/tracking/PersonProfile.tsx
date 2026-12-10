import { useCallback, useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Camera, Check, UserRound, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { profilePhotoAccess } from "./profile.functions";
import { canShare, preparePhoto, validatePhoto } from "./profile";
import type { TrackingSession } from "./model";
export interface PersonIdentity {
  name: string | null;
  avatarUrl: string | null;
}
export function usePersonIdentity(sessionId: string | null, revision: number) {
  const [identity, setIdentity] = useState<PersonIdentity>({ name: null, avatarUrl: null });
  const read = useServerFn(profilePhotoAccess);
  useEffect(() => {
    let cancelled = false;
    if (!sessionId) {
      setIdentity({ name: null, avatarUrl: null });
      return;
    }
    const refresh = async () => {
      try {
        const result = await read({ data: { action: "read", sessionId } });
        if (!cancelled) setIdentity({ name: result.name, avatarUrl: result.avatarUrl });
      } catch {
        if (!cancelled) setIdentity({ name: null, avatarUrl: null });
      }
    };
    void refresh();
    const timer = setInterval(() => void refresh(), 45000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [sessionId, revision, read]);
  return identity;
}
export function PersonAvatar({ identity }: { identity: PersonIdentity }) {
  return (
    <div className="person-avatar">
      {identity.avatarUrl ? (
        <img
          src={identity.avatarUrl}
          alt={`${identity.name || "Person"} profile`}
          referrerPolicy="no-referrer"
        />
      ) : (
        <UserRound aria-hidden="true" />
      )}
    </div>
  );
}
export function ConsentProfile({
  open,
  onOpenChange,
  invitedName,
  session,
  identity,
  durationHours = 8,
  onStart,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  invitedName: string;
  session: TrackingSession | null;
  identity: PersonIdentity;
  durationHours?: number;
  onStart: () => Promise<TrackingSession | undefined>;
  onSaved: () => void;
}) {
  const [name, setName] = useState(""),
    [consent, setConsent] = useState(false),
    [file, setFile] = useState<File | null>(null),
    [preview, setPreview] = useState<string | null>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const access = useServerFn(profilePhotoAccess);
  useEffect(() => {
    if (open) {
      setName(identity.name || invitedName);
      setConsent(false);
      setFile(null);
      setError("");
    }
  }, [open, identity.name, invitedName]);
  useEffect(() => {
    if (!file) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  const save = useCallback(async () => {
    if (!session && !canShare(name, consent)) return;
    setBusy(true);
    setError("");
    try {
      let photo: Blob | null = null;
      if (file) photo = await preparePhoto(file);
      const current = session || (await onStart());
      if (!current)
        throw new Error("Sharing did not start. Check your connection and location permission.");
      let path: string | null = null;
      if (photo) {
        const upload = await access({
          data: { action: "upload", sessionId: current.id, writeToken: current.write_token },
        });
        if (!upload.path || !upload.token) throw new Error("Photo upload is unavailable.");
        const { error: uploadError } = await supabase.storage
          .from("person-avatars")
          .uploadToSignedUrl(upload.path, upload.token, photo, { contentType: "image/jpeg" });
        if (uploadError)
          throw new Error("Photo upload failed. Sharing is active; retry from My profile.");
        path = upload.path;
      }
      const { error: saveError } = await supabase.rpc("save_tracking_profile", {
        p_session_id: current.id,
        p_write_token: current.write_token,
        p_name: name,
        ...(path ? { p_avatar_path: path } : {}),
      });
      if (saveError) throw saveError;
      onSaved();
      onOpenChange(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save the profile.");
    } finally {
      setBusy(false);
    }
  }, [session, name, consent, file, onStart, access, onSaved, onOpenChange]);
  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        if (!busy) onOpenChange(value);
      }}
    >
      <DialogContent className="consent-dialog">
        <DialogHeader>
          <DialogTitle>
            {session
              ? "My sharing profile"
              : invitedName
                ? "You’re invited to share your location"
                : "Choose to share your live location"}
          </DialogTitle>
          <DialogDescription>
            {session
              ? "Your name and photo are visible only to people with your active viewing link."
              : "Nothing is shared until you accept and allow GPS. You choose who receives your viewing link."}
          </DialogDescription>
        </DialogHeader>
        <form
          className="contact-form"
          onSubmit={(e) => {
            e.preventDefault();
            void save();
          }}
        >
          <div className="profile-photo-editor">
            <PersonAvatar identity={{ name, avatarUrl: preview || identity.avatarUrl }} />
            <Button
              type="button"
              variant="outline"
              onClick={() => input.current?.click()}
              disabled={busy}
            >
              <Camera />
              {file ? "Change photo" : "Upload profile photo"}
            </Button>
            <input
              ref={input}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              hidden
              aria-label="Upload profile photo"
              onChange={(e) => {
                const next = e.target.files?.[0];
                if (!next) return;
                try {
                  validatePhoto(next);
                  setFile(next);
                  setError("");
                } catch (e) {
                  setError(e instanceof Error ? e.message : "Invalid photo.");
                }
              }}
            />
          </div>
          <p className="text-xs text-muted-foreground">Optional · JPG, PNG or WebP · up to 2 MB</p>
          <label htmlFor="sharing-name">Your display name</label>
          <Input
            id="sharing-name"
            autoComplete="name"
            required
            maxLength={80}
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={busy}
          />
          {!session && (
            <>
              <div className="consent-details">
                <ShieldCheck />
                <p>
                  Your exact location, route, name and photo will be visible through your private
                  link for up to {durationHours} {durationHours === 1 ? "hour" : "hours"}. Stop
                  Sharing revokes access. Keep the app open; phones may pause GPS in the background.
                </p>
              </div>
              <label className="consent-checkbox">
                <Checkbox
                  checked={consent}
                  onCheckedChange={(value) => setConsent(value === true)}
                  disabled={busy}
                />
                <span>
                  I consent to sharing my live location with people I send my viewing link to.
                </span>
              </label>
            </>
          )}
          {error && (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          )}
          <Button
            type="submit"
            disabled={busy || (!session && !canShare(name, consent)) || !name.trim()}
          >
            <Check />
            {busy ? "Saving…" : session ? "Save profile" : "Accept & Start Sharing"}
          </Button>
          {!session && (
            <Button
              type="button"
              variant="ghost"
              disabled={busy}
              onClick={() => {
                onOpenChange(false);
                const url = new URL(window.location.href);
                url.searchParams.delete("invite");
                window.history.replaceState({}, "", url);
              }}
            >
              Decline — do not share
            </Button>
          )}
        </form>
      </DialogContent>
    </Dialog>
  );
}

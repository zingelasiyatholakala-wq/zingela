import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
type InstallEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: string }>;
};
export function InstallControl() {
  const [event, setEvent] = useState<InstallEvent | null>(null),
    [open, setOpen] = useState(false),
    [installed, setInstalled] = useState(false);
  useEffect(() => {
    const receive = (e: Event) => {
      e.preventDefault();
      setEvent(e as InstallEvent);
    };
    const done = () => setInstalled(true);
    setInstalled(window.matchMedia("(display-mode: standalone)").matches);
    window.addEventListener("beforeinstallprompt", receive);
    window.addEventListener("appinstalled", done);
    return () => {
      window.removeEventListener("beforeinstallprompt", receive);
      window.removeEventListener("appinstalled", done);
    };
  }, []);
  if (installed) return null;
  return (
    <>
      <Button
        variant="ghost"
        className="demo-button"
        onClick={async () => {
          if (event) {
            await event.prompt();
            const result = await event.userChoice;
            if (result.outcome === "accepted") setInstalled(true);
            setEvent(null);
          } else setOpen(true);
        }}
      >
        <Download />
        Install ZINGELA
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Install ZINGELA on your phone</DialogTitle>
            <DialogDescription>
              Open the published ZINGELA website on your phone. Installation always needs your
              approval.
            </DialogDescription>
          </DialogHeader>
          <p className="text-sm">
            <strong>iPhone:</strong> Open in Safari, tap Share, then Add to Home Screen.
          </p>
          <p className="text-sm">
            <strong>Android:</strong> Open in Chrome, tap the menu, then Install app or Add to Home
            screen.
          </p>
          <p className="text-sm text-muted-foreground">
            Keep the app open and location permission enabled while sharing. Phones can pause GPS
            when locked or running in the background; installation cannot bypass this.
          </p>
        </DialogContent>
      </Dialog>
    </>
  );
}

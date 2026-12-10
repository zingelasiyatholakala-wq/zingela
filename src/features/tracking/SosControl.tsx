import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { SOS_HOLD_MS, sosHoldComplete, sosWhatsappUrl } from "./trip";
import type { Point } from "./model";

export function SosControl({
  active,
  viewer,
  sos,
  last,
  onTrigger,
  onClear,
}: {
  active: boolean;
  viewer: boolean;
  sos: boolean;
  last: Point | undefined;
  onTrigger: () => Promise<void>;
  onClear: () => Promise<void>;
}) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const started = useRef<number | null>(null);
  const [holding, setHolding] = useState(false);
  const cancel = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    started.current = null;
    setHolding(false);
  };
  useEffect(() => {
    const abort = () => cancel();
    window.addEventListener("blur", abort);
    document.addEventListener("visibilitychange", abort);
    return () => {
      if (timer.current) clearTimeout(timer.current);
      window.removeEventListener("blur", abort);
      document.removeEventListener("visibilitychange", abort);
    };
  }, []);
  useEffect(() => {
    if (!active) cancel();
  }, [active]);
  const begin = () => {
    if (!active || viewer || started.current !== null) return;
    started.current = performance.now();
    setHolding(true);
    timer.current = setTimeout(() => {
      if (started.current !== null && sosHoldComplete(started.current, performance.now())) {
        cancel();
        void onTrigger();
      }
    }, SOS_HOLD_MS + 1);
  };
  if (!active) return null;
  if (sos)
    return (
      <section className="sos-panel" role="alert">
        <strong>SOS EMERGENCY</strong>
        <p className="text-xs">Manual alert. This does not contact emergency services.</p>
        {last ? (
          <Button
            className="sos-hold"
            onClick={() => window.open(sosWhatsappUrl(last), "_blank", "noopener,noreferrer")}
          >
            Send SOS via WhatsApp
          </Button>
        ) : (
          <p className="text-xs">
            Waiting for GPS coordinates. Call your local emergency number if you need urgent help.
          </p>
        )}
        {last && (
          <p className="text-xs">Last GPS fix: {new Date(last.recorded_at).toLocaleTimeString()}</p>
        )}
        {!viewer && (
          <>
            <Button variant="outline" onClick={() => void onTrigger()}>
              Retry SOS alert to viewers
            </Button>
            <Button variant="ghost" onClick={() => void onClear()}>
              Clear SOS
            </Button>
          </>
        )}
      </section>
    );
  if (viewer) return null;
  return (
    <Button
      className={`sos-hold${holding ? " holding" : ""}`}
      aria-label="Hold for SOS"
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        begin();
      }}
      onPointerUp={cancel}
      onPointerCancel={cancel}
      onLostPointerCapture={cancel}
      onBlur={cancel}
      onKeyDown={(e) => {
        if ((e.key === " " || e.key === "Enter") && !e.repeat) {
          e.preventDefault();
          begin();
        }
      }}
      onKeyUp={(e) => {
        if (e.key === " " || e.key === "Enter") {
          e.preventDefault();
          cancel();
        }
      }}
      onContextMenu={(e) => e.preventDefault()}
    >
      {holding ? "Keep holding…" : "Hold for SOS"}
    </Button>
  );
}

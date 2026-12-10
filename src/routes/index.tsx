import { createFileRoute, ClientOnly } from "@tanstack/react-router";
import { lazy, Suspense, useCallback, useEffect, useState, type ReactNode } from "react";
import {
  ArrowUpRight,
  Battery,
  Car,
  Check,
  Copy,
  Footprints,
  Gauge,
  LocateFixed,
  Map,
  Navigation,
  Route as RouteIcon,
  ShieldCheck,
  Signal,
  MessageCircle,
  Bike,
  PersonStanding,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import {
  countdown,
  compassHeading,
  copyViewingLink,
  safeArrivalUrl,
  tripViewingUrl,
  whatsappTripUrl,
} from "@/features/tracking/trip";
import { useTracking } from "@/features/tracking/useTracking";
import { shieldMarkup, totalDistance, type TravelMode } from "@/features/tracking/model";
import { ContactControls } from "@/features/tracking/ContactControls";
import { InstallControl } from "@/features/tracking/InstallControl";
import { ConsentProfile, PersonAvatar, usePersonIdentity } from "@/features/tracking/PersonProfile";
import { SosControl } from "@/features/tracking/SosControl";
const LiveMap = lazy(() => import("@/features/tracking/LiveMap"));
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ZINGELA — Siyatholakala · Live GPS" },
      {
        name: "description",
        content:
          "Share your journey with ZINGELA. Live GPS, private viewing links and real-time routes inspired by Royal Zulu heritage.",
      },
      { property: "og:title", content: "ZINGELA — Your journey, connected" },
      {
        property: "og:description",
        content:
          "Live location sharing with private, time-limited viewing links and a Royal Zulu-inspired radar.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});
function Shield({ className = "" }: { className?: string }) {
  return (
    <span
      className={className}
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: shieldMarkup }}
    />
  );
}
function Beadwork() {
  return (
    <div className="beadwork" aria-hidden="true">
      <svg xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="beads" width="72" height="9" patternUnits="userSpaceOnUse">
            <path className="bead-gold" d="M0 0h18L9 9z" />
            <path className="bead-ivory" d="m18 9 9-9 9 9z" />
            <path className="bead-red" d="M36 0h18l-9 9z" />
            <path className="bead-green" d="m54 9 9-9 9 9z" />
          </pattern>
        </defs>
        <rect width="100%" height="9" fill="url(#beads)" />
      </svg>
    </div>
  );
}
function ModeIcon({ mode }: { mode: TravelMode }) {
  if (mode === "In vehicle") return <Car />;
  if (mode === "Cycling") return <Bike />;
  if (mode === "Stationary") return <PersonStanding />;
  return <Footprints />;
}
function Metric({
  icon,
  label,
  value,
  unit,
  note,
  good = false,
}: {
  icon: ReactNode;
  label: string;
  value: ReactNode;
  unit?: string;
  note?: string;
  good?: boolean;
}) {
  return (
    <div className="metric">
      <div className="metric-title">
        {icon}
        {label}
      </div>
      <div className="metric-value">
        {value}
        {unit && <small>{unit}</small>}
      </div>
      {note && <div className={"metric-note" + (good ? " good" : "")}>{note}</div>}
    </div>
  );
}
function Index() {
  const t = useTracking();
  const [mapView, setMapView] = useState(false),
    [duration, setDuration] = useState(8),
    [copied, setCopied] = useState(false),
    [now, setNow] = useState(0),
    [arrived, setArrived] = useState(false),
    [profileOpen, setProfileOpen] = useState(false),
    [invitedName, setInvitedName] = useState(""),
    [profileRevision, setProfileRevision] = useState(0);
  const identity = usePersonIdentity(
    t.active ? t.viewerId || t.session?.id || null : null,
    profileRevision,
  );
  useEffect(() => {
    const invite = new URL(window.location.href).searchParams.get("invite");
    if (invite) {
      setInvitedName(invite.slice(0, 80));
      setProfileOpen(true);
    }
  }, []);
  useEffect(() => {
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [t.expiresAt]);
  const mapUnavailable = useCallback(() => {
    setMapView(false);
    toast.error("Map unavailable. Your live telemetry is still available.");
  }, []);
  const mode = t.last?.travel_mode || "Stationary",
    speed = t.last?.speed_kmh || 0,
    battery = t.viewer ? (t.last?.battery ?? null) : t.battery;
  const viewingLink = () => {
    const id = t.viewerId || t.session?.id;
    return id ? tripViewingUrl(id, window.location.origin) : null;
  };
  const copy = async () => {
    const url = viewingLink();
    if (!url || !t.active) return;
    try {
      const result = await copyViewingLink(url, navigator);
      if (result === "copied") {
        setCopied(true);
        toast.success("Copied!");
        setTimeout(() => setCopied(false), 3000);
      }
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
      toast.error(error instanceof Error ? error.message : "Unable to share this link.");
    }
  };
  const endTrip = async () => {
    if (await t.stop()) {
      setArrived(true);
      toast.success("Trip ended. Your viewing link is closed.");
    }
  };
  const heading = compassHeading(t.points);
  const age =
    t.last && now ? Math.max(0, Math.floor((now - Date.parse(t.last.recorded_at)) / 1000)) : null;
  const tripHealth = (
    <div className="trip-health" role="status">
      <span>
        {!t.active ? "Not sharing" : t.online && t.connected ? "Live" : "Offline / Reconnecting"}
      </span>
      <span> · {age === null ? "Waiting for GPS update" : `Last updated ${age} seconds ago`}</span>
      {!t.viewer && t.active && <div>{t.wakeState} · Keep this page open for live GPS</div>}
    </div>
  );
  const tripActions = (
    <div className="trip-actions" aria-label="Trip sharing">
      {t.active && (
        <div className="trip-share-row">
          <Button
            className="royal-button"
            onClick={() => {
              const url = viewingLink();
              if (url) window.open(whatsappTripUrl(url), "_blank", "noopener,noreferrer");
            }}
          >
            <MessageCircle />
            Share via WhatsApp
          </Button>
          <Button
            variant="outline"
            size="icon"
            className="copy-trip-link"
            title="Copy Link"
            aria-label="Copy Link"
            onClick={() => void copy()}
          >
            {copied ? <Check /> : <Copy />}
          </Button>
        </div>
      )}
      {t.session && !t.viewer && (
        <Button
          variant="outline"
          className="end-trip-button"
          disabled={t.busy}
          onClick={() => void endTrip()}
        >
          <ShieldCheck />
          {t.busy ? "Closing trip…" : "I've Arrived · End Trip"}
        </Button>
      )}
      <SosControl
        active={t.active}
        viewer={t.viewer}
        sos={t.sos}
        last={t.last}
        onTrigger={t.triggerSos}
        onClear={t.clearSos}
      />
      {arrived && (
        <Button
          className="royal-button"
          onClick={() => window.open(safeArrivalUrl, "_blank", "noopener,noreferrer")}
        >
          <MessageCircle />
          Send Safe Arrival on WhatsApp
        </Button>
      )}
    </div>
  );
  const viewToggle = (
    <div className="view-toggle" role="group" aria-label="Tracking view">
      <Button
        variant="ghost"
        aria-pressed={!mapView}
        onClick={() => {
          setMapView(false);
        }}
      >
        <Gauge />
        Telemetry
      </Button>
      <Button variant="ghost" aria-pressed={mapView} onClick={() => setMapView(true)}>
        <Map />
        Live Map
      </Button>
    </div>
  );
  const header = (
    <header className="app-header">
      <div className="brand-wrap">
        <Shield className="brand-shield" />
        <div>
          <h1 className="brand-title">ZINGELA</h1>
          <p className="brand-subtitle">SIYATHOLAKALA · LIVE GPS</p>
        </div>
      </div>
      <div className="header-end">
        {t.session && !t.viewer && (
          <Button variant="ghost" className="profile-control" onClick={() => setProfileOpen(true)}>
            <PersonAvatar identity={identity} />
            <span>My profile</span>
          </Button>
        )}
        <div className="header-note">
          <ShieldCheck /> Private by design
        </div>
        <div className="connection">
          <span className={"status-dot" + (!t.active ? " idle" : " live")} />
          <span>
            {t.active
              ? `${t.sos ? "SOS EMERGENCY" : t.online && t.connected ? "LIVE" : "Offline / Reconnecting"} · Expires in ${now ? countdown(t.expiresAt, now) : "—"}`
              : "Ready to connect"}
          </span>
          {t.active && !t.online && <span className="text-muted-foreground">Offline · queued</span>}
        </div>
      </div>
    </header>
  );
  return (
    <>
      <ConsentProfile
        open={profileOpen}
        onOpenChange={setProfileOpen}
        invitedName={invitedName}
        session={t.session}
        identity={identity}
        durationHours={duration}
        onStart={async () => {
          const session = await t.start(duration);
          if (session) setArrived(false);
          return session;
        }}
        onSaved={() => setProfileRevision((value) => value + 1)}
      />
      <Beadwork />
      <div className={t.sos ? "sos-emergency" : ""}>
        {header}
        <main className={"radar-screen" + (t.active ? " tracking" : "")}>
          <div className="eyebrow">
            {t.viewer ? "LIVE VIEWING" : t.demo ? "SOWETO DEMO" : "YOUR JOURNEY. YOUR CIRCLE."}
          </div>
          <h2 className="radar-heading">Always within reach.</h2>
          <p className="radar-caption">
            {t.active
              ? "Your journey is connected. Every step, in real time."
              : "Wherever the road leads, let your people know."}
          </p>
          <div className="radar">
            <div className="radar-inner" />
            <div className="radar-axis horizontal" />
            <div className="radar-axis vertical" />
            <div className="radar-pulse" />
            <span className="radar-compass n">N</span>
            <span className="radar-compass s">S</span>
            <span className="radar-compass e">E</span>
            <span className="radar-compass w">W</span>
            <Shield className="radar-shield" />
            <div className="speed-value">{speed.toFixed(1)}</div>
            <div className="speed-unit">KILOMETRES / HOUR</div>
            <div className="mode-label">
              <ModeIcon mode={mode} />
              {mode}
            </div>
          </div>
          <div className="coordinates">
            <div>
              LAT <span>{t.last ? t.last.lat.toFixed(6) : "— — . — — — — — —"}</span>
            </div>
            <div className="coordinate-divider" />
            <div>
              LNG <span>{t.last ? t.last.lng.toFixed(6) : "— — . — — — — — —"}</span>
            </div>
          </div>
          <div className="control-deck">
            {viewToggle}
            {mapView && (
              <div className="inline-live-map">
                <ClientOnly fallback={<div className="live-map" />}>
                  <Suspense fallback={<div className="live-map" />}>
                    <LiveMap points={t.points} follow onUnavailable={mapUnavailable} />
                  </Suspense>
                </ClientOnly>
              </div>
            )}
            {tripHealth}
            {(t.session || t.active || arrived) && tripActions}
            {!t.active && !t.session && !t.viewer && (
              <label className="duration-control">
                Session duration
                <select
                  aria-label="Session duration"
                  value={duration}
                  onChange={(e) => setDuration(Number(e.target.value))}
                >
                  <option value={1}>1 Hour</option>
                  <option value={4}>4 Hours</option>
                  <option value={8}>8 Hours</option>
                </select>
              </label>
            )}
            <div className="metric-grid">
              <Metric
                icon={<ModeIcon mode={mode} />}
                label="Travel mode"
                value={mode}
                note={t.active ? "Estimated from GPS speed" : "Awaiting movement"}
              />
              <Metric
                icon={<Signal />}
                label="GPS accuracy"
                value={t.last ? "±" + Math.round(t.last.accuracy) : "—"}
                unit="m"
                note={t.last ? "High-accuracy GPS" : "Awaiting signal"}
                good={!!t.last}
              />
              <Metric
                icon={<Battery />}
                label="Phone battery"
                value={battery ?? "—"}
                unit="%"
                note={battery === null ? "Not available" : "Device connected"}
                good={battery !== null}
              />
            </div>
            <Metric
              icon={<Navigation />}
              label="Compass heading"
              value={heading === null ? "—" : Math.round(heading)}
              unit="°"
              note="Estimated from GPS movement"
            />
            <div className="deck-actions">
              <Button
                className="royal-button"
                disabled={t.busy}
                onClick={() => {
                  if (t.active || t.viewer || t.points.length) setMapView(true);
                  else setProfileOpen(true);
                }}
              >
                {t.active || t.viewer || t.points.length ? <Map /> : <Navigation />}
                {t.busy
                  ? "Connecting…"
                  : t.active || t.viewer || t.points.length
                    ? "Open Live Map"
                    : "Start Live Tracking"}
                <ArrowUpRight className="ml-auto" />
              </Button>
            </div>
            <div className="deck-actions">
              <ContactControls />
            </div>
            <p className="privacy-line">
              <ShieldCheck />
              Only shared with your link · Automatically expires after your chosen duration
            </p>
          </div>
          {t.error && (
            <div className="feedback" role="alert">
              {t.error}
            </div>
          )}
        </main>
        <footer className="app-footer">
          <div>
            <span className="footer-brand">SIYATHOLAKALA</span>
            <span className="footer-meta"> &nbsp; · &nbsp; We can be found.</span>
          </div>
          <InstallControl />
          <div className="footer-meta">ROOTED IN HERITAGE. CONNECTED BY TECHNOLOGY.</div>
        </footer>
      </div>
    </>
  );
}

import { createFileRoute, ClientOnly } from "@tanstack/react-router";
import { lazy, Suspense, useEffect, useState, type ReactNode } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  Battery,
  Car,
  Check,
  Copy,
  Footprints,
  Gauge,
  Info,
  LocateFixed,
  Map,
  MapPin,
  Navigation,
  Radio,
  Route as RouteIcon,
  ShieldCheck,
  Signal,
  Square,
  Bike,
  PersonStanding,
  Crosshair,
  UserRound,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTracking } from "@/features/tracking/useTracking";
import { shieldMarkup, totalDistance, type TravelMode } from "@/features/tracking/model";
import { ContactControls } from "@/features/tracking/ContactControls";
import { InstallControl } from "@/features/tracking/InstallControl";
import { ConsentProfile, PersonAvatar, usePersonIdentity } from "@/features/tracking/PersonProfile";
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
          "Live location sharing with private, eight-hour viewing links and a Royal Zulu-inspired radar.",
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
    [copied, setCopied] = useState(false),
    [follow, setFollow] = useState(true),
    [profileOpen, setProfileOpen] = useState(false),
    [detailsOpen, setDetailsOpen] = useState(false),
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
    if (t.viewer) setMapView(true);
  }, [t.viewer]);
  const mode = t.last?.travel_mode || "Stationary",
    speed = t.last?.speed_kmh || 0,
    battery = t.viewer ? (t.last?.battery ?? null) : t.battery;
  const copy = async () => {
    if (await t.share()) {
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    }
  };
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
          <span className={"status-dot" + (!t.online ? " offline" : !t.active ? " idle" : "")} />
          <span>
            {!t.online ? "Offline · queued" : t.active ? "Live connected" : "Ready to connect"}
          </span>
          {t.active && <span className="text-muted-foreground">· {mode}</span>}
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
        onStart={() => t.start()}
        onSaved={() => setProfileRevision((value) => value + 1)}
      />
      <Beadwork />
      {mapView ? (
        <section className="map-screen">
          {header}
          <ClientOnly fallback={<div className="live-map" />}>
            <Suspense fallback={<div className="live-map" />}>
              <LiveMap points={t.points} follow={follow} />
            </Suspense>
          </ClientOnly>
          <div className="map-navigation">
            <Button
              variant="secondary"
              className="button-surface"
              onClick={() => {
                setMapView(false);
                setDetailsOpen(false);
              }}
            >
              <ArrowLeft />
              Radar
            </Button>
            <Button
              variant="secondary"
              className="button-surface"
              onClick={() => setFollow(!follow)}
              aria-pressed={follow}
            >
              <Crosshair />
              {follow ? "Following" : "Follow"}
            </Button>
            <Button
              variant="secondary"
              className="button-surface details-button"
              onClick={() => setDetailsOpen((open) => !open)}
              aria-expanded={detailsOpen}
              aria-controls="trip-details"
            >
              <Info />
              Details
            </Button>
          </div>
          <div className="map-status">
            <span className={"status-dot" + (!t.active ? " idle" : "")} />
            {!t.active ? "SHARING ENDED" : t.viewer ? "LIVE VIEWING" : "YOUR LIVE JOURNEY"}
          </div>
          {detailsOpen && (
            <section className="telemetry-drawer" id="trip-details" aria-label="Trip details">
              <div className="drawer-heading">
                <strong>Trip details</strong>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Close trip details"
                  onClick={() => setDetailsOpen(false)}
                >
                  <X />
                </Button>
              </div>
              {t.active && (
                <div className="person-identity">
                  <PersonAvatar identity={identity} />
                  <div>
                    <strong>
                      {identity.name || (t.viewer ? "Sharing person" : "Your live journey")}
                    </strong>
                    <p>Location shared by consent · private viewing link</p>
                  </div>
                  {!t.viewer && (
                    <Button
                      variant="ghost"
                      size="icon"
                      title="Edit profile"
                      aria-label="Edit profile"
                      onClick={() => setProfileOpen(true)}
                    >
                      <UserRound />
                    </Button>
                  )}
                </div>
              )}
              <div className="drawer-top">
                <div className="drawer-location">
                  <MapPin />
                  {t.street}
                </div>
                <div className="drawer-state">
                  <Radio size={12} />
                  {t.active ? "LIVE" : "ENDED"}
                </div>
              </div>
              <div className="metric-grid">
                <Metric icon={<Gauge />} label="Speed" value={speed.toFixed(1)} unit="km/h" />
                <Metric
                  icon={<RouteIcon />}
                  label="Distance"
                  value={totalDistance(t.points).toFixed(2)}
                  unit="km"
                />
                <Metric
                  icon={<LocateFixed />}
                  label="Accuracy"
                  value={t.last ? "±" + Math.round(t.last.accuracy) : "—"}
                  unit="m"
                />
                <Metric icon={<Battery />} label="Battery" value={battery ?? "—"} unit="%" />
                <Metric icon={<ModeIcon mode={mode} />} label="Estimated mode" value={mode} />
              </div>
              <p className="text-xs text-muted-foreground">
                {t.last
                  ? `${t.last.lat.toFixed(6)}, ${t.last.lng.toFixed(6)} · GPS recorded ${new Date(t.last.recorded_at).toLocaleTimeString()}`
                  : "Waiting for the sharing phone’s GPS"}
              </p>
              <p className="text-xs text-muted-foreground">
                Heart rate and danger detection unavailable: this phone cannot reliably measure
                pulse or assess safety.
              </p>
              <div className="drawer-actions">
                <div className="privacy-line">
                  <ShieldCheck />
                  Private link · expires after 8 hours
                </div>
                {!t.viewer && (
                  <Button
                    variant="destructive"
                    disabled={!t.session || t.busy}
                    onClick={() => void t.stop()}
                  >
                    <Square />
                    Stop Sharing
                  </Button>
                )}
                <Button
                  variant="outline"
                  className="royal-outline"
                  disabled={!t.session && !t.viewer}
                  onClick={() => void copy()}
                >
                  {copied ? <Check /> : <Copy />}
                  {copied ? "Link copied" : "Share Magic Link"}
                </Button>
              </div>
              {t.error && (
                <div className="drawer-error" role="status">
                  {t.error}
                </div>
              )}
            </section>
          )}
        </section>
      ) : (
        <>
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
                {(t.session || t.viewer) && (
                  <Button variant="outline" className="royal-outline" onClick={() => void copy()}>
                    {copied ? <Check /> : <Copy />}
                    {copied ? "Viewing link copied" : "Copy Magic Viewing Link"}
                  </Button>
                )}
              </div>
              <div className="deck-actions">
                <ContactControls />
              </div>
              <p className="privacy-line">
                <ShieldCheck />
                Only shared with your link · Automatically expires in 8 hours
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
        </>
      )}
    </>
  );
}

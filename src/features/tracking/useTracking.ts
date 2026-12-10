import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { appendPoints, createSession, readSession, stopSession, setSessionSos } from "./api";
import {
  haversine,
  sessionExpired,
  SOWETO_ROUTE,
  travelMode,
  type Point,
  type TrackingSession,
} from "./model";
type Battery = EventTarget & { level: number };
export function useTracking() {
  const [points, setPoints] = useState<Point[]>([]),
    [session, setSession] = useState<TrackingSession | null>(null),
    [active, setActive] = useState(false),
    [demo, setDemo] = useState(false),
    [viewer, setViewer] = useState(false),
    [viewerId, setViewerId] = useState<string | null>(null),
    [battery, setBattery] = useState<number | null>(null),
    [online, setOnline] = useState(true),
    [connected, setConnected] = useState(true),
    [sos, setSos] = useState(false),
    [wakeState, setWakeState] = useState("Screen awake unavailable"),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [expiresAt, setExpiresAt] = useState(""),
    [street, setStreet] = useState("Waiting for your location");
  const queue = useRef<Point[]>([]),
    sessionRef = useRef<TrackingSession | null>(null),
    previous = useRef<Point | null>(null),
    flushing = useRef(false),
    expires = useRef(""),
    batteryRef = useRef<number | null>(null);
  const flush = useCallback(async () => {
    const s = sessionRef.current;
    if (!s || flushing.current || !navigator.onLine || !queue.current.length) return;
    flushing.current = true;
    try {
      while (queue.current.length) {
        const batch = queue.current.slice(0, 500);
        await appendPoints(s, batch);
        queue.current.splice(0, batch.length);
        localStorage.setItem("zingela-queue:" + s.id, JSON.stringify(queue.current));
      }
      setConnected(true);
      setError("");
    } catch (e) {
      setConnected(false);
      setError(e instanceof Error ? e.message : "Unable to sync your route. Retrying shortly.");
    } finally {
      flushing.current = false;
    }
  }, []);
  const add = useCallback(
    (lat: number, lng: number, speed: number, accuracy: number) => {
      const p: Point = {
        id: crypto.randomUUID(),
        lat,
        lng,
        speed_kmh: speed,
        accuracy,
        battery: batteryRef.current,
        travel_mode: travelMode(speed),
        recorded_at: new Date().toISOString(),
      };
      previous.current = p;
      setPoints((old) => [...old, p]);
      queue.current.push(p);
      const s = sessionRef.current;
      if (s)
        try {
          localStorage.setItem("zingela-queue:" + s.id, JSON.stringify(queue.current));
        } catch {
          setError("Phone storage is full; keep this page open to sync.");
        }
      void flush();
    },
    [flush],
  );
  useEffect(() => {
    setOnline(navigator.onLine);
    const url = new URL(window.location.href);
    const id = url.searchParams.get("session");
    if (id && url.searchParams.get("mode") === "view") {
      setViewer(true);
      setViewerId(id);
      return;
    }
    try {
      const raw = localStorage.getItem("zingela-owner");
      if (raw) {
        const s = JSON.parse(raw) as TrackingSession;
        if (!sessionExpired(s.expires_at)) {
          setSession(s);
          sessionRef.current = s;
          expires.current = s.expires_at;
          setExpiresAt(s.expires_at);
          queue.current = JSON.parse(
            localStorage.getItem("zingela-queue:" + s.id) || "[]",
          ) as Point[];
          void flush();
        }
      }
    } catch {
      localStorage.removeItem("zingela-owner");
    }
  }, [flush]);
  useEffect(() => {
    let b: Battery | undefined;
    const update = () => {
      if (b) {
        const value = Math.round(b.level * 100);
        batteryRef.current = value;
        setBattery(value);
      }
    };
    const nav = navigator as Navigator & { getBattery?: () => Promise<Battery> };
    void nav
      .getBattery?.()
      .then((value) => {
        b = value;
        update();
        b.addEventListener("levelchange", update);
      })
      .catch(() => {});
    return () => b?.removeEventListener("levelchange", update);
  }, []);
  useEffect(() => {
    const changed = () => {
      setOnline(navigator.onLine);
      if (navigator.onLine) void flush();
    };
    window.addEventListener("online", changed);
    window.addEventListener("offline", changed);
    const timer = setInterval(() => void flush(), 5000);
    return () => {
      window.removeEventListener("online", changed);
      window.removeEventListener("offline", changed);
      clearInterval(timer);
    };
  }, [flush]);
  useEffect(() => {
    if (!viewerId) return;
    let cancelled = false;
    let reading = false;
    const refresh = async () => {
      if (reading) return;
      reading = true;
      try {
        const result = await readSession(viewerId);
        if (cancelled) return;
        setActive(result.active);
        setConnected(true);
        setSos(result.active && !!result.sos_active);
        setPoints(result.points);
        expires.current = result.expires_at || "";
        setExpiresAt(result.expires_at || "");
        setError(result.active ? "" : "This sharing session has ended or expired.");
      } catch {
        if (!cancelled) {
          setConnected(false);
          setError("Unable to connect to this viewing link.");
        }
      } finally {
        reading = false;
      }
    };
    void refresh();
    const channel = supabase
      .channel("tracking:" + viewerId)
      .on("broadcast", { event: "changed" }, () => void refresh())
      .subscribe(() => void refresh());
    const timer = setInterval(() => void refresh(), 10000);
    return () => {
      cancelled = true;
      clearInterval(timer);
      void supabase.removeChannel(channel);
    };
  }, [viewerId]);
  const start = useCallback(async (hours = 8) => {
    setBusy(true);
    setError("");
    try {
      const s = await createSession(hours);
      sessionRef.current = s;
      expires.current = s.expires_at;
      setExpiresAt(s.expires_at);
      queue.current = [];
      previous.current = null;
      setSession(s);
      setPoints([]);
      setDemo(false);
      setSos(false);
      setConnected(true);
      setActive(true);
      localStorage.setItem("zingela-owner", JSON.stringify(s));
      const url = new URL(window.location.href);
      url.search = "";
      url.searchParams.set("session", s.id);
      url.searchParams.set("mode", "track");
      window.history.replaceState({}, "", url);
      return s;
    } catch {
      setError("Could not start sharing. Check your connection and try again.");
      return undefined;
    } finally {
      setBusy(false);
    }
  }, []);
  const stop = useCallback(async () => {
    setBusy(true);
    setActive(false);
    setDemo(false);
    try {
      const s = sessionRef.current;
      if (s) {
        await flush();
        await stopSession(s);
        localStorage.removeItem("zingela-queue:" + s.id);
      }
      sessionRef.current = null;
      setSos(false);
      setSession(null);
      queue.current = [];
      setPoints([]);
      previous.current = null;
      localStorage.removeItem("zingela-owner");
      window.history.replaceState({}, "", window.location.pathname);
      expires.current = "";
      setExpiresAt("");
      setError("");
      return true;
    } catch {
      setError(
        "Phone tracking stopped. Reconnect and retry Stop Sharing to close the viewing link; it expires automatically.",
      );
      return false;
    } finally {
      setBusy(false);
    }
  }, [flush]);
  useEffect(() => {
    if (!active) return;
    const timer = setInterval(() => {
      if (expires.current && sessionExpired(expires.current)) {
        setSos(false);
        setActive(false);
        setDemo(false);
        queue.current = [];
        setError("Your sharing session has expired.");
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [active, viewer]);
  useEffect(() => {
    if (!active || viewer) return;
    if (demo) {
      let i = 0;
      setStreet("Vilakazi Street · Orlando West, Soweto");
      const tick = () => {
        const index = i % SOWETO_ROUTE.length;
        const coords = SOWETO_ROUTE[index];
        if (!coords) return;
        const speed = index < 3 ? 3.8 : index > 12 ? 5.4 : 42 + Math.sin(i) * 6;
        add(coords[0], coords[1], speed, 5);
        i++;
      };
      tick();
      const timer = setInterval(tick, 2500);
      return () => clearInterval(timer);
    }
    if (!navigator.geolocation) {
      setError("Location is not supported on this device.");
      setActive(false);
      return;
    }
    const watch = navigator.geolocation.watchPosition(
      (p) => {
        const c = p.coords,
          prev = previous.current;
        const seconds = prev ? (p.timestamp - new Date(prev.recorded_at).getTime()) / 1000 : 0;
        const inferred =
          prev && seconds > 0
            ? (haversine(prev, { lat: c.latitude, lng: c.longitude }) / seconds) * 3600
            : 0;
        add(
          c.latitude,
          c.longitude,
          Math.max(0, Math.min(500, c.speed === null ? inferred : c.speed * 3.6)),
          c.accuracy,
        );
      },
      (e) => {
        setError(
          e.code === 1
            ? "Location permission is blocked. Allow location in your browser, then start again."
            : "GPS signal unavailable. Waiting for a better signal.",
        );
        if (e.code === 1) void stop();
      },
      { enableHighAccuracy: true, maximumAge: 1000, timeout: 20000 },
    );
    return () => navigator.geolocation.clearWatch(watch);
  }, [active, demo, viewer, add, stop]);
  useEffect(() => {
    if (!active || viewer) return;
    let lock: WakeLockSentinel | undefined;
    let ended = false;
    const request = async () => {
      try {
        if (
          document.visibilityState === "visible" &&
          "wakeLock" in navigator &&
          (!lock || lock.released)
        ) {
          const next = await navigator.wakeLock.request("screen");
          if (ended) await next.release();
          else {
            lock = next;
            setWakeState("Screen kept awake");
            next.addEventListener("release", () => setWakeState("Screen awake paused"));
          }
        }
      } catch {
        setWakeState("Screen awake unavailable");
      }
    };
    void request();
    document.addEventListener("visibilitychange", request);
    return () => {
      ended = true;
      setWakeState("Screen awake off");
      void lock?.release();
      document.removeEventListener("visibilitychange", request);
    };
  }, [active, viewer]);
  const triggerSos = useCallback(async () => {
    if (!active || viewer || !sessionRef.current) return;
    setSos(true);
    try {
      await setSessionSos(sessionRef.current, true);
    } catch {
      setError(
        "SOS is shown on this phone but could not reach viewers. Send SOS via WhatsApp or reconnect and retry.",
      );
    }
  }, [active, viewer]);
  const clearSos = useCallback(async () => {
    if (!sessionRef.current || viewer) return;
    try {
      await setSessionSos(sessionRef.current, false);
      setSos(false);
    } catch {
      setError("Unable to clear SOS. Reconnect and try again.");
    }
  }, [viewer]);
  const last = points.at(-1);
  const geocoded = useRef<Point | null>(null);
  useEffect(() => {
    if (!last || demo) return;
    const prev = geocoded.current;
    if (prev && haversine(prev, last) < 0.15) return;
    geocoded.current = last;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      void fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${last.lat}&lon=${last.lng}`,
        { signal: controller.signal },
      )
        .then((r) => {
          if (!r.ok) throw Error();
          return r.json();
        })
        .then((data: { address?: { road?: string; suburb?: string; city?: string } }) => {
          setStreet(
            [data.address?.road, data.address?.suburb || data.address?.city]
              .filter(Boolean)
              .join(" · ") || "Location acquired",
          );
        })
        .catch(() => {
          if (!controller.signal.aborted) setStreet("Location acquired · street unavailable");
        });
    }, 1200);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [last, demo]);
  const share = useCallback(async () => {
    const id = viewerId || sessionRef.current?.id;
    if (!id) return;
    const url = new URL(window.location.origin + window.location.pathname);
    url.searchParams.set("session", id);
    url.searchParams.set("mode", "view");
    try {
      await navigator.clipboard.writeText(url.toString());
      return true;
    } catch {
      setError("Clipboard unavailable. Your viewing link: " + url.toString());
      return false;
    }
  }, [viewerId]);
  return {
    points,
    last,
    session,
    active,
    demo,
    viewer,
    viewerId,
    battery,
    online,
    connected,
    sos,
    triggerSos,
    clearSos,
    wakeState,
    busy,
    error,
    expiresAt,
    street,
    start,
    stop,
    share,
  };
}

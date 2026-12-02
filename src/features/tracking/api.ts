import { supabase } from "@/integrations/supabase/client";
import type { Point, TrackingSession } from "./model";
import type { Json } from "@/integrations/supabase/types";
export async function createSession(): Promise<TrackingSession> {
  const { data, error } = await supabase.rpc("create_tracking_session", {
    p_device_name: /Mobi|Android/i.test(navigator.userAgent) ? "Mobile phone" : "Desktop",
  });
  if (error) throw error;
  return data as unknown as TrackingSession;
}
export async function appendPoints(session: TrackingSession, points: Point[]) {
  const { error } = await supabase.rpc("append_tracking_points", {
    p_session_id: session.id,
    p_write_token: session.write_token,
    p_points: points as unknown as Json,
  });
  if (error) throw error;
}
export async function stopSession(session: TrackingSession) {
  const { error } = await supabase.rpc("stop_tracking_session", {
    p_session_id: session.id,
    p_write_token: session.write_token,
  });
  if (error) throw error;
}
export async function readSession(
  id: string,
): Promise<{ active: boolean; expires_at?: string; points: Point[] }> {
  const all: Point[] = [];
  let offset = 0;
  while (true) {
    const { data, error } = await supabase.rpc("read_tracking_session", {
      p_session_id: id,
      p_offset: offset,
    });
    if (error) throw error;
    const result = data as unknown as { active: boolean; expires_at?: string; points: Point[] };
    all.push(...result.points);
    if (result.points.length < 1000) return { ...result, points: all };
    offset += 1000;
  }
}

import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";
const requestSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("read"), sessionId: z.uuid() }),
  z.object({ action: z.literal("upload"), sessionId: z.uuid(), writeToken: z.uuid() }),
]);
export const profilePhotoAccess = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => requestSchema.parse(input))
  .handler(async ({ data }) => {
    const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
    const url = process.env["SUPABASE_URL"];
    if (!key || !url) throw new Error("Photo storage is unavailable.");
    const publicClient = createClient<Database>(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: {
        fetch: (input, init) => {
          const h = new Headers(init?.headers);
          if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`)
            h.delete("Authorization");
          h.set("apikey", key);
          return fetch(input, { ...init, headers: h });
        },
      },
    });
    if (data.action === "upload") {
      const { data: allowed, error } = await publicClient.rpc("verify_tracking_device", {
        p_session_id: data.sessionId,
        p_write_token: data.writeToken,
      });
      if (error || !allowed) throw new Error("Only the active sharing device can upload a photo.");
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const path = `${data.sessionId}/${crypto.randomUUID()}.jpg`;
      const { data: upload, error: uploadError } = await supabaseAdmin.storage
        .from("person-avatars")
        .createSignedUploadUrl(path);
      if (uploadError || !upload) throw new Error("Could not prepare photo upload.");
      return {
        name: null as string | null,
        avatarUrl: null as string | null,
        path,
        token: upload.token,
      };
    }
    const { data: raw, error } = await publicClient.rpc("read_tracking_profile", {
      p_session_id: data.sessionId,
    });
    if (error) throw new Error("Could not read the person profile.");
    const profile = raw as { name?: string | null; avatar_path?: string | null } | null;
    if (!profile)
      return {
        name: null as string | null,
        avatarUrl: null as string | null,
        path: null,
        token: null,
      };
    let avatarUrl: string | null = null;
    if (profile.avatar_path?.startsWith(data.sessionId + "/")) {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data: signed } = await supabaseAdmin.storage
        .from("person-avatars")
        .createSignedUrl(profile.avatar_path, 60);
      avatarUrl = signed?.signedUrl ?? null;
    }
    return { name: profile.name ?? null, avatarUrl, path: null, token: null };
  });

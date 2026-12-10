<!-- LOVABLE:BEGIN -->

> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.

<!-- LOVABLE:END -->

## App architecture

- Keep browser GPS and device APIs inside the tracking hook effects; SSR must never evaluate browser globals.
- Keep session capabilities in database RPCs: the viewing UUID reads one active session, while the separate device token controls writes and stop; direct table access stays locked to prevent enumeration.
- Broadcast coordinate-free route-change notifications on per-session topics and fetch through capability-checked RPCs; expiry remains enforced on every read/write.
- Lazy-load Leaflet behind ClientOnly only when Live Map is selected and use OpenStreetMap street tiles; the inline map never covers telemetry and Telemetry remains the low-data fallback.
- Keep phone installation manifest-only with user-approved browser prompts; no service worker is needed for home-screen support.
- Treat phone/email contact fields as consent invitation addresses, never as location lookup credentials; accept only session viewing links for remote GPS.

- Attach consented name/photo profiles to each expiring tracking session, not to public contact directories; only the device capability can edit them.
- Keep avatars in private Storage; mint upload URLs only after checking the device capability and 60-second read URLs only after checking an active viewing capability.
- Personalized invitations contain only a display name and never a tracking or write capability; recipients explicitly consent before creating their own session.
- Store viewer registrations only in browser storage with validated viewing links; contact and IMEI references never authorize GPS access.

- Build outgoing trip links from the viewing capability only, and show safe-arrival sharing only after the stop RPC confirms revocation; device tokens must never enter outgoing messages.

- Enforce custom durations in the creation RPC and SOS writes with the device capability; viewers read SOS only for active sessions.
- Keep the cancellable two-second SOS hold in SosControl; WhatsApp messages require a GPS fix and never imply automatic emergency dispatch.

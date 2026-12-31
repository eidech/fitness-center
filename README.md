# Fitness Center

Self-hosted, multi-user strength & cardio tracking PWA with a **Deterministic Safety Guardrail Engine**, **Just-in-Time Quick Plan** (15-min increments), **Apple Watch / Apple Health Webhook Sync**, and a **Streamable HTTP MCP server** for Gemini.

## Key Features
- **Deterministic Safety Guardrails:** Hard-enforced cardiovascular & BP-safe rules (effort cap / reps-in-tank floor, minimum rep floor, minimum rest interval, excluded modalities like heavy isometrics & Valsalva max lifts, and cardio HR cap) that validate every AI-proposed workout before display.
- **Plain-English Effort Scale:** Uses "Reps Left in the Tank" (`4+ left`, `3 left`, `2 left`, `0–1 left`) for strength and Talk-Test labels (`Easy`, `Steady`, `Brisk`, `Too Hard`) for cardio, while storing numeric RPE under the hood.
- **One-Button Quick Plan:** Pick your available time (`15m–90m` in 15-min increments) + Focus + Readiness; runs a server-side Gemini workflow (with deterministic offline fallback) gated by the Safety Validator.
- **Apple Watch Sync (Zero Manual HR Entry):** Authenticated webhook (`POST /api/integrations/apple-health`) triggered on demand via a 1-tap iOS Shortcut (`Sync Fitness Center`) or Health Auto Export.
- **Remote MCP Server:** Streamable HTTP JSON-RPC 2.0 endpoint at `POST /api/mcp` authenticated via per-user Bearer token.
- **Multi-User Google OAuth:** Invite/allowlist-only sign-in via Auth.js v5.

## Local Development
```bash
cp .env.example .env
npm install
npm test
npm run dev
```

## Self-Hosting with Docker Compose + Cloudflared
1. Copy `.env.example` to `.env` on your server and fill in `AUTH_SECRET`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, `ADMIN_EMAILS`, `ALLOWED_EMAILS`, `POSTGRES_PASSWORD`, and `GEMINI_API_KEY`.
2. Deploy or update from your workstation over SSH:
   ```powershell
   # First deploy (also seeds the shared exercise library):
   .\scripts\deploy.ps1 -SshHost <your-ssh-host> -RemoteDir "~/docker/fitness-center" -SeedDb

   # Subsequent updates:
   .\scripts\deploy.ps1 -SshHost <your-ssh-host> -RemoteDir "~/docker/fitness-center"
   ```
3. Point your Cloudflared Published Application route (e.g. `fit.example.com`) to `http://localhost:3080` (or `http://fitness-center-app:3000` if `cloudflared` shares the Docker network).

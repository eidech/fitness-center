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
1. Clone this repo on your Linux server (e.g. `/mnt/samsung_ssd/development/fitness-center`), copy `.env.example` to `.env` (`chmod 600 .env`), and fill in `AUTH_SECRET`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, `ADMIN_EMAILS`, `ALLOWED_EMAILS`, `POSTGRES_PASSWORD`, `NEXT_PUBLIC_APP_URL`, and optionally `GEMINI_API_KEY`.
   - `.dockerignore` excludes `.env` from the Docker build context; `NEXT_PUBLIC_APP_URL` is passed explicitly as a build arg.
2. Deploy from your workstation over SSH using `scripts/deploy.ps1`:
   ```powershell
   # First deploy (builds/starts app + db, then runs one-off schema push & idempotent seed):
   .\scripts\deploy.ps1 -SshHost <your-ssh-host> -Migrate

   # Subsequent app-only deploys (skips migrate):
   .\scripts\deploy.ps1 -SshHost <your-ssh-host>
   ```
   Or directly on the server:
   ```bash
   cd /mnt/samsung_ssd/development/fitness-center
   git pull --ff-only
   docker compose up -d --build
   # Run on first deploy or when src/db/schema.ts changes:
   docker compose --profile tools run --rm migrate
   ```
3. Networking:
   - `app` binds to `127.0.0.1:3080:3000` (localhost-only, not exposed on LAN) and attaches to both `default` and the external `cloudflared_default` Docker network.
   - `db` stays on `default` only.
   - Point your Cloudflared Published Application route (e.g. `fit.example.com`) to `http://fitness-center-app:3000`.
4. Verify health:
   ```bash
   docker compose ps
   curl -fsS http://127.0.0.1:3080/api/health
   ```

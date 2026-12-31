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
1. Copy `.env.example` to `.env` and fill in `AUTH_SECRET`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, `ADMIN_EMAILS`, `ALLOWED_EMAILS`, `POSTGRES_PASSWORD`, and `GEMINI_API_KEY`.
2. Start the stack:
   ```bash
   docker compose up -d --build
   ```
3. Push the Drizzle schema and seed the shared exercise library:
   ```bash
   docker compose exec app npx drizzle-kit push
   docker compose exec app npm run db:seed
   ```
4. Point your Cloudflared tunnel hostname (e.g. `fit.example.com`) to `http://localhost:3080`.

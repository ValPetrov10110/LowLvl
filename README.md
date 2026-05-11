# LowLvl

> From code to CPU.

Interactive systems-engineering education platform. See `SPRINT_1.md` for the current build sprint.

## Quick start

```bash
# 1. Install deps
pnpm install

# 2. Start Postgres
pnpm db:up

# 3. Copy env vars and edit AUTH_SECRET
cp .env.example .env
# (edit .env: set AUTH_SECRET to `openssl rand -base64 32`)

# 4. Run migrations + seed
cd apps/web && pnpm db:push && pnpm db:seed && cd ../..

# 5. Run the dev server
pnpm dev
```

Open http://localhost:3000.

## Structure

- `apps/web` — the Next.js app
- `packages/` — shared packages (empty in Sprint 1)
- `docker/` — local infrastructure
- `scripts/` — operational scripts

## Tech

Next.js 15 · React 19 · TypeScript · Tailwind v4 · shadcn/ui · Geist · Postgres + Drizzle · Auth.js v5 · Biome · Vitest · Playwright.

## License

TBD.

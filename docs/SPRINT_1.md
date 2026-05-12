# Sprint 1 — Foundation

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:subagent-driven-development` (recommended) or `superpowers:executing-plans` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Sprint:** 1 of ~11 to local v0.1
**Date drafted:** 2026-05-11
**Spec / brainstorm source:** `/home/Valentin/.claude/plans/important-context-we-are-glowing-pretzel.md`
**Goal:** Stand up the LowLvl project skeleton — Next.js 15 + TS + Tailwind v4 + shadcn + Geist + Drizzle/Postgres + Auth.js dev-mode — so that running `pnpm dev` shows a styled landing page with the locked aesthetic, you can sign in as a dev user, and you land on an auth-gated dashboard that displays a "Learn C" track card read from the database.

**Architecture (one paragraph):** A single Next.js 15 app inside a pnpm + turborepo monorepo. Tailwind v4 with custom design tokens drives the locked aesthetic (deep near-black + terminal-green + Geist). Postgres runs locally via Docker; Drizzle is the typed ORM. Auth.js v5 ships with a Credentials provider hardcoded to a single dev user (so we never hit a login wall locally). A thin adapter layer (`LocalDb`, `LocalAuth`) sits between the app and infra primitives — this is the seed of the local/cloud adapter pattern that the Go-Public sprint will exploit later. Tests use Vitest (unit) and Playwright (e2e) with one smoke test to lock the contract in place.

**Tech stack touched this sprint:** Node 24 LTS · pnpm 10 · Turborepo 2 · Next.js 15 (App Router) · React 19 · TypeScript 5.7 · Tailwind CSS v4 · shadcn/ui · Geist Sans + Geist Mono via `next/font` · Postgres 16 (Docker) · Drizzle ORM + `postgres` driver · Auth.js v5 (`next-auth@beta`) · Biome 2 · Vitest 3 · Playwright 1.

---

## What you'll have at the end of this sprint

A working, styled local app:

- `pnpm dev` → http://localhost:3000 shows a dark, monospace-accented landing page with the tagline **"From code to CPU."** and a CTA button.
- Click "Sign in" → land on a one-button dev sign-in page → click → authenticated.
- Land on `/dashboard` → see one card: **Learn C** (with mock progress 0%, status "Available"). Data is read from Postgres, not hardcoded in the page.
- `docker compose up -d` brings up local Postgres. Drizzle migrations are checked in. A seed script populates the `Track` and `Section` rows.
- `pnpm test` runs Vitest (passes — only one trivial test for now). `pnpm test:e2e` runs Playwright and confirms the landing page renders.
- `pnpm lint` / `pnpm format` use Biome.
- `README.md` documents how to set up from a clean clone in under 5 minutes.

You will **not** yet have: lesson rendering, the sandbox runner, gdb integration, the "I'm Stuck" AI, visualizers, project workshops, real auth, or payments. Those are Sprints 2-11.

---

## Goals (testable)

1. Repo conventions established (monorepo layout, formatting, scripts) and committed.
2. App runs locally on port 3000.
3. Aesthetic system is real — terminal-green accent, Geist fonts loaded, deep near-black background, monospace tags visible.
4. Dev-mode auth works end-to-end (sign in → session cookie → middleware-protected dashboard).
5. Postgres + Drizzle + initial schema migrated; dashboard reads tracks from DB.
6. Adapter pattern is in place even though only `LocalDb` and `LocalAuth` exist today.
7. One Playwright smoke test passes against the landing page.
8. Clean git history of focused commits — anyone can follow along.

---

## Feature overview (plain English)

We are building the empty house before any furniture goes in. By the end of this sprint, none of LowLvl's unique features exist yet — no lessons, no visualizers, no AI — but the *house* is fully wired: the framework is up, the database is connected, auth works, the aesthetic is correctly applied, the tooling is set, and we can verify everything end-to-end.

This sprint is intentionally about *infrastructure and tone* because both are far cheaper to get right now than to retrofit. A wrong design-token decision in Sprint 1 propagates to every screen we'll ever build. A wrong monorepo layout means painful migrations in Sprint 4. We pay attention here so we can move fast for the next ten sprints.

---

## Architecture reasoning (WHY — read this before you start)

> The brainstorm plan file already locked the *what.* This section explains the *why* so you (or Codex) can make good judgment calls when reality forces deviations.

### Why a monorepo (pnpm + turborepo) from day 1
We will end up with at least: the Next.js app, a `lessons` content package (MDX + metadata), a `sandbox-runner` package (the Docker abstraction), a shared `design-tokens` package, and possibly a `visualizers` package. Setting up the monorepo when it's empty is cheap. Migrating a single-app project into a monorepo at Sprint 5 is annoying — file paths, imports, build orchestration all churn. **Pay the small cost now.** Turborepo handles caching and orchestration; pnpm handles workspaces and dedupes node_modules.

### Why Next.js 15 App Router (not SvelteKit, Remix, Astro, or plain Vite)
- React 19 + Server Components let us co-locate data fetching with rendering (read tracks from Postgres in a server component, no API layer needed for read-only pages).
- File-based routing fits an education product naturally (`/learn/c/strings/lesson-3` is just a file path).
- MDX support is first-class — critical because Sprint 3 introduces MDX-authored lessons.
- Vercel-native — the Go-Public sprint becomes mostly env-vars + adapter swaps, not a re-platform.
- Largest talent / pattern pool means Codex generates correct code more often.

### Why Drizzle (not Prisma)
Drizzle is SQL-first: you write schema in TypeScript, but queries read like SQL. Prisma's DSL is a layer of indirection that obscures perf issues and complicates raw queries we will absolutely need (e.g., `gdb`-driven lesson queries with custom predicates). Drizzle's TS inference is best-in-class; we get autocomplete on column names without the Prisma client-generation step. Bonus: Drizzle's bundle size and cold-start time are tiny — relevant for serverless when we cloud-deploy.

### Why local Postgres in Docker (not SQLite)
SQLite would be tempting for "local-first" but has subtle behavior gaps with Postgres (locking, JSON, FTS, types, transaction isolation). When we eventually flip to Neon or Vercel Postgres in production, we want zero "but it worked locally on SQLite" surprises. Running real Postgres locally is 30 seconds of Docker. **Match the production target in dev** — universal advice that costs almost nothing here.

### Why Auth.js v5 dev-mode with Credentials provider
Real auth (OAuth, email magic links) is a future-sprint concern. But we want a real, cookie-based session from Sprint 1 because every server component needs the session shape to exist. The dev-mode Credentials provider gives us this with a single hardcoded user — no password, no email — flipping a real provider in later is a 1-day swap because the rest of the app already speaks "session." This is the local/cloud adapter pattern applied to auth.

### Why the adapter pattern from Sprint 1 even though it's almost a no-op today
Once you have business logic calling `db.tracks.find()` and `auth.currentUser()`, refactoring those to flow through an interface is *miserable.* If we start with the interface in place, the cost is ~10 extra lines today and ~0 future-pain. We'll exercise the pattern harder in Sprint 2 when the sandbox runner has a real `LocalDocker` vs `VercelSandbox` split.

### Why Tailwind v4 (not v3)
Tailwind v4 (GA mid-2025) has a new Oxide engine (faster builds), native CSS variable theming (perfect for our design tokens), and a much simpler config — `@theme` blocks in CSS instead of `tailwind.config.ts`. shadcn/ui supports v4 now. For a greenfield project in 2026, v4 is the default. The only risk is that some third-party Tailwind utilities haven't migrated; we don't use any.

### Why Biome (not ESLint + Prettier)
One binary, one config, ~10x faster than ESLint+Prettier combined, no ESLint plugin hellscape. Codex generates clean Biome-compliant code. The minor cost is that some niche rules from `eslint-plugin-react` aren't 1:1 in Biome — none of those niches matter for this project.

### Why Geist + monospace-everywhere
The locked aesthetic depends on monospace being a *first-class* type role, not a code-only role. Geist Sans + Geist Mono are tuned to pair (same vertical metrics, matching weights), free, and Vercel-built. We load them via `next/font` so they self-host (no CLS, no Google CDN dependency). Berkeley Mono is the eventual "brand-defining" upgrade but Geist Mono is plenty for v0.1.

### Why design tokens via CSS variables (not Tailwind theme literals)
We will absolutely tweak the green accent (`#22ff88` → maybe `#2af085` → maybe a slightly cooler hue) and the surface darkness 30 times before we ship. If those values are CSS variables, the change is one line in `globals.css`. If they're Tailwind config constants, every component re-builds. CSS variables also let us potentially expose a "high-contrast" or "more green" theme later without touching components.

---

## Out of scope for Sprint 1 (do NOT build any of these)

- Lesson rendering (MDX pipeline, code cells, visualizer panes) — Sprint 3 and beyond
- Sandbox runner / Docker exec / xterm — Sprint 2
- Real Auth providers (OAuth, email) — Go-Public sprint
- Payments / Stripe / tier gating — Go-Public sprint
- Visualizers (V1/V2/V4/V5/V6) — Sprint 4 and beyond
- "I'm Stuck" AI — Sprint 6
- Project workshop atom (multi-file workspace) — Sprint 7
- gdb-MI integration — Sprint 8
- The §8 Pointers preview lesson — Sprint 9
- Engineering stat cards / XP / streaks — Sprint 10
- Build log / blog / changelog — Go-Public sprint
- Mobile responsiveness — best-effort; not a Sprint 1 priority
- Internationalization
- Accessibility audit (we won't break a11y, but full audit is Sprint 11)

If you find yourself adding any of the above, **stop** — the sprint scope has slipped.

---

## Target folder structure (state at end of Sprint 1)

```
LowLvl/
├── .env.example
├── .gitignore
├── README.md
├── SPRINT_1.md                       (this file)
├── biome.json
├── package.json                      (workspace root)
├── pnpm-workspace.yaml
├── turbo.json
├── tsconfig.base.json
├── docker/
│   └── docker-compose.yml            (postgres dev container)
├── scripts/
│   ├── db-up.sh
│   ├── db-down.sh
│   └── db-reset.sh
├── apps/
│   └── web/                          (the Next.js app)
│       ├── app/
│       │   ├── (marketing)/
│       │   │   ├── layout.tsx
│       │   │   └── page.tsx          (landing)
│       │   ├── (app)/
│       │   │   ├── layout.tsx        (auth-gated shell)
│       │   │   └── dashboard/
│       │   │       └── page.tsx      (track grid)
│       │   ├── api/
│       │   │   └── auth/
│       │   │       └── [...nextauth]/
│       │   │           └── route.ts
│       │   ├── auth/
│       │   │   └── signin/
│       │   │       └── page.tsx
│       │   ├── globals.css           (Tailwind v4 @theme + design tokens)
│       │   └── layout.tsx            (root: fonts, providers)
│       ├── components/
│       │   ├── ui/                   (shadcn primitives)
│       │   │   ├── button.tsx
│       │   │   └── card.tsx
│       │   ├── layout/
│       │   │   ├── navbar.tsx
│       │   │   └── footer.tsx
│       │   ├── marketing/
│       │   │   └── hero.tsx
│       │   └── dashboard/
│       │       ├── track-grid.tsx
│       │       └── track-card.tsx
│       ├── lib/
│       │   ├── adapters/
│       │   │   ├── index.ts          (interface exports)
│       │   │   ├── db.local.ts
│       │   │   └── auth.local.ts
│       │   ├── auth/
│       │   │   └── config.ts         (Auth.js v5 config)
│       │   └── db/
│       │       ├── client.ts
│       │       ├── schema.ts
│       │       └── seed.ts
│       ├── drizzle/                  (Drizzle migration output dir)
│       │   └── (generated migration files)
│       ├── tests/
│       │   ├── unit/
│       │   │   └── adapters.test.ts  (one Vitest unit)
│       │   └── e2e/
│       │       └── landing.spec.ts   (one Playwright smoke test)
│       ├── components.json           (shadcn config)
│       ├── drizzle.config.ts
│       ├── middleware.ts             (Auth.js middleware)
│       ├── next.config.ts
│       ├── package.json
│       ├── playwright.config.ts
│       ├── postcss.config.mjs
│       ├── tsconfig.json
│       └── vitest.config.ts
└── packages/
    └── .gitkeep                      (reserved for future)
```

Notes on layout decisions:

- `apps/web` (not `web/` or `app/`) — leaves room for `apps/admin`, `apps/docs` later.
- `packages/.gitkeep` — empty for now, but communicates intent. We'll fill it from Sprint 5 onward.
- Route group `(marketing)` vs `(app)` — segments the marketing site (public, can be statically optimized later) from the authenticated product surface.
- `lib/adapters/` — interface layer. Even though there's only one impl per interface today, the interface is the *contract* for the Go-Public sprint.
- `tests/unit/` and `tests/e2e/` — co-located with the app rather than in a separate top-level package, because Sprint 1's test surface is tiny and the indirection cost would dominate.

---

## Prerequisites checklist (verify before starting Task 1)

- [x] **Node 24 LTS** installed: `node --version` shows `v24.x.x`. If not, install via `nvm install 24 && nvm use 24`.
- [x] **pnpm 10+** installed: `pnpm --version`. If not: `npm install -g pnpm@latest`.
- [x] **Docker** + **Docker Compose** v2 installed: `docker compose version` works.
- [x] **git** installed and configured (`git config --global user.name`, `user.email`).
- [x] **psql** CLI installed (optional but useful for poking at the DB): `psql --version`.
- [x] A code editor with TypeScript LSP (VS Code / Cursor / Zed / Neovim — any).
- [x] You are in `/home/Valentin/Coding/LowLvl/` (empty).

---

## Implementation tasks

> **Convention:** each task has a "Files" header listing what gets created/modified, then numbered steps. Every step is ~2-5 minutes. Run validation commands as shown. Commit at the end of every task (you'll see why in the validation section — small commits = easy bisection later).

> **For Codex:** if a command's output drifts (newer version of a CLI prompts differently, a package version isn't found), adapt minimally but stay within the spirit of the step. Don't invent additional steps not in the plan.

---

### Task 1 — Initialize the monorepo

**Files:**
- Create: `package.json`
- Create: `pnpm-workspace.yaml`
- Create: `turbo.json`
- Create: `.gitignore`
- Create: `.env.example`
- Create: `tsconfig.base.json`
- Create: `README.md` (skeleton)

- [x] **Step 1: Initialize git**

```bash
cd /home/Valentin/Coding/LowLvl
git init
git branch -M main
```

Expected: a `.git/` directory created, branch `main`.

- [x] **Step 2: Create the workspace `package.json`**

Create `package.json`:

```json
{
  "name": "lowlvl",
  "version": "0.0.0",
  "private": true,
  "packageManager": "pnpm@10.0.0",
  "engines": {
    "node": ">=24.0.0"
  },
  "scripts": {
    "dev": "turbo run dev",
    "build": "turbo run build",
    "lint": "turbo run lint",
    "format": "biome format --write .",
    "format:check": "biome format .",
    "check": "biome check .",
    "test": "turbo run test",
    "test:e2e": "turbo run test:e2e",
    "db:up": "bash scripts/db-up.sh",
    "db:down": "bash scripts/db-down.sh",
    "db:reset": "bash scripts/db-reset.sh"
  },
  "devDependencies": {
    "@biomejs/biome": "^2.0.0",
    "turbo": "^2.0.0",
    "typescript": "^5.7.0"
  }
}
```

> 💡 **Why workspace root has its own scripts:** every command becomes `pnpm <cmd>` regardless of which app or package you're in. Turborepo orchestrates the actual work across apps.

- [x] **Step 3: Create the pnpm workspace manifest**

Create `pnpm-workspace.yaml`:

```yaml
packages:
  - apps/*
  - packages/*
```

- [x] **Step 4: Create the Turborepo config**

Create `turbo.json`:

```json
{
  "$schema": "https://turbo.build/schema.json",
  "tasks": {
    "dev": {
      "cache": false,
      "persistent": true
    },
    "build": {
      "dependsOn": ["^build"],
      "outputs": [".next/**", "!.next/cache/**", "dist/**"]
    },
    "lint": {
      "dependsOn": ["^lint"]
    },
    "test": {
      "dependsOn": ["^build"]
    },
    "test:e2e": {
      "dependsOn": ["^build"],
      "cache": false
    }
  }
}
```

- [x] **Step 5: Create `.gitignore`**

Create `.gitignore`:

```
# Dependencies
node_modules/
.pnpm-store/

# Next.js
.next/
out/

# Build outputs
dist/
build/

# Testing
coverage/
playwright-report/
test-results/

# Environment
.env
.env.local
.env*.local
!.env.example

# IDE / Editor
.vscode/
.idea/
*.swp
*.swo
.DS_Store

# Logs
*.log
npm-debug.log*
pnpm-debug.log*

# Turborepo
.turbo/

# Postgres data volume (mounted by docker-compose)
docker/postgres-data/
```

- [x] **Step 6: Create `.env.example`**

Create `.env.example`:

```bash
# Local Postgres (matches docker/docker-compose.yml)
DATABASE_URL="postgresql://lowlvl:lowlvl@localhost:5433/lowlvl"

# Auth.js secret (generate one with: openssl rand -base64 32)
AUTH_SECRET="replace-me-with-openssl-rand-base64-32"

# Auth.js URL (local dev)
AUTH_URL="http://localhost:3000"
```

- [x] **Step 7: Create the shared TypeScript base config**

Create `tsconfig.base.json`:

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "esModuleInterop": true,
    "forceConsistentCasingInFileNames": true,
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "skipLibCheck": true,
    "isolatedModules": true,
    "resolveJsonModule": true,
    "allowJs": false,
    "incremental": true,
    "jsx": "preserve",
    "verbatimModuleSyntax": true
  },
  "exclude": ["node_modules", ".next", "dist", "build"]
}
```

> 💡 **Why `noUncheckedIndexedAccess`:** when you do `arr[0]`, TS will give you `T | undefined`. This catches a class of "I thought it was defined" bugs that systems-grade engineers care about. Worth the friction.

- [x] **Step 8: Create the README skeleton**

Create `README.md`:

```markdown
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
```

- [x] **Step 9: Install workspace-level dev dependencies**

```bash
pnpm install
```

Expected: `node_modules/` and `pnpm-lock.yaml` created at the root. No errors. (You'll see "WARN" lines about empty workspace packages — that's fine.)

- [x] **Test: workspace is sound**

Run from the repo root:

```bash
ls -la                        # confirms package.json · pnpm-workspace.yaml · turbo.json · .gitignore · .env.example · tsconfig.base.json · README.md
pnpm --version                # >= 10
pnpm biome --version          # >= 2.0
test -d node_modules && echo "deps installed" || echo "MISSING"
```

Expected: every file listed, both versions print, `deps installed`. No errors.

- [x] **Step 10: Commit**

```bash
git add .
git commit -m "chore: initialize monorepo skeleton (pnpm + turborepo)"
```

---

### Task 2 — Scaffold the Next.js app

**Files:**
- Create: `apps/web/` (via `create-next-app`)
- Modify: `apps/web/package.json`
- Modify: `apps/web/tsconfig.json`
- Create: `apps/web/next.config.ts`

- [x] **Step 1: Scaffold with create-next-app**

```bash
cd /home/Valentin/Coding/LowLvl
pnpm dlx create-next-app@latest apps/web \
  --typescript \
  --app \
  --tailwind \
  --src-dir false \
  --eslint false \
  --import-alias "@/*" \
  --use-pnpm \
  --turbopack \
  --skip-install
```

> If the CLI rejects an unknown flag (newer versions tighten the API), drop unrecognized flags and answer prompts to match: TypeScript yes, App Router yes, Tailwind yes, src/ dir no, ESLint no (we use Biome), Turbopack yes, import alias `@/*`.

Expected: `apps/web/` populated with a Next.js 15 starter.

- [x] **Step 2: Replace the app's `package.json` with our scripts**

Open `apps/web/package.json` and replace its `scripts`, add `db:*` scripts. The full file should be:

```json
{
  "name": "@lowlvl/web",
  "version": "0.0.0",
  "private": true,
  "scripts": {
    "dev": "next dev --turbopack -p 3000",
    "build": "next build",
    "start": "next start -p 3000",
    "lint": "biome check .",
    "typecheck": "tsc --noEmit",
    "test": "vitest run",
    "test:watch": "vitest",
    "test:e2e": "playwright test",
    "db:generate": "drizzle-kit generate",
    "db:push": "drizzle-kit push",
    "db:studio": "drizzle-kit studio",
    "db:seed": "tsx lib/db/seed.ts"
  },
  "dependencies": {
    "next": "^15.0.0",
    "react": "^19.0.0",
    "react-dom": "^19.0.0"
  },
  "devDependencies": {
    "@types/node": "^22.0.0",
    "@types/react": "^19.0.0",
    "@types/react-dom": "^19.0.0",
    "typescript": "^5.7.0"
  }
}
```

> 💡 **Why `@lowlvl/web`:** scoped name reserves the namespace and helps grep distinguish our packages from third-party ones in `pnpm-lock.yaml`.

- [x] **Step 3: Update `apps/web/tsconfig.json` to extend the base**

Replace `apps/web/tsconfig.json` with:

```json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": {
    "plugins": [{ "name": "next" }],
    "paths": {
      "@/*": ["./*"]
    }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules", ".next"]
}
```

- [x] **Step 4: Convert `next.config.js` → `next.config.ts`**

If `apps/web/next.config.js` exists, delete it. Create `apps/web/next.config.ts`:

```ts
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  experimental: {
    typedRoutes: true,
  },
};

export default nextConfig;
```

> 💡 **Why `typedRoutes`:** Next.js generates a typed `Route<>` union so `<Link href="/dashbord">` (typo) fails at compile time. Free safety.

- [x] **Step 5: Install dependencies from the workspace root**

```bash
cd /home/Valentin/Coding/LowLvl
pnpm install
```

Expected: dependencies installed under `apps/web/node_modules` AND deduped at the root.

- [x] **Step 6: Verify the app boots**

```bash
pnpm --filter @lowlvl/web dev
```

Expected: Next.js dev server starts on http://localhost:3000. Browser should show the default Next.js starter page. Stop the server (Ctrl-C).

- [x] **Test: app boots and typechecks**

```bash
pnpm --filter @lowlvl/web typecheck   # exit code 0, no errors
```

Then in a separate terminal (Ctrl-C to stop after verifying):

```bash
pnpm --filter @lowlvl/web dev
```

Open http://localhost:3000 in a browser. Expected: the default Next.js starter page renders. Stop the server.

- [x] **Step 7: Commit**

```bash
git add .
git commit -m "feat(web): scaffold Next.js 15 app with TS + App Router"
```

---

### Task 3 — Install and configure Biome

**Files:**
- Create: `biome.json` (root)
- Modify: `package.json` (root) — already includes biome dep from Task 1

- [x] **Step 1: Verify Biome is installed**

```bash
pnpm biome --version
```

Expected: `2.x.x` (it was installed as a workspace root devDep in Task 1).

- [x] **Step 2: Initialize Biome config**

Create `biome.json`:

```json
{
  "$schema": "https://biomejs.dev/schemas/2.0.0/schema.json",
  "vcs": {
    "enabled": true,
    "clientKind": "git",
    "useIgnoreFile": true
  },
  "files": {
    "ignore": [
      "node_modules",
      ".next",
      ".turbo",
      "dist",
      "build",
      "playwright-report",
      "test-results",
      "drizzle"
    ]
  },
  "linter": {
    "enabled": true,
    "rules": {
      "recommended": true,
      "style": {
        "noNonNullAssertion": "warn",
        "useImportType": "error",
        "useNodejsImportProtocol": "error"
      },
      "suspicious": {
        "noConsoleLog": "warn"
      },
      "complexity": {
        "noUselessTypeConstraint": "error"
      },
      "correctness": {
        "noUnusedImports": "error",
        "noUnusedVariables": "warn"
      }
    }
  },
  "formatter": {
    "enabled": true,
    "indentStyle": "space",
    "indentWidth": 2,
    "lineWidth": 100
  },
  "javascript": {
    "formatter": {
      "quoteStyle": "double",
      "trailingCommas": "all",
      "semicolons": "always",
      "arrowParentheses": "always"
    }
  },
  "json": {
    "formatter": {
      "trailingCommas": "none"
    }
  }
}
```

> 💡 **Why `noConsoleLog: warn`:** lets us iterate without the linter screaming, but every `console.log` shows up in CI noise so we clean them up before merging. Production code should use a real logger (Sprint 11).

- [x] **Step 3: Run Biome to format the existing scaffold**

```bash
pnpm biome check --write .
```

Expected: a handful of files reformatted (Next.js's scaffold uses semicolon-less style; we override). No lint errors.

- [x] **Test: Biome runs cleanly**

```bash
pnpm check        # exit code 0
pnpm format:check # exit code 0
```

Expected: zero errors, zero warnings. If a few files reformat, that's fine — the previous step already wrote them.

- [x] **Step 4: Commit**

```bash
git add .
git commit -m "chore: configure Biome (lint + format)"
```

---

### Task 4 — Configure Geist fonts via `next/font`

**Files:**
- Modify: `apps/web/src/app/layout.tsx`

- [x] **Step 1: Install Geist**

```bash
cd /home/Valentin/Coding/LowLvl
pnpm --filter @lowlvl/web add geist
```

> 💡 **Why the `geist` package and not `next/font/google`:** Geist is published as a Node package by Vercel that ships its own optimized font files. Loading via the package self-hosts them — no Google CDN request, no FOUT, zero CLS, and offline-friendly. `next/font/google` would proxy through Google's CDN, which we want to avoid both for privacy and for the cold-start path.

- [x] **Step 2: Replace `apps/web/src/app/layout.tsx`**

Open `apps/web/src/app/layout.tsx`. Replace its contents with:

```tsx
import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";

import "./globals.css";

export const metadata: Metadata = {
  title: "LowLvl — From code to CPU.",
  description: "Interactive systems-engineering education.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${GeistSans.variable} ${GeistMono.variable}`}
      suppressHydrationWarning
    >
      <body className="bg-background text-foreground font-sans antialiased">
        {children}
      </body>
    </html>
  );
}
```

> 💡 **Why `suppressHydrationWarning` on `<html>`:** when we add a theme toggle in a later sprint (or a system-preference-aware initial class), the server-rendered HTML may briefly differ from the client. This one prop on the html element is the documented Next.js way to silence that specific warning without papering over hydration bugs elsewhere.

- [x] **Step 3: Verify the fonts load**
i
Run dev server:

```bash
pnpm --filter @lowlvl/web dev
```

Open http://localhost:3000, open DevTools → Network → filter "Font". You should see `.woff2` files served from `/_next/static/media/`. Inspect the body in DevTools → Computed → `font-family` should be `__GeistSans_...` (Next.js's hashed Geist class).

Stop the server.

- [x] **Test: Geist fonts load and apply**

```bash
pnpm --filter @lowlvl/web dev
```

Open http://localhost:3000 → DevTools:
- **Network tab** (filter: "Font"): you should see at least two `.woff2` requests served from `/_next/static/media/`.
- **Elements → Computed → `<body>`**: `font-family` resolves to a hashed Geist class (e.g. `__GeistSans_…`).
- **Console**: no font-related warnings.

Stop the server (Ctrl-C).

- [x] **Step 4: Commit**

```bash
git add .
git commit -m "feat(web): load Geist Sans + Geist Mono via next/font"
```

---

### Task 5 — Configure Tailwind v4 with locked design tokens

**Files:**
- Modify: `apps/web/src/app/globals.css`
- Modify: `apps/web/src/app/page.tsx` (replace starter content so it doesn't paint over `body`)
- Create: `apps/web/postcss.config.mjs` (if not auto-created)
- Delete (if present): `apps/web/tailwind.config.ts` (Tailwind v4 uses CSS-first config)

- [x] **Step 1: Confirm Tailwind v4 is installed**

```bash
cat apps/web/package.json | grep tailwindcss
```

Expected output includes `"tailwindcss": "^4.0.0"` (create-next-app should have added this). If it's v3, upgrade:

```bash
pnpm --filter @lowlvl/web add tailwindcss@latest @tailwindcss/postcss@latest
```

- [x] **Step 2: Ensure PostCSS is wired**

Create or verify `apps/web/postcss.config.mjs`:

```js
const config = {
  plugins: {
    "@tailwindcss/postcss": {},
  },
};

export default config;
```

- [x] **Step 3: If a `tailwind.config.ts` exists, delete it**

Tailwind v4's CSS-first approach makes JS config unnecessary for our needs. Remove `apps/web/tailwind.config.ts` (and `tailwind.config.js`) if either exists.

- [x] **Step 4: Replace `apps/web/src/app/globals.css` with the design-token system**

```css
@import "tailwindcss";

/* =====================================================================
   LowLvl design tokens
   Locked decisions: deep near-black background + terminal-green accent +
   Geist Sans display / Geist Mono signature. See SPRINT_1.md + brainstorm
   plan for full rationale.
   ===================================================================== */

@theme {
  /* Surfaces */
  --color-background: #0a0a0a;
  --color-surface: #141414;
  --color-surface-hover: #1a1a1a;
  --color-border: #262626;
  --color-border-strong: #3a3a3a;

  /* Text */
  --color-foreground: #ededed;
  --color-foreground-muted: #888888;
  --color-foreground-subtle: #555555;

  /* Accent — terminal green */
  --color-accent: #22ff88;
  --color-accent-hover: #4dffa0;
  --color-accent-muted: #1a8e57;
  --color-accent-foreground: #0a0a0a;

  /* Semantic */
  --color-destructive: #ff5e5e;
  --color-success: #22ff88;
  --color-warning: #ffb800;

  /* Fonts — variables come from next/font in layout.tsx */
  --font-sans: var(--font-geist-sans, ui-sans-serif, system-ui, sans-serif);
  --font-mono: var(--font-geist-mono, ui-monospace, "SFMono-Regular", Menlo, monospace);

  /* Type scale */
  --text-xs: 0.75rem;
  --text-sm: 0.875rem;
  --text-base: 1rem;
  --text-lg: 1.125rem;
  --text-xl: 1.25rem;
  --text-2xl: 1.5rem;
  --text-3xl: 1.875rem;
  --text-4xl: 2.25rem;
  --text-5xl: 3rem;
  --text-6xl: 3.75rem;

  /* Radius */
  --radius-sm: 4px;
  --radius-md: 6px;
  --radius-lg: 8px;
  --radius-xl: 12px;
}

/* =====================================================================
   Global resets / page chrome
   ===================================================================== */

html {
  background-color: var(--color-background);
  color-scheme: dark;
}

body {
  min-height: 100vh;
  font-feature-settings: "ss01" on, "cv11" on; /* Geist's preferred openings */
}

/* Subtle background grain — applied to body for the locked aesthetic */
body::before {
  content: "";
  position: fixed;
  inset: 0;
  pointer-events: none;
  background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='200' height='200'><filter id='n'><feTurbulence baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%25' height='100%25' filter='url(%23n)' opacity='0.03'/></svg>");
  opacity: 1;
  z-index: 1000;
  mix-blend-mode: overlay;
}

/* Selection — terminal-green tint */
::selection {
  background-color: color-mix(in srgb, var(--color-accent) 35%, transparent);
  color: var(--color-foreground);
}

/* Cursor blink keyframe (used by the marketing hero and mono badges) */
@keyframes blink {
  0%, 49% { opacity: 1; }
  50%, 100% { opacity: 0; }
}

.cursor-blink::after {
  content: "▍";
  margin-left: 0.1em;
  animation: blink 1.05s steps(1, end) infinite;
  color: var(--color-accent);
}

/* Tailwind variant helper: dark is the default */
@variant dark (&:where(.light *));
```

> 💡 **Why CSS variables under `@theme`:** Tailwind v4 reads these and synthesizes the matching utilities (e.g., `bg-background`, `text-foreground`, `text-accent`) for free. Updating a value here cascades to every component instantly. No JS rebuild needed.

> 💡 **Why the SVG noise on `::before`:** procedural grain (~3% opacity) gives the dark surface depth without a heavy texture asset. The blend mode and z-index keep it above content but pointer-events-none so it never intercepts clicks.

> 💡 **Why `color-scheme: dark`:** native form controls and scrollbars pick up dark styling automatically. Saves us per-component theming.

- [x] **Step 5: Replace the default starter `page.tsx` with a minimal placeholder**

`create-next-app` ships a `page.tsx` whose root `<div>` and `<main>` paint `bg-zinc-50` and `bg-white` over the entire viewport (the included `dark:bg-black` variants don't fire — we never apply a `dark` class because the whole app *is* dark). That white container covers the deep near-black `body` background and almost the entire grain overlay, so the next step's visual check would fail even though Tailwind is compiling correctly.

Replace `apps/web/src/app/page.tsx` with a minimal placeholder that lets the tokens show through:

```tsx
export default function Home() {
  return (
    <main className="flex min-h-screen items-center justify-center p-8">
      <p className="font-mono text-sm text-foreground-muted">
        LowLvl — design tokens online.
      </p>
    </main>
  );
}
```

This page is throwaway — Task 6 Step 5 replaces it again for the Button smoke test, and Task 7 Step 1 deletes it in favor of the `(marketing)` route group. We only need it to *not* paint over the body background during this step's visual check.

> 💡 **Why no `bg-*` here:** `body` already has `bg-background text-foreground` from `layout.tsx`. Pages should layer content on top of that, not redefine the surface. This is the pattern every page in the app will follow.

- [x] **Step 6: Verify Tailwind compiles by running dev**

```bash
pnpm --filter @lowlvl/web dev
```

Open http://localhost:3000. The entire viewport should now render on the deep near-black background, with the centered mono placeholder text in a muted grey. The grain overlay should be perceptible but subtle across the full page. Stop the server.

- [x] **Test: design tokens render**

```bash
pnpm --filter @lowlvl/web dev
```

Open http://localhost:3000 → DevTools:
- **Elements → Computed → `<html>`**: `background-color: rgb(10, 10, 10)` (or close — comes from `--color-background`).
- **Elements → Computed → `<body>::before`**: the noise pseudo-element exists with the SVG `background-image`.
- **No Tailwind errors** in the console (`Cannot find class …`).
- Page background is visibly *deep near-black*, not pure black.

Stop the server.

- [x] **Step 7: Commit**

```bash
git add .
git commit -m "feat(web): Tailwind v4 + design tokens (terminal-green, deep near-black, Geist)"
```

---

### Task 6 — Install shadcn/ui foundations (Button + Card)

**Files:**
- Create: `apps/web/components.json`
- Create: `apps/web/components/ui/button.tsx`
- Create: `apps/web/components/ui/card.tsx`
- Create: `apps/web/lib/utils.ts`

- [x] **Step 1: Initialize shadcn**

```bash
cd /home/Valentin/Coding/LowLvl/apps/web
pnpm dlx shadcn@latest init
```

Answer prompts:
- **TypeScript:** yes
- **Style:** New York
- **Base color:** Neutral (we'll override via design tokens)
- **CSS variables:** yes
- **Tailwind config location:** none (we use CSS-first v4)
- **Components alias:** `@/components`
- **Utils alias:** `@/lib/utils`
- **RSC:** yes
- **Use Lucide for icons:** yes

> If the CLI complains about Tailwind v4 / config detection, accept its proposed mitigations. The end state we need: `components.json` exists with the aliases above; `lib/utils.ts` exists with a `cn()` helper.

- [x] **Step 2: Add Button and Card primitives**

```bash
pnpm dlx shadcn@latest add button card
```

This creates `components/ui/button.tsx` and `components/ui/card.tsx`.

- [x] **Step 3: Verify `lib/utils.ts` has `cn()`**

Open `apps/web/lib/utils.ts`. It should look like:

```ts
import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
```

> 💡 **Why `cn()`:** combines conditional class composition (`clsx`) with Tailwind class deduping (`twMerge`). Every shadcn component uses it. You'll write `cn("base-class", condition && "extra")` a thousand times.

- [x] **Step 4: Re-run Biome formatting**

shadcn-generated files don't follow our style. Fix:

```bash
cd /home/Valentin/Coding/LowLvl
pnpm biome check --write apps/web
```

- [x] **Step 5: Smoke-test Button by replacing the home page temporarily**

Open `apps/web/src/app/page.tsx` (the default starter). Replace its contents with:

```tsx
import { Button } from "@/components/ui/button";

export default function Page() {
  return (
    <main className="min-h-screen flex items-center justify-center">
      <Button variant="default">click me</Button>
    </main>
  );
}
```

Run dev:

```bash
pnpm --filter @lowlvl/web dev
```

Expected: a single styled button on a dark page. Stop the server.

- [x] **Test: shadcn primitives compile and render**

```bash
ls apps/web/components/ui/button.tsx apps/web/components/ui/card.tsx apps/web/lib/utils.ts
pnpm --filter @lowlvl/web typecheck      # exit 0
pnpm check                                # exit 0
```

Then:

```bash
pnpm --filter @lowlvl/web dev
```

Open http://localhost:3000 — the styled `click me` button is centered on the dark page, hovers correctly. Stop the server.

- [x] **Step 6: Commit**

```bash
git add .
git commit -m "feat(web): install shadcn/ui (button + card primitives)"
```

---

### Task 7 — Build the marketing landing page

**Files:**
- Create: `apps/web/src/app/(marketing)/layout.tsx`
- Create: `apps/web/src/app/(marketing)/page.tsx`
- Delete: `apps/web/src/app/page.tsx` (the default starter — we replaced its content in Task 6; now we move to route groups)
- Create: `apps/web/components/marketing/hero.tsx`

- [x] **Step 1: Delete the default top-level page**

Route group `(marketing)` will own the landing page. Remove the root `app/page.tsx`:

```bash
rm apps/web/src/app/page.tsx
```

- [x] **Step 2: Create the marketing route group layout**

Create `apps/web/src/app/(marketing)/layout.tsx`:

```tsx
export default function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
```

> 💡 **Why a near-empty layout:** route groups need a layout file to define them. Even though we don't add chrome yet, having the layout file in place means we can add a marketing-only navbar in a later sprint without restructuring.

- [x] **Step 3: Create the hero component**

Create `apps/web/components/marketing/hero.tsx`:

```tsx
import Link from "next/link";

import { Button } from "@/components/ui/button";

export function Hero() {
  return (
    <section className="relative isolate flex min-h-screen flex-col items-center justify-center px-6 text-center">
      {/* Faint blueprint grid — locked aesthetic signature on the hero only */}
      <div
        aria-hidden
        className="absolute inset-0 -z-10 opacity-[0.06]"
        style={{
          backgroundImage:
            "linear-gradient(to right, currentColor 1px, transparent 1px), linear-gradient(to bottom, currentColor 1px, transparent 1px)",
          backgroundSize: "64px 64px",
        }}
      />

      <p className="mb-8 font-mono text-xs uppercase tracking-[0.2em] text-foreground-muted">
        <span className="text-accent">{">"} </span>
        LowLvl // build 0.1
      </p>

      <h1 className="text-balance font-sans text-5xl font-medium tracking-tight md:text-7xl">
        From code{" "}
        <span className="text-foreground-muted">to</span>{" "}
        <span className="text-accent cursor-blink">CPU.</span>
      </h1>

      <p className="mt-6 max-w-xl text-balance text-base text-foreground-muted md:text-lg">
        Interactive systems-engineering education. Real{" "}
        <code className="font-mono text-foreground">gcc</code>. Real{" "}
        <code className="font-mono text-foreground">gdb</code>. Real memory. No shortcuts.
      </p>

      <div className="mt-10 flex gap-3">
        <Button asChild size="lg">
          <Link href="/auth/signin">Start the path</Link>
        </Button>
        <Button asChild size="lg" variant="ghost">
          <Link href="/dashboard">Open dashboard</Link>
        </Button>
      </div>

      <p className="mt-16 font-mono text-xs text-foreground-subtle">
        §1 // hello, c &nbsp;·&nbsp; §7 // strings &nbsp;·&nbsp; §9 // memory &nbsp;·&nbsp; §15 // allocator
      </p>
    </section>
  );
}
```

> 💡 **Why a `cursor-blink` on "CPU.":** the locked aesthetic specifies a recurring terminal-cursor motif. This is its most prominent instance — directly on the brand line. It costs almost nothing visually but anchors the identity.

> 💡 **Why monospace section labels at the bottom:** the locked "monospace-as-signature" rule says system labels live in mono. The teaser of upcoming sections (§7, §9, §15) hints at the full path without committing to specifics.

- [x] **Step 4: Create the landing page**

Create `apps/web/src/app/(marketing)/page.tsx`:

```tsx
import { Hero } from "@/components/marketing/hero";

export default function LandingPage() {
  return <Hero />;
}
```

- [ ] **Step 5: Verify**

```bash
pnpm --filter @lowlvl/web dev
```

Open http://localhost:3000. You should see:
- Deep near-black background with very subtle grain
- A faint grid in the hero area
- Monospace tag at the top (`> LowLvl // build 0.1`)
- Large headline `From code to CPU.` with the green cursor blink on "CPU."
- Sub-headline with inline monospace `gcc` / `gdb`
- Two buttons (green primary "Start the path", ghost "Open dashboard")
- Monospace section preview at the bottom

Stop the server.

- [x] **Test: landing page renders the locked aesthetic**

```bash
pnpm --filter @lowlvl/web dev
```

Open http://localhost:3000. Visual checklist:
- [x] Tagline `From code to CPU.` is the dominant headline; `CPU.` is terminal-green.
- [x] Cursor blink animates on `CPU.` (~1s cadence, not faster).
- [x] Monospace `> LowLvl // build 0.1` tag visible above the headline.
- [x] Sub-headline with inline `gcc` / `gdb` in mono.
- [x] Two CTAs: green-tinted `Start the path` (links to `/auth/signin`), ghost `Open dashboard` (links to `/dashboard`).
- [x] Faint blueprint grid behind the hero (very low opacity).
- [x] Monospace section preview `§1 // hello, c · §7 // strings · §9 // memory · §15 // allocator` below the CTAs.
- [x] Console: no hydration warnings, no class-not-found Tailwind errors.

Stop the server.

- [x] **Step 6: Commit**

```bash
git add .
git commit -m "feat(web): marketing landing page with locked aesthetic"
```

---

### Task 8 — Local Postgres via docker-compose

**Files:**
- Create: `docker/docker-compose.yml`
- Create: `scripts/db-up.sh`
- Create: `scripts/db-down.sh`
- Create: `scripts/db-reset.sh`

- [x] **Step 1: Create the compose file**

Create `docker/docker-compose.yml`:

```yaml
services:
  postgres:
    image: postgres:16-alpine
    container_name: lowlvl-postgres
    restart: unless-stopped
    environment:
      POSTGRES_USER: lowlvl
      POSTGRES_PASSWORD: lowlvl
      POSTGRES_DB: lowlvl
    ports:
      # Host 5433 → container 5432. Host port shifted off the canonical 5432
      # so this stack can coexist with other local Postgres instances (host
      # installs, other Docker projects). Internal port stays 5432.
      - "5433:5432"
    volumes:
      - ./postgres-data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U lowlvl"]
      interval: 5s
      timeout: 5s
      retries: 5
```

> 💡 **Why a named container:** `lowlvl-postgres` makes `docker logs lowlvl-postgres` and `docker exec -it lowlvl-postgres psql` painless.

> 💡 **Why the volume is local (`./postgres-data`):** keeps the data inside the repo's `docker/` folder (gitignored). When you want a true clean slate, just `rm -rf docker/postgres-data` after stopping. Beats hunting down Docker named volumes.

- [x] **Step 2: Create the up script**

Create `scripts/db-up.sh`:

```bash
#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."
docker compose -f docker/docker-compose.yml up -d
echo "Waiting for postgres to be ready..."
until docker exec lowlvl-postgres pg_isready -U lowlvl >/dev/null 2>&1; do
  sleep 1
done
echo "Postgres ready on localhost:5433 (user=lowlvl db=lowlvl)"
```

Make it executable:

```bash
chmod +x scripts/db-up.sh
```

- [x] **Step 3: Create the down script**

Create `scripts/db-down.sh`:

```bash
#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."
docker compose -f docker/docker-compose.yml down
echo "Postgres stopped."
```

```bash
chmod +x scripts/db-down.sh
```

- [x] **Step 4: Create the reset script**

Create `scripts/db-reset.sh`:

```bash
#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."
docker compose -f docker/docker-compose.yml down -v
rm -rf docker/postgres-data
docker compose -f docker/docker-compose.yml up -d
echo "Waiting for postgres to be ready..."
until docker exec lowlvl-postgres pg_isready -U lowlvl >/dev/null 2>&1; do
  sleep 1
done
echo "Postgres reset and ready."
```

```bash
chmod +x scripts/db-reset.sh
```

> ⚠️ **Read once:** `db-reset.sh` deletes the local volume. Never run this against a non-local DB. There is no warning prompt because local-only.

- [x] **Step 5: Run `db-up` and verify**

```bash
pnpm db:up
```

Expected: container starts, "Postgres ready on localhost:5433" printed. Verify via:

```bash
docker exec -it lowlvl-postgres psql -U lowlvl -d lowlvl -c "SELECT version();"
```

Expected: a Postgres version string.

> 💡 **Why host port 5433 (not 5432):** the canonical Postgres port is 5432, but it's commonly already bound by a host Postgres install, a stopped-but-leftover container from another project, or another Docker compose stack. Mapping host `5433` → container `5432` lets LowLvl coexist with any of those without conflict. Inside the container Postgres still listens on 5432, so the postgres image's defaults and any future container-to-container reference (e.g., a sibling service in the same compose network) keep working unchanged. The `DATABASE_URL` in `.env.example` is set to `localhost:5433` to match.

> ⚠️ **If `pnpm db:up` exits with "Bind for 0.0.0.0:5433 failed: port is already allocated":** something else now owns 5433 too. Check `docker ps --format "table {{.Names}}\t{{.Ports}}"` and `ss -tlnp | grep 5433`. Either stop the offender, or bump LowLvl one more port (e.g., `5434:5432` in compose + `.env`). If `pnpm db:up` fails partway, a stale container in `Created` state will block retries — clean it with `docker rm lowlvl-postgres` before re-running.

- [x] **Step 6: Copy `.env.example` → `.env`**

```bash
cp .env.example .env
```

Edit `.env` and set `AUTH_SECRET`:

```bash
echo "AUTH_SECRET=\"$(openssl rand -base64 32)\"" >> .env
```

> ⚠️ Make sure `.env` is in `.gitignore` (it is — Task 1).

- [x] **Test: Postgres is up and reachable**

```bash
docker ps | grep lowlvl-postgres                                         # one row, status "Up", healthy
docker exec lowlvl-postgres pg_isready -U lowlvl                         # "accepting connections"
docker exec -it lowlvl-postgres psql -U lowlvl -d lowlvl -c "SELECT 1;"  # returns 1
grep DATABASE_URL .env                                                   # exists, points to localhost:5433
grep -E "^AUTH_SECRET=\".{40,}\"$" .env                                  # non-empty (base64 of 32 bytes ≈ 44 chars)
test -x scripts/db-up.sh && test -x scripts/db-down.sh && test -x scripts/db-reset.sh && echo "scripts executable"
```

Expected: every check passes; `scripts executable` printed.

- [x] **Step 7: Commit**

```bash
git add .
git commit -m "feat(infra): local Postgres via docker-compose with db scripts"
```

---

### Task 9 — Install Drizzle + define initial schema

**Files:**
- Modify: `apps/web/package.json` (add Drizzle deps)
- Create: `apps/web/drizzle.config.ts`
- Create: `apps/web/lib/db/client.ts`
- Create: `apps/web/lib/db/schema.ts`

- [ ] **Step 1: Install Drizzle and the Postgres driver**

```bash
cd /home/Valentin/Coding/LowLvl
pnpm --filter @lowlvl/web add drizzle-orm postgres
pnpm --filter @lowlvl/web add -D drizzle-kit tsx
```

> 💡 **Why `postgres` (postgres.js) over `pg`:** smaller, faster, has built-in connection pooling and prepared-statement caching, and Drizzle's TS types are tighter against it. `pg` is fine too but `postgres` is a cleaner default.

> 💡 **Why `tsx`:** runs TypeScript directly without a build step. We need it to execute the seed script and (eventually) any operational scripts.

- [ ] **Step 2: Create the Drizzle config**

Create `apps/web/drizzle.config.ts`:

```ts
import { config } from "dotenv";
import { defineConfig } from "drizzle-kit";

config({ path: "../../.env" });

export default defineConfig({
  schema: "./lib/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL ?? (() => { throw new Error("DATABASE_URL is required"); })(),
  },
  strict: true,
  verbose: true,
});
```

You'll also need `dotenv`:

```bash
pnpm --filter @lowlvl/web add -D dotenv
```

- [ ] **Step 3: Create the Drizzle client**

Create `apps/web/lib/db/client.ts`:

```ts
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import * as schema from "./schema";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL is required");
}

// `postgres()` connection — in Next.js dev, the module is re-imported on HMR,
// so we cache the connection on globalThis to avoid leaking sockets.
declare global {
  // eslint-disable-next-line no-var
  var __lowlvlPgClient: ReturnType<typeof postgres> | undefined;
}

const client =
  globalThis.__lowlvlPgClient ??
  postgres(connectionString, {
    max: 10,
    idle_timeout: 20,
  });

if (process.env.NODE_ENV !== "production") {
  globalThis.__lowlvlPgClient = client;
}

export const db = drizzle(client, { schema });
export type Database = typeof db;
```

> 💡 **Why cache on globalThis:** Next.js dev HMR re-evaluates modules. Without caching, you accumulate Postgres connections every hot reload until you exhaust the pool. This is the same pattern Prisma docs use; it's not a hack, it's standard.

- [ ] **Step 4: Define the initial schema**

Create `apps/web/lib/db/schema.ts`:

```ts
import { relations, sql } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

// =====================================================================
// Users (Auth.js bridges to this table)
// =====================================================================

export const users = pgTable("users", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name"),
  image: text("image"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

// =====================================================================
// Tracks → Sections → Lessons (the locked content data model)
// =====================================================================

export const tracks = pgTable(
  "tracks",
  {
    id: text("id").primaryKey(),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    subtitle: text("subtitle"),
    summary: text("summary"),
    status: text("status").notNull().default("coming_soon"), // "available" | "coming_soon"
    orderIndex: integer("order_index").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => ({
    slugIdx: uniqueIndex("tracks_slug_idx").on(table.slug),
  }),
);

export const sections = pgTable(
  "sections",
  {
    id: text("id").primaryKey(),
    trackId: text("track_id")
      .notNull()
      .references(() => tracks.id, { onDelete: "cascade" }),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    summary: text("summary"),
    orderIndex: integer("order_index").notNull(),
    isFree: boolean("is_free").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => ({
    trackSlugIdx: uniqueIndex("sections_track_slug_idx").on(table.trackId, table.slug),
    trackOrderIdx: index("sections_track_order_idx").on(table.trackId, table.orderIndex),
  }),
);

export const lessons = pgTable(
  "lessons",
  {
    id: text("id").primaryKey(),
    sectionId: text("section_id")
      .notNull()
      .references(() => sections.id, { onDelete: "cascade" }),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    kind: text("kind").notNull(), // "mini_workshop" | "project_workshop" | "reading"
    orderIndex: integer("order_index").notNull(),
    // Concept-tagged tracks with language facets (locked decision #4)
    conceptTags: jsonb("concept_tags").$type<string[]>().notNull().default(sql`'[]'::jsonb`),
    prereqs: jsonb("prereqs").$type<string[]>().notNull().default(sql`'[]'::jsonb`),
    languageFacets: jsonb("language_facets").$type<Record<string, string>>().notNull().default(sql`'{}'::jsonb`),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => ({
    sectionSlugIdx: uniqueIndex("lessons_section_slug_idx").on(table.sectionId, table.slug),
    sectionOrderIdx: index("lessons_section_order_idx").on(table.sectionId, table.orderIndex),
  }),
);

// =====================================================================
// Progress (one row per (user, lesson) pair)
// =====================================================================

export const progress = pgTable(
  "progress",
  {
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    lessonId: text("lesson_id")
      .notNull()
      .references(() => lessons.id, { onDelete: "cascade" }),
    status: text("status").notNull().default("not_started"), // "not_started" | "in_progress" | "complete"
    completedAt: timestamp("completed_at", { withTimezone: true }),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => ({
    pk: primaryKey({ columns: [table.userId, table.lessonId] }),
    userStatusIdx: index("progress_user_status_idx").on(table.userId, table.status),
  }),
);

// =====================================================================
// Relations (for typed nested queries)
// =====================================================================

export const tracksRelations = relations(tracks, ({ many }) => ({
  sections: many(sections),
}));

export const sectionsRelations = relations(sections, ({ one, many }) => ({
  track: one(tracks, { fields: [sections.trackId], references: [tracks.id] }),
  lessons: many(lessons),
}));

export const lessonsRelations = relations(lessons, ({ one, many }) => ({
  section: one(sections, { fields: [lessons.sectionId], references: [sections.id] }),
  progress: many(progress),
}));

export const progressRelations = relations(progress, ({ one }) => ({
  user: one(users, { fields: [progress.userId], references: [users.id] }),
  lesson: one(lessons, { fields: [progress.lessonId], references: [lessons.id] }),
}));

// Convenience types
export type User = typeof users.$inferSelect;
export type Track = typeof tracks.$inferSelect;
export type Section = typeof sections.$inferSelect;
export type Lesson = typeof lessons.$inferSelect;
export type Progress = typeof progress.$inferSelect;
```

> 💡 **Why text IDs (not serial integers):** allows nanoid/uuid-style stable IDs that work across local/cloud, are not guessable, and never collide if we ever import seed data from another env. `cuid2` or `nanoid` are both fine; the seed script will use `nanoid`.

> 💡 **Why `jsonb` for `conceptTags`/`prereqs`/`languageFacets`:** these are unbounded-cardinality lists/maps that we'll query rarely as filters and mostly as bulk reads alongside the lesson. Splitting them into separate tables would explode joins; jsonb gives us flexible storage and Postgres has good indexing on it if needed later.

> 💡 **Why `kind` is a string, not a Postgres enum:** enums in Postgres are annoying to alter. A string column with an app-layer Zod check gives us 95% of the safety with 5% of the migration pain.

- [ ] **Step 5: Generate and apply the initial migration**

```bash
cd /home/Valentin/Coding/LowLvl/apps/web
pnpm db:generate
```

Expected: `drizzle/0000_<random_name>.sql` and a `meta/` directory created.

```bash
pnpm db:push
```

> Use `db:push` for the local dev workflow (skips creating SQL migration files in a generation step you have to commit; just pushes the schema). When we get closer to production we'll switch to migration files via `db:generate` + a `db:migrate` script. For Sprint 1 keep both available — `db:push` for speed, `db:generate` for the artifact.

Expected: "Changes applied". Verify in psql:

```bash
docker exec -it lowlvl-postgres psql -U lowlvl -d lowlvl -c "\dt"
```

Expected: tables `users`, `tracks`, `sections`, `lessons`, `progress` visible.

- [ ] **Test: schema is live in Postgres**

```bash
docker exec -it lowlvl-postgres psql -U lowlvl -d lowlvl -c "\dt"
docker exec -it lowlvl-postgres psql -U lowlvl -d lowlvl -c "\d tracks"
docker exec -it lowlvl-postgres psql -U lowlvl -d lowlvl -c "\d progress"
```

Expected:
- `\dt` lists `users`, `tracks`, `sections`, `lessons`, `progress`.
- `\d tracks` shows columns `id, slug, title, subtitle, summary, status, order_index, created_at` with a unique index on `slug`.
- `\d progress` shows a composite primary key `(user_id, lesson_id)`.

Then:

```bash
cd /home/Valentin/Coding/LowLvl
pnpm --filter @lowlvl/web typecheck   # schema.ts compiles, types infer correctly
```

- [ ] **Step 6: Commit**

```bash
cd /home/Valentin/Coding/LowLvl
git add .
git commit -m "feat(db): Drizzle schema for users + tracks/sections/lessons + progress"
```

---

### Task 10 — Auth.js v5 dev-mode setup

**Files:**
- Modify: `apps/web/package.json` (add `next-auth@beta`, `bcrypt-ts`)
- Create: `apps/web/lib/auth/config.ts`
- Create: `apps/web/src/app/api/auth/[...nextauth]/route.ts`
- Create: `apps/web/src/app/auth/signin/page.tsx`
- Create: `apps/web/src/middleware.ts`

- [ ] **Step 1: Install Auth.js v5**

```bash
cd /home/Valentin/Coding/LowLvl
pnpm --filter @lowlvl/web add next-auth@beta
```

> 💡 **Why not `@auth/drizzle-adapter`:** the adapter expects Auth.js' canonical tables (`accounts`, `sessions`, `verificationTokens`) which we don't need for dev-mode Credentials + JWT sessions. We'll add the adapter in a future sprint when we wire OAuth/email providers. For now, we manage the `users` table manually inside the `authorize` callback.

- [ ] **Step 2: Create the Auth.js config**

Create `apps/web/lib/auth/config.ts`:

```ts
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";

import { db } from "@/lib/db/client";
import { users } from "@/lib/db/schema";

// In Sprint 1 we ship dev-mode credentials only. A single hardcoded user is
// auto-created on first sign in. Future sprints will swap this provider for
// real email magic links / OAuth without touching the rest of the app.
//
// We deliberately do NOT pass an `adapter` here because Credentials + JWT
// doesn't need one. When we add OAuth in a later sprint, we'll add the
// Auth.js canonical tables (accounts/sessions/verificationTokens) and wire
// the DrizzleAdapter then.

const DEV_USER = {
  id: "dev-user",
  email: "dev@lowlvl.local",
  name: "Dev User",
} as const;

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  session: { strategy: "jwt" },
  pages: {
    signIn: "/auth/signin",
  },
  providers: [
    Credentials({
      name: "Dev login",
      credentials: {},
      async authorize() {
        // Ensure the dev user exists in our `users` table.
        const existing = await db.query.users.findFirst({
          where: (u, { eq }) => eq(u.id, DEV_USER.id),
        });
        if (!existing) {
          await db.insert(users).values(DEV_USER);
        }
        return {
          id: DEV_USER.id,
          email: DEV_USER.email,
          name: DEV_USER.name,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
      }
      return token;
    },
    async session({ session, token }) {
      if (token.id && session.user) {
        session.user.id = token.id as string;
      }
      return session;
    },
  },
});
```

> 💡 **Why JWT sessions and not DB sessions in dev:** simpler — no session row in Postgres, no extra round-trip per request. When we add multi-device behavior later we can switch to DB sessions.

> 💡 **Why a Credentials provider with no actual credentials:** we want a real Auth.js session cookie (so server components can read the session shape) but no friction (no passwords). The "Sign in" button literally just creates the session.

- [ ] **Step 3: Wire the API route**

Create `apps/web/src/app/api/auth/[...nextauth]/route.ts`:

```ts
import { handlers } from "@/lib/auth/config";

export const { GET, POST } = handlers;
```

- [ ] **Step 4: Add the `Session` type augmentation**

Create `apps/web/types/next-auth.d.ts`:

```ts
import type { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
    } & DefaultSession["user"];
  }
}
```

> 💡 **Why this file exists:** Auth.js' default `Session.user` lacks `id`. We add it so `session.user.id` is typed everywhere.

- [ ] **Step 5: Create the sign-in page**

Create `apps/web/src/app/auth/signin/page.tsx`:

```tsx
import { redirect } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { auth, signIn } from "@/lib/auth/config";

export default async function SignInPage() {
  const session = await auth();
  if (session) redirect("/dashboard");

  return (
    <main className="flex min-h-screen items-center justify-center px-6">
      <Card className="w-full max-w-sm border-border bg-surface">
        <CardHeader>
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-foreground-muted">
            <span className="text-accent">{">"} </span>
            auth // dev
          </p>
          <CardTitle className="mt-2 text-2xl">Sign in</CardTitle>
          <CardDescription>
            Local dev build. One button signs you in as the dev user. Real auth ships with the
            Go-Public sprint.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            action={async () => {
              "use server";
              await signIn("credentials", { redirectTo: "/dashboard" });
            }}
          >
            <Button type="submit" className="w-full" size="lg">
              Continue as Dev User
            </Button>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
```

> 💡 **Why a Server Action for sign-in:** Auth.js v5's `signIn()` runs server-side. Server Actions let us call it from a `<form action={...}>` with zero client JS.

- [ ] **Step 6: Add route-protecting middleware**

Create `apps/web/src/middleware.ts`:

```ts
import { auth } from "@/lib/auth/config";

export default auth((req) => {
  const isProtected = req.nextUrl.pathname.startsWith("/dashboard");
  const isLoggedIn = !!req.auth;

  if (isProtected && !isLoggedIn) {
    const signInUrl = new URL("/auth/signin", req.url);
    return Response.redirect(signInUrl);
  }
});

export const config = {
  matcher: ["/dashboard/:path*"],
};
```

> 💡 **Why a matcher:** restricts middleware execution to the protected routes only. Without it, middleware runs on every request (including `_next/*` static assets) — wasted compute and a footgun for performance.

- [ ] **Step 7: Smoke-test sign-in**

```bash
pnpm --filter @lowlvl/web dev
```

Open http://localhost:3000 → click "Open dashboard" — you should be redirected to `/auth/signin`. Click "Continue as Dev User" — you should be redirected to `/dashboard` (which 404s because we haven't built it yet; that's fine).

Verify in psql:

```bash
docker exec -it lowlvl-postgres psql -U lowlvl -d lowlvl -c "SELECT id, email FROM users;"
```

Expected: one row, `id=dev-user`, `email=dev@lowlvl.local`.

Stop the server.

- [ ] **Test: end-to-end sign-in works**

```bash
pnpm --filter @lowlvl/web dev
```

Walkthrough:
- [ ] Open http://localhost:3000.
- [ ] Click "Open dashboard" — you are redirected to `/auth/signin` (middleware doing its job).
- [ ] On `/auth/signin`, the sign-in card renders with `> auth // dev` monospace tag and "Continue as Dev User" button.
- [ ] Click the button — you are redirected to `/dashboard` (the page returns 404 because we haven't built it yet; that is expected).
- [ ] Verify the dev user landed in Postgres:

```bash
docker exec -it lowlvl-postgres psql -U lowlvl -d lowlvl -c "SELECT id, email, name FROM users;"
```

Expected: one row, `dev-user | dev@lowlvl.local | Dev User`.

Stop the dev server.

- [ ] **Step 8: Commit**

```bash
git add .
git commit -m "feat(auth): Auth.js v5 dev-mode with single-user credentials provider"
```

---

### Task 11 — Adapter pattern scaffolding (DbAdapter, AuthAdapter)

**Files:**
- Create: `apps/web/lib/adapters/index.ts`
- Create: `apps/web/lib/adapters/db.local.ts`
- Create: `apps/web/lib/adapters/auth.local.ts`

> **Heads-up:** in Sprint 1 these adapters are very thin — they wrap functions we already have. The point is the interface contract, not the implementation today. The Go-Public sprint adds `CloudDb`, `CloudAuth`, etc.

- [ ] **Step 1: Define the adapter interfaces**

Create `apps/web/lib/adapters/index.ts`:

```ts
import type { Session } from "next-auth";

import type { Database } from "@/lib/db/client";
import type { Track } from "@/lib/db/schema";

// =====================================================================
// Adapter interfaces — same shape, multiple implementations.
// MVP: only Local* implementations exist. Go-Public sprint adds Cloud*.
// =====================================================================

export interface DbAdapter {
  /** Raw Drizzle handle for queries that don't yet have a typed accessor. */
  readonly raw: Database;

  /** Read all tracks visible on the dashboard, ordered. */
  listTracks(): Promise<Track[]>;
}

export interface AuthAdapter {
  /** Resolve the current session (server context only). */
  currentSession(): Promise<Session | null>;

  /** Resolve the current user's ID, or null if unauthenticated. */
  currentUserId(): Promise<string | null>;
}

// =====================================================================
// Registry — single source of truth used by app code.
// Selecting an implementation goes here, not at call sites.
// =====================================================================

import { localDb } from "./db.local";
import { localAuth } from "./auth.local";

export const adapters = {
  db: localDb satisfies DbAdapter,
  auth: localAuth satisfies AuthAdapter,
};
```

- [ ] **Step 2: Implement the local DB adapter**

Create `apps/web/lib/adapters/db.local.ts`:

```ts
import { asc } from "drizzle-orm";

import { db } from "@/lib/db/client";
import { tracks } from "@/lib/db/schema";

import type { DbAdapter } from "./index";

export const localDb: DbAdapter = {
  raw: db,

  async listTracks() {
    return db.query.tracks.findMany({
      orderBy: [asc(tracks.orderIndex)],
    });
  },
};
```

- [ ] **Step 3: Implement the local Auth adapter**

Create `apps/web/lib/adapters/auth.local.ts`:

```ts
import { auth } from "@/lib/auth/config";

import type { AuthAdapter } from "./index";

export const localAuth: AuthAdapter = {
  async currentSession() {
    return auth();
  },

  async currentUserId() {
    const session = await auth();
    return session?.user?.id ?? null;
  },
};
```

- [ ] **Step 4: Confirm types resolve**

```bash
pnpm --filter @lowlvl/web typecheck
```

Expected: no errors.

- [ ] **Test: adapters satisfy their interfaces**

```bash
pnpm --filter @lowlvl/web typecheck     # exit 0
```

Then a quick runtime sanity check via tsx:

```bash
cd apps/web
pnpm exec tsx -e "import('./lib/adapters/index.ts').then(m => { console.log('db.listTracks:', typeof m.adapters.db.listTracks); console.log('auth.currentUserId:', typeof m.adapters.auth.currentUserId); })"
cd ../..
```

Expected: `db.listTracks: function` and `auth.currentUserId: function`.

- [ ] **Step 5: Commit**

```bash
git add .
git commit -m "feat: adapter pattern scaffolding (DbAdapter + AuthAdapter)"
```

---

### Task 12 — Seed the database with the locked content shape

**Files:**
- Modify: `apps/web/package.json` (already has `db:seed` script from Task 2)
- Create: `apps/web/lib/db/seed.ts`

- [ ] **Step 1: Install nanoid**

```bash
cd /home/Valentin/Coding/LowLvl
pnpm --filter @lowlvl/web add nanoid
```

- [ ] **Step 2: Create the seed script**

Create `apps/web/lib/db/seed.ts`:

```ts
import { config as loadEnv } from "dotenv";
import { nanoid } from "nanoid";

loadEnv({ path: "../../.env" });

import { db } from "./client";
import { tracks, sections } from "./schema";

const LEARN_C_SECTIONS = [
  { slug: "hello-c", title: "Hello, C", summary: "gcc, source → binary, your first program.", isFree: true },
  { slug: "variables-and-types", title: "Variables & types", summary: "int, char, sizeof, ranges, signed vs unsigned.", isFree: true },
  { slug: "operators-and-expressions", title: "Operators & expressions", summary: "Arithmetic, bitwise, comparison, ternary.", isFree: true },
  { slug: "control-flow", title: "Control flow", summary: "if/else, while, for, switch.", isFree: false },
  { slug: "functions", title: "Functions", summary: "Declaration, definition, scope, recursion.", isFree: false },
  { slug: "arrays", title: "Arrays", summary: "Fixed-size, indexing, multi-dimensional, bounds.", isFree: false },
  { slug: "strings", title: "Strings", summary: "Null-terminated, library functions, common bugs.", isFree: false },
  { slug: "pointers", title: "Pointers", summary: "Addresses, dereferencing, pointer arithmetic, NULL, segfaults.", isFree: false },
  { slug: "memory-management", title: "Memory management", summary: "Stack vs heap, malloc/free/realloc, leaks, sanitizers.", isFree: false },
  { slug: "structs-and-unions", title: "Structs & unions", summary: "Composition, padding, alignment, bit-fields.", isFree: false },
  { slug: "files", title: "Files", summary: "fopen/fread/fwrite, stdin/stdout/stderr, error handling.", isFree: false },
  { slug: "processes-and-syscalls", title: "Processes & syscalls", summary: "fork/exec/wait, signals, exit codes.", isFree: false },
  { slug: "concurrency-light", title: "Concurrency (light)", summary: "pthreads intro, mutex, condition variables, races.", isFree: false },
  { slug: "tooling", title: "Tooling", summary: "Makefiles, gdb, valgrind, sanitizers, perf basics.", isFree: false },
  { slug: "capstone", title: "Capstone", summary: "Build a custom allocator end to end.", isFree: false },
];

async function main() {
  console.log("Seeding...");

  // 1. Tracks. The first track ("Learn C") is "available". Everything else
  //    is "coming_soon" so the landing/dashboard can preview the roadmap.
  const trackRows = [
    {
      id: nanoid(),
      slug: "c",
      title: "Learn C",
      subtitle: "The gateway language to systems engineering.",
      summary: "Master memory, pointers, and the model that every other systems language descends from.",
      status: "available",
      orderIndex: 1,
    },
    {
      id: nanoid(),
      slug: "cpp",
      title: "Learn Modern C++",
      subtitle: "Coming soon.",
      summary: "RAII, templates, zero-cost abstractions.",
      status: "coming_soon",
      orderIndex: 2,
    },
    {
      id: nanoid(),
      slug: "rust",
      title: "Learn Rust",
      subtitle: "Coming soon.",
      summary: "Ownership, borrowing, fearless concurrency.",
      status: "coming_soon",
      orderIndex: 3,
    },
    {
      id: nanoid(),
      slug: "x86",
      title: "Learn x86-64 Assembly",
      subtitle: "Coming soon.",
      summary: "Registers, instructions, calling conventions.",
      status: "coming_soon",
      orderIndex: 4,
    },
    {
      id: nanoid(),
      slug: "os",
      title: "Learn OS Internals",
      subtitle: "Coming soon.",
      summary: "Processes, scheduling, virtual memory, syscalls.",
      status: "coming_soon",
      orderIndex: 5,
    },
  ];

  await db.insert(tracks).values(trackRows).onConflictDoNothing();
  console.log(`  tracks: ${trackRows.length} inserted (or skipped if existing)`);

  // 2. Sections — only for "Learn C" in Sprint 1.
  const learnC = trackRows.find((t) => t.slug === "c");
  if (!learnC) throw new Error("Learn C track missing from seed input — bug.");

  const sectionRows = LEARN_C_SECTIONS.map((s, i) => ({
    id: nanoid(),
    trackId: learnC.id,
    slug: s.slug,
    title: s.title,
    summary: s.summary,
    orderIndex: i + 1,
    isFree: s.isFree,
  }));

  await db.insert(sections).values(sectionRows).onConflictDoNothing();
  console.log(`  sections (Learn C): ${sectionRows.length} inserted`);

  console.log("Done.");
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
```

> 💡 **Why `.onConflictDoNothing()`:** running the seed twice should be a no-op, not a crash. We seed by `id` which is unique, so the conflict is on the primary key.

> 💡 **Why we seed all 5 tracks but only Learn C's sections:** the dashboard can show the roadmap (other tracks as "Coming soon") even though only Learn C will have content in MVP. This is a marketing-led storage choice — it's worth 5 extra DB rows.

- [ ] **Step 3: Run the seed**

```bash
cd /home/Valentin/Coding/LowLvl/apps/web
pnpm db:seed
```

Expected: `tracks: 5 inserted` and `sections (Learn C): 15 inserted`.

- [ ] **Step 4: Verify in psql**

```bash
docker exec -it lowlvl-postgres psql -U lowlvl -d lowlvl -c "SELECT slug, title, status FROM tracks ORDER BY order_index;"
docker exec -it lowlvl-postgres psql -U lowlvl -d lowlvl -c "SELECT count(*) FROM sections;"
```

Expected: 5 tracks (`c=available`, rest `coming_soon`), 15 sections.

- [ ] **Test: seed produced the locked content shape**

```bash
docker exec -it lowlvl-postgres psql -U lowlvl -d lowlvl \
  -c "SELECT slug, status, order_index FROM tracks ORDER BY order_index;"
docker exec -it lowlvl-postgres psql -U lowlvl -d lowlvl \
  -c "SELECT count(*) FROM sections;"
docker exec -it lowlvl-postgres psql -U lowlvl -d lowlvl \
  -c "SELECT slug FROM sections WHERE is_free = true ORDER BY order_index;"
```

Expected:
- 5 rows from `tracks`: `c=available`, `cpp / rust / x86 / os = coming_soon`, order 1-5.
- `count(*)` from `sections` = `15`.
- 3 free sections: `hello-c`, `variables-and-types`, `operators-and-expressions` (matches Locked Decision #14's "first 3 sections free" rule).

Idempotency check — running seed a second time must be a no-op:

```bash
cd apps/web && pnpm db:seed && cd ../..
```

Expected: same script output; row counts unchanged.

- [ ] **Step 5: Commit**

```bash
cd /home/Valentin/Coding/LowLvl
git add .
git commit -m "feat(db): seed tracks + Learn C sections"
```

---

### Task 13 — App shell layout (auth-gated)

**Files:**
- Create: `apps/web/components/layout/navbar.tsx`
- Create: `apps/web/components/layout/footer.tsx`
- Create: `apps/web/src/app/(app)/layout.tsx`

- [ ] **Step 1: Build the navbar**

Create `apps/web/components/layout/navbar.tsx`:

```tsx
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { signOut } from "@/lib/auth/config";

export function Navbar() {
  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-6">
        <Link href="/dashboard" className="font-mono text-sm tracking-tight">
          <span className="text-accent">{">"} </span>
          LowLvl
        </Link>

        <nav className="flex items-center gap-1 font-mono text-xs uppercase tracking-[0.18em] text-foreground-muted">
          <Link href="/dashboard" className="px-3 py-1.5 hover:text-foreground">
            §dashboard
          </Link>
          <span className="text-foreground-subtle">·</span>
          <span className="px-3 py-1.5 text-foreground-subtle">§lessons</span>
          <span className="text-foreground-subtle">·</span>
          <span className="px-3 py-1.5 text-foreground-subtle">§projects</span>
        </nav>

        <form
          action={async () => {
            "use server";
            await signOut({ redirectTo: "/" });
          }}
        >
          <Button type="submit" variant="ghost" size="sm" className="font-mono text-xs">
            sign out
          </Button>
        </form>
      </div>
    </header>
  );
}
```

> 💡 **Why §lessons/§projects render as inactive subtle text:** they're not built yet (Sprints 3+). Showing them disabled in mono communicates the roadmap without lying about availability — a small honest-design move.

- [ ] **Step 2: Build the footer**

Create `apps/web/components/layout/footer.tsx`:

```tsx
export function Footer() {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6 font-mono text-xs text-foreground-muted">
        <span>
          <span className="text-accent">{"//"} </span>
          LowLvl &nbsp;·&nbsp; build 0.1 &nbsp;·&nbsp; local dev
        </span>
        <span>From code to CPU.</span>
      </div>
    </footer>
  );
}
```

- [ ] **Step 3: Build the auth-gated app layout**

Create `apps/web/src/app/(app)/layout.tsx`:

```tsx
import { redirect } from "next/navigation";

import { Footer } from "@/components/layout/footer";
import { Navbar } from "@/components/layout/navbar";
import { adapters } from "@/lib/adapters";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await adapters.auth.currentSession();
  if (!session) redirect("/auth/signin");

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
```

> 💡 **Why we check auth in the layout AND middleware:** middleware redirects unauthenticated requests *before* hitting the route. The layout check is defense-in-depth — if middleware is misconfigured someday, server-side rendering still won't leak protected pages.

- [ ] **Test: app shell + auth gate behave correctly**

```bash
pnpm --filter @lowlvl/web dev
```

Walkthrough:
- [ ] Open http://localhost:3000 (signed out) — landing page renders, no navbar (we're outside `(app)`).
- [ ] Navigate directly to `/dashboard` — middleware redirects you to `/auth/signin`.
- [ ] Sign in. Land on `/dashboard` (still 404 — content comes in the next task), but the app shell wraps it: navbar visible with `> LowLvl` wordmark, monospace nav items (`§dashboard`, `§lessons`, `§projects`), and a `sign out` button; footer at the bottom with `// LowLvl · build 0.1 · local dev` and `From code to CPU.`.
- [ ] Click `sign out` — you land on the landing page, session cleared.

Stop the dev server.

- [ ] **Step 4: Commit**

```bash
git add .
git commit -m "feat(web): auth-gated app shell with navbar and footer"
```

---

### Task 14 — Dashboard page with track grid

**Files:**
- Create: `apps/web/components/dashboard/track-card.tsx`
- Create: `apps/web/components/dashboard/track-grid.tsx`
- Create: `apps/web/src/app/(app)/dashboard/page.tsx`

- [ ] **Step 1: Build the track card**

Create `apps/web/components/dashboard/track-card.tsx`:

```tsx
import Link from "next/link";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { Track } from "@/lib/db/schema";
import { cn } from "@/lib/utils";

export function TrackCard({ track }: { track: Track }) {
  const isAvailable = track.status === "available";

  return (
    <Link
      href={isAvailable ? `/learn/${track.slug}` : "/dashboard"}
      aria-disabled={!isAvailable}
      className={cn(
        "group block transition-transform",
        isAvailable && "hover:-translate-y-0.5",
        !isAvailable && "pointer-events-none",
      )}
    >
      <Card
        className={cn(
          "relative h-full border-border bg-surface transition-colors",
          isAvailable && "group-hover:border-accent/40 group-hover:bg-surface-hover",
        )}
      >
        <CardHeader>
          <p className="font-mono text-[0.7rem] uppercase tracking-[0.18em] text-foreground-muted">
            <span className={cn(isAvailable ? "text-accent" : "text-foreground-subtle")}>
              {isAvailable ? ">" : "//"}{" "}
            </span>
            track // {track.slug}
          </p>
          <CardTitle className="mt-2 text-2xl">{track.title}</CardTitle>
          {track.subtitle && (
            <CardDescription className="mt-1">{track.subtitle}</CardDescription>
          )}
        </CardHeader>
        <CardContent>
          <p className="text-sm text-foreground-muted">{track.summary}</p>
          <div className="mt-6 flex items-center justify-between font-mono text-xs">
            <span
              className={cn(
                "rounded-sm px-2 py-1",
                isAvailable
                  ? "bg-accent/10 text-accent"
                  : "bg-surface text-foreground-subtle ring-1 ring-border",
              )}
            >
              {isAvailable ? "available" : "coming_soon"}
            </span>
            {isAvailable && (
              <span className="text-foreground-muted">
                progress: <span className="text-foreground">0%</span>
              </span>
            )}
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
```

> 💡 **Why we use mono for the status pill and "track // …" tag:** these are *system labels*. Mono reads as "this is a system fact, not narrative copy." Reinforces the locked aesthetic.

- [ ] **Step 2: Build the track grid**

Create `apps/web/components/dashboard/track-grid.tsx`:

```tsx
import { TrackCard } from "@/components/dashboard/track-card";
import { adapters } from "@/lib/adapters";

export async function TrackGrid() {
  const tracks = await adapters.db.listTracks();

  if (tracks.length === 0) {
    return (
      <p className="font-mono text-sm text-foreground-muted">
        No tracks yet. Run <code className="text-foreground">pnpm db:seed</code>.
      </p>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {tracks.map((track) => (
        <TrackCard key={track.id} track={track} />
      ))}
    </div>
  );
}
```

- [ ] **Step 3: Build the dashboard page**

Create `apps/web/src/app/(app)/dashboard/page.tsx`:

```tsx
import { TrackGrid } from "@/components/dashboard/track-grid";
import { adapters } from "@/lib/adapters";

export default async function DashboardPage() {
  const session = await adapters.auth.currentSession();
  const name = session?.user?.name ?? "engineer";

  return (
    <div className="mx-auto max-w-6xl px-6 py-12">
      <div className="mb-10">
        <p className="font-mono text-xs uppercase tracking-[0.18em] text-foreground-muted">
          <span className="text-accent">{">"} </span>
          dashboard
        </p>
        <h1 className="mt-2 text-balance text-3xl font-medium tracking-tight md:text-4xl">
          Welcome back, <span className="text-foreground-muted">{name}</span>.
        </h1>
        <p className="mt-3 max-w-xl text-foreground-muted">
          Pick a track to start. Learn C is available now — the rest are coming soon.
        </p>
      </div>

      <TrackGrid />
    </div>
  );
}
```

- [ ] **Step 4: End-to-end smoke**

```bash
pnpm --filter @lowlvl/web dev
```

Open http://localhost:3000 → click "Open dashboard" → sign in → land on `/dashboard`. You should see:
- Navbar with green `>` LowLvl wordmark and monospace `§dashboard / §lessons / §projects` items
- "Welcome back, Dev User."
- Three-column grid (on wide screens) of 5 cards: Learn C marked `available`, others `coming_soon`
- Footer with "From code to CPU."

Stop the server.

- [ ] **Test: dashboard reads tracks from Postgres and renders them**

```bash
pnpm --filter @lowlvl/web dev
```

Walkthrough:
- [ ] Open http://localhost:3000 → sign in → land on `/dashboard`.
- [ ] Heading reads "Welcome back, Dev User."
- [ ] Track grid renders **5 cards** with titles "Learn C", "Learn Modern C++", "Learn Rust", "Learn x86-64 Assembly", "Learn OS Internals".
- [ ] Learn C card shows the green `available` pill + `progress: 0%`.
- [ ] Other 4 cards show the muted `coming_soon` pill and are not clickable.
- [ ] Hover over Learn C — card border picks up a faint green tint and lifts ~2px.
- [ ] **View page source** (Ctrl-U or right-click → "View page source"): all 5 track titles appear in the raw HTML. Proves the data flowed server-side, not via a client fetch. (If the titles are missing from the source, the page is fetching client-side — wrong path.)

Stop the dev server.

- [ ] **Step 5: Commit**

```bash
git add .
git commit -m "feat(web): dashboard with DB-driven track grid"
```

---

### Task 15 — Vitest + Playwright scaffolding with one passing test each

**Files:**
- Modify: `apps/web/package.json` (test deps)
- Create: `apps/web/vitest.config.ts`
- Create: `apps/web/playwright.config.ts`
- Create: `apps/web/tests/unit/adapters.test.ts`
- Create: `apps/web/tests/e2e/landing.spec.ts`

- [ ] **Step 1: Install test dependencies**

```bash
cd /home/Valentin/Coding/LowLvl
pnpm --filter @lowlvl/web add -D \
  vitest \
  @vitest/coverage-v8 \
  @testing-library/react \
  @testing-library/dom \
  jsdom \
  @playwright/test
```

- [ ] **Step 2: Install Playwright browsers**

```bash
pnpm --filter @lowlvl/web exec playwright install --with-deps chromium
```

> Use `chromium` only for v0.1 — full cross-browser comes with the Go-Public sprint.

- [ ] **Step 3: Create the Vitest config**

Create `apps/web/vitest.config.ts`:

```ts
import path from "node:path";

import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "jsdom",
    globals: false,
    include: ["tests/unit/**/*.test.ts", "tests/unit/**/*.test.tsx"],
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "."),
    },
  },
});
```

- [ ] **Step 4: Create the Playwright config**

Create `apps/web/playwright.config.ts`:

```ts
import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: "html",
  use: {
    baseURL: "http://localhost:3000",
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: {
    command: "pnpm dev",
    url: "http://localhost:3000",
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
```

> 💡 **Why `webServer`:** Playwright auto-boots the dev server before tests and shuts it down after. No "start dev in another tab" friction.

- [ ] **Step 5: Write a TDD-style unit test for the adapter**

Create `apps/web/tests/unit/adapters.test.ts`:

```ts
import { describe, expect, it } from "vitest";

import { adapters } from "@/lib/adapters";

describe("adapter registry", () => {
  it("exposes a db adapter with listTracks", () => {
    expect(typeof adapters.db.listTracks).toBe("function");
  });

  it("exposes an auth adapter with currentUserId", () => {
    expect(typeof adapters.auth.currentUserId).toBe("function");
  });
});
```

> 💡 **Why this trivial test:** locks the *shape* of the public adapter API. The day someone refactors and accidentally drops `listTracks`, this test fails before the dashboard 500s in dev.

- [ ] **Step 6: Run Vitest**

```bash
pnpm --filter @lowlvl/web test
```

Expected: 2 tests passing.

- [ ] **Step 7: Write a Playwright smoke test for the landing page**

Create `apps/web/tests/e2e/landing.spec.ts`:

```ts
import { expect, test } from "@playwright/test";

test("landing page renders the tagline and CTAs", async ({ page }) => {
  await page.goto("/");

  // Tagline broken across spans; assert on the visible text.
  await expect(page.getByRole("heading", { level: 1 })).toContainText("From code");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("CPU.");

  // The two CTAs.
  await expect(page.getByRole("link", { name: "Start the path" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Open dashboard" })).toBeVisible();
});

test("dashboard route requires auth — redirects to sign-in", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/auth\/signin/);
});
```

- [ ] **Step 8: Run Playwright**

```bash
pnpm --filter @lowlvl/web test:e2e
```

Expected: 2 tests passing. Playwright writes a report to `apps/web/playwright-report/`. Open `apps/web/playwright-report/index.html` in a browser to inspect.

- [ ] **Test: both test suites are green**

```bash
pnpm --filter @lowlvl/web test       # Vitest: 2 tests pass, 0 fail
pnpm --filter @lowlvl/web test:e2e   # Playwright: 2 tests pass, 0 fail
```

Expected: both report green. `apps/web/playwright-report/index.html` is generated — open it in a browser and confirm the two scenarios are listed as passing.

Sanity check the test contracts:

```bash
grep -E "listTracks|currentUserId" apps/web/tests/unit/adapters.test.ts   # both assertions present
grep -E "From code|CPU\." apps/web/tests/e2e/landing.spec.ts              # tagline assertions present
```

- [ ] **Step 9: Commit**

```bash
cd /home/Valentin/Coding/LowLvl
git add .
git commit -m "test: Vitest + Playwright scaffolding with adapter + landing smoke tests"
```

---

### Task 16 — Polish: README, env validation, top-level pnpm scripts work

**Files:**
- Modify: `README.md` (replace skeleton with full setup guide)

- [ ] **Step 1: Replace `README.md` with the full guide**

Open `/home/Valentin/Coding/LowLvl/README.md` and replace its contents with:

````markdown
# LowLvl

> From code to CPU.

Interactive systems-engineering education. Build sprint: see `SPRINT_1.md`.

## Tech

Next.js 15 (App Router) · React 19 · TypeScript · Tailwind v4 · shadcn/ui · Geist (sans + mono) · Postgres 16 + Drizzle · Auth.js v5 · pnpm + Turborepo · Biome · Vitest · Playwright.

## Local setup (under 5 minutes from a clean clone)

### Prereqs

- Node 24 LTS
- pnpm 10+
- Docker + Docker Compose v2

### One-time setup

```bash
# 1. Install deps
pnpm install

# 2. Start Postgres
pnpm db:up

# 3. Create your local env file
cp .env.example .env
echo "AUTH_SECRET=\"$(openssl rand -base64 32)\"" >> .env

# 4. Push schema and seed initial data
cd apps/web
pnpm db:push
pnpm db:seed
cd ../..
```

### Daily workflow

```bash
# Start everything
pnpm db:up    # Postgres
pnpm dev      # Next.js dev server on :3000
```

Open <http://localhost:3000> → click "Start the path" or "Open dashboard" to sign in as the dev user.

### Stopping

```bash
# Stop the dev server: Ctrl-C in its terminal
pnpm db:down  # stops Postgres
```

### Resetting the database

```bash
pnpm db:reset            # nukes the volume, brings Postgres back up
cd apps/web
pnpm db:push && pnpm db:seed
```

## Scripts (workspace root)

| Command            | What it does                                       |
| ------------------ | -------------------------------------------------- |
| `pnpm dev`         | Run all apps in dev mode (currently just `web`)    |
| `pnpm build`       | Build all apps                                     |
| `pnpm lint`        | Biome check                                        |
| `pnpm format`      | Biome format (writes)                              |
| `pnpm check`       | Biome check + lint (writes)                        |
| `pnpm test`        | Run Vitest across all apps                         |
| `pnpm test:e2e`    | Run Playwright across all apps                     |
| `pnpm db:up`       | Start local Postgres in Docker                     |
| `pnpm db:down`     | Stop local Postgres                                |
| `pnpm db:reset`    | Nuke the local volume and start fresh              |

## Scripts (inside `apps/web`)

| Command                | What it does                                    |
| ---------------------- | ----------------------------------------------- |
| `pnpm db:push`         | Push the Drizzle schema to local DB             |
| `pnpm db:generate`     | Generate a SQL migration file from schema diff  |
| `pnpm db:studio`       | Open Drizzle Studio (browse the DB visually)    |
| `pnpm db:seed`         | Insert/refresh seed data (idempotent)           |
| `pnpm typecheck`       | TS compiler check, no emit                      |
| `pnpm test`            | Run Vitest                                       |
| `pnpm test:e2e`        | Run Playwright                                   |

## Project structure

See `SPRINT_1.md` ("Target folder structure") for the canonical layout.

## License

TBD.
````

- [ ] **Step 2: Verify the full pipeline works end-to-end**

Run each in turn:

```bash
pnpm db:up
pnpm install
pnpm --filter @lowlvl/web db:push
pnpm --filter @lowlvl/web db:seed
pnpm test            # Vitest passes
pnpm test:e2e        # Playwright passes
pnpm dev             # opens on :3000, sign in works, dashboard loads
```

Stop the dev server.

- [ ] **Test: documented pipeline runs cleanly end-to-end**

Imagine you just cloned the repo. Run every command in the README's "One-time setup" + "Daily workflow" sections, in order, top to bottom:

```bash
# Already done; double-check none of these fail when re-run:
pnpm install
pnpm db:up
pnpm --filter @lowlvl/web db:push
pnpm --filter @lowlvl/web db:seed
pnpm test
pnpm test:e2e
pnpm check
pnpm --filter @lowlvl/web typecheck
```

Expected: every command exits 0. If any fails, the README is wrong or the prior tasks left dangling state — fix before moving on.

Visual check:

```bash
glow README.md   # or `bat README.md`, or just `cat README.md | less`
```

Expected: tables render cleanly; no broken markdown; all command examples are copy-pasteable.

- [ ] **Step 3: Commit**

```bash
git add .
git commit -m "docs: complete README + verify full setup pipeline"
```

---

### Task 17 — Final aesthetic + accessibility pass

**Files:**
- Possible touch-ups in landing/dashboard/navbar styling

> This task is intentionally short. The point is to walk the app one more time with fresh eyes and the locked aesthetic spec open. If something feels off (font weight wrong, accent too bright, spacing too tight), tweak it — but resist scope creep.

- [ ] **Step 1: Open the landing page**

```bash
pnpm dev
```

Open http://localhost:3000 — check against locked aesthetic spec:

- [ ] Background is `#0a0a0a`-ish, not pure black
- [ ] Geist Sans loaded (heading should feel modern, not Helvetica)
- [ ] Geist Mono loaded (the `> LowLvl // build 0.1` tag at the top)
- [ ] Terminal-green accent visible on "CPU." and the leading `>`
- [ ] Cursor blink on "CPU." is visible and not too fast (~1s cadence)
- [ ] Faint grid is *barely* visible (around 6% opacity)
- [ ] Body grain is *very* subtle (around 3% opacity)
- [ ] No hydration warnings in the console

- [ ] **Step 2: Sign in and walk the dashboard**

- [ ] Sign-in card uses the surface color (not pure black)
- [ ] After sign-in, Welcome heading and card grid render
- [ ] Hover on Learn C card: card border picks up a faint green, card lifts ~2px
- [ ] "Available" pill is green-tinted; "coming_soon" pills are muted
- [ ] Sign out button works → back to landing

- [ ] **Step 3: Keyboard accessibility quick check**

- [ ] Tab through landing CTAs: focus is visible (terminal-green outline)
- [ ] Tab through dashboard cards: focus is visible
- [ ] Esc / Enter behavior on the sign-in form works

> 💡 **Why this lightweight pass:** a full WCAG audit lives in Sprint 11. Today we just want to make sure we haven't shipped focus-trap-traps or invisible focus rings.

- [ ] **Step 4: Lint, format, typecheck — should all be green**

```bash
pnpm check
pnpm --filter @lowlvl/web typecheck
```

Expected: no errors. Fix any small issues.

- [ ] **Test: full Sprint 1 checklist passes**

Walk the **End-of-sprint validation** section below (further down this document) top to bottom. Every checkbox in *Functional checklist*, *Aesthetic checklist*, and *Architecture invariants* should be true.

Then, one consolidated CI-equivalent run:

```bash
pnpm check
pnpm --filter @lowlvl/web typecheck
pnpm --filter @lowlvl/web test
pnpm --filter @lowlvl/web test:e2e
```

Expected: all four exit 0.

Quick git sanity:

```bash
git log --oneline           # ~17 focused commits since `chore: initialize monorepo skeleton`
git status                  # clean working tree (no dangling untracked files)
```

If any check fails, **Sprint 1 is not done.** Fix it, then re-run this test before the commit step below.

- [ ] **Step 5: Final commit if anything changed**

```bash
git add .
git status
# only commit if there are real changes
git commit -m "polish: Sprint 1 final aesthetic + a11y pass" || echo "nothing to commit"
```

---

## End-of-sprint validation

Walk this checklist top to bottom. If anything fails, the sprint is **not done** — fix it before declaring Sprint 1 complete.

### Setup-from-scratch test (most important)

The single best validation: from a clean clone, can a person (or Codex) reach the dashboard in under 5 minutes?

```bash
# In a temp dir:
git clone <your remote, if any, OR just copy the LowLvl dir>
cd <copy>
pnpm install
pnpm db:up
cp .env.example .env
echo "AUTH_SECRET=\"$(openssl rand -base64 32)\"" >> .env
cd apps/web
pnpm db:push
pnpm db:seed
cd ../..
pnpm dev
# Open browser → http://localhost:3000 → click through to dashboard
```

- [ ] No errors, no hangs, no missing instructions.

### Functional checklist

- [ ] Landing page renders the locked aesthetic at http://localhost:3000.
- [ ] Clicking "Start the path" or "Open dashboard" without auth redirects to `/auth/signin`.
- [ ] Sign-in flow creates a session and redirects to `/dashboard`.
- [ ] Dashboard reads 5 tracks from Postgres (verify by inspecting page source — track titles should be there in the HTML, not added client-side).
- [ ] Sign out works.
- [ ] Direct navigation to `/dashboard` while signed out redirects to `/auth/signin`.
- [ ] `pnpm test` passes (Vitest, 2 tests).
- [ ] `pnpm test:e2e` passes (Playwright, 2 tests).
- [ ] `pnpm check` passes (Biome).
- [ ] `pnpm --filter @lowlvl/web typecheck` passes (no TS errors).

### Aesthetic checklist (locked aesthetic decision #10)

- [ ] Background is deep near-black (`#0a0a0a`), never pure `#000`.
- [ ] Surface color slightly lighter (`#141414`) on cards.
- [ ] Text primary is `#ededed`, muted is `#888`.
- [ ] Terminal-green accent (`#22ff88`) visible on the leading `>` glyph, on hover borders, and on "Available" pill.
- [ ] Geist Sans for display, Geist Mono for system labels and tags.
- [ ] Monospace tags visible (`> LowLvl // build 0.1`, `§dashboard`, `track // c`, etc.).
- [ ] Cursor blink visible on the brand tagline.
- [ ] No emojis or mascots anywhere in the UI.
- [ ] No confetti, no "achievement unlocked" UI.

### Architecture invariants (the load-bearing rules)

- [ ] Every infra primitive that exists today (DB, Auth) is accessed through `adapters.*`, not imported directly from `lib/db` or `lib/auth`.
- [ ] No business logic in `app/api/` routes (only Auth.js handler at this point).
- [ ] Lesson prose is **shape-agnostic** (there is no lesson prose yet, but no scaffolded "Welcome to Chapter 4 of Learn C" copy either — if you wrote any, remove it).
- [ ] No AI features exist anywhere.
- [ ] No payment/Stripe code exists.

If all the above pass, Sprint 1 is **done**.

---

## Debugging guide (common things that will go wrong)

### "Cannot find module 'geist/font/sans'"
You forgot to install `geist`. Run `pnpm --filter @lowlvl/web add geist`.

### Postgres won't start: "port 5433 already in use"
Another Postgres instance is bound to the host port. Identify the owner with `docker ps --format "table {{.Names}}\t{{.Ports}}"` (another project's container) or `ss -tlnp | grep 5433` (a host-level process). Either stop the offender, or bump LowLvl's host port one more (e.g., `5434:5432` in `docker/docker-compose.yml`) and update `.env`'s `DATABASE_URL` to match. The container's internal port stays 5432 in all cases.

### `pnpm db:up` fails and leaves a stale "Created" container
If `docker compose up` fails partway (port conflict, image pull failure, permissions), a `lowlvl-postgres` container can be left in `Created` state. Subsequent `pnpm db:up` will fail with "container already exists". Clean it with `docker rm lowlvl-postgres`, then re-run.

### `pnpm db:push` errors "DATABASE_URL is required"
The Drizzle config loads `../../.env`. Make sure you're running it from `apps/web/` and that the root `.env` exists. Run `cat ../../.env | head -1` to confirm.

### Sign in completes but lands back on sign-in page
Almost always an `AUTH_SECRET` issue. Confirm `.env` has a 32-byte secret. Confirm `AUTH_URL=http://localhost:3000` matches the port the dev server is on.

### Tailwind v4 utilities not generating
Check `postcss.config.mjs` uses `@tailwindcss/postcss` (the v4 plugin), not the legacy `tailwindcss`/`autoprefixer` combo. Confirm `globals.css` starts with `@import "tailwindcss";`.

### Dashboard shows "No tracks yet"
Seed didn't run, or ran against a different DB. Run `pnpm --filter @lowlvl/web db:seed` again. If it says "0 inserted (or skipped)", run `pnpm db:reset` and reseed.

### Playwright fails with "browser executable not found"
Run `pnpm --filter @lowlvl/web exec playwright install --with-deps chromium`.

### Hot reload feels sluggish
Probably because of the development overlay of the noise SVG. Tolerable in dev. If unbearable, comment out the `body::before` block in `globals.css` while iterating.

### shadcn-generated component has the wrong Tailwind classes for v4
Some shadcn primitives ship v3-flavored class names. Edit them to use our token names (e.g., replace `bg-card` with `bg-surface`). Lock the fix with a Biome run.

---

## Future considerations (write these down, don't act on them)

- **Theme toggle:** dark is the only mode today. A light theme is *possible* with the same token vocabulary later, but not in scope until at least Sprint 11. The `@variant dark` directive in `globals.css` reserves the namespace.
- **Marketing site separation:** the `(marketing)` route group will eventually want its own SEO-tuned routes and probably static generation. Easy with the App Router; defer.
- **DB migrations workflow:** for production we'll switch from `db:push` to committed migration files via `db:generate`. Set up CI to enforce that schema changes carry a migration. Not needed locally.
- **Multi-environment configs:** when we add staging in the Go-Public sprint, `.env.staging` and `.env.production` will join `.env`. Auth.js's `AUTH_URL` switches per env.
- **Test data factories:** Sprint 1 has one seed file. As content grows, we'll want `lib/test/factories.ts` to compose lessons/tracks for unit tests cheaply.

---

## Glossary (terms this sprint introduced)

| Term | Meaning |
|---|---|
| **Adapter pattern** | Interface-first wrapping of an infra primitive so the implementation can swap without touching business logic. Today: `LocalDb`, `LocalAuth`. Future: `CloudDb`, `CloudAuth`. |
| **Route group** | A Next.js folder wrapped in `(parens)` that groups routes under a shared layout without affecting the URL path. We use `(marketing)` and `(app)`. |
| **Server Action** | A function marked `"use server"` that runs on the server and can be called from a `<form action={...}>` without writing an API route. We use it for sign-in / sign-out. |
| **Session strategy** | How Auth.js persists the session: `jwt` (signed cookie, no DB lookup per request) vs `database` (Postgres-stored session row). We use `jwt` locally. |
| **Drizzle `db:push` vs `db:generate`** | `db:push` syncs schema to DB without writing a migration file (great for fast local iteration). `db:generate` emits a migration file (for committed-history workflows). |
| **`jsonb`** | Postgres's binary-encoded JSON type. We use it for `conceptTags`, `prereqs`, `languageFacets`. Indexed where needed; flexible by default. |
| **`@theme` (Tailwind v4)** | CSS block that declares design tokens as CSS variables; Tailwind v4 generates matching utility classes from them at build time. |

---

# Next Prompt

```
Sprint 1 is complete and committed. The LowLvl monorepo is up, Next.js 15 +
Tailwind v4 + Geist + shadcn render the landing page with the locked aesthetic,
Postgres + Drizzle are wired up with the Track/Section/Lesson/Progress schema
and a Learn C seed, Auth.js v5 dev-mode sign-in works end-to-end, the
DbAdapter/AuthAdapter pattern is in place, Vitest + Playwright are scaffolded
with one passing smoke test each, and the README documents the full setup.

I'm ready to start Sprint 2: Sandbox Runner.

Goal of Sprint 2 (per the brainstorm plan file):
  - Build the `SandboxRunner` interface with a `LocalDocker` implementation.
  - Create a Linux Docker image preloaded with gcc, clang, gdb, valgrind, perf.
  - Implement an exec service + an xterm.js terminal pane that streams a real
    container pty over WebSockets.
  - Outcome: from the dashboard (or a temporary debug route), I can open an
    in-browser terminal, type `gcc --version`, see real output, and tear the
    container down on disconnect.

Architectural context Sprint 2 must respect (already locked in Sprint 1):
  - `SandboxRunner` interface lives in `apps/web/lib/adapters/` next to
    `db.local.ts` and `auth.local.ts`. Adapter pattern is the contract.
  - WebSocket transport: pick a stack that works in a Next.js 15 deployment
    (likely a separate Node server in `apps/sandbox-runner` or a `packages/`
    sandbox runner consumed by `apps/web`; the brainstorm sketched the
    monorepo with this future shape in mind).
  - Use `pnpm` + `turborepo` workspace conventions established in Sprint 1.
  - Real `gcc` / `clang` / `gdb` — no fakes. The educational philosophy
    requires real toolchain output.
  - Aesthetic: xterm.js theme overrides must match the locked color tokens
    (background `#0a0a0a`, foreground `#ededed`, accent `#22ff88`,
    Geist Mono font).
  - Local-first: no cloud sandbox code. `CloudSandbox` is a Go-Public sprint
    concern; we only define the interface today so the implementation can
    swap later.

Please read:
  1. The brainstorm plan at `/home/Valentin/.claude/plans/important-context-we-are-glowing-pretzel.md`
  2. The completed Sprint 1 at `/home/Valentin/Coding/LowLvl/SPRINT_1.md`
  3. The current repo state at `/home/Valentin/Coding/LowLvl`

Then produce `SPRINT_2.md` at the project root, following the same structure
as Sprint 1 (goals, architecture reasoning with WHY callouts, target folder
structure, prereqs, bite-sized tasks with full code, validation checklist,
debugging guide, glossary, and a `# Next Prompt` section for Sprint 3).
```

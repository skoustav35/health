# Global Project Rules: MediScan AI

## Overview
MediScan AI is a Next.js 16 (App Router) application that provides AI-powered clinical diagnostics and patient management for doctors and clinics. It uses Firebase for authentication and database, and Zustand for state management.

## Build and Run Commands
- **Development Server:** `npm run dev`
- **Production Build (for Netlify):** `npm run build` (uses `next build --webpack` via `netlify.toml`)
- **Start Production Server:** `npm start`
- **Linting:** `npm run lint`
- **Add Credits Script:** `node scripts/add-credits.js <email> [amount]`

## File Layout and Important Folders
- `/src/app`: Next.js App Router pages and layouts.
- `/src/app/api`: Backend API routes (Next.js Route Handlers).
- `/src/components`: Reusable React components, organized by feature (`/auth`, `/clinic`, `/diagnostic`, `/chat`, etc.).
- `/src/store`: Zustand global state management (`auth-store.ts`, `credit-store.ts`, etc.).
- `/src/lib`: Utility functions, Firebase initialization, and animation configs.
- `/src/types`: Global TypeScript interfaces (`index.ts`).
- `/scripts`: Utility scripts (e.g., `add-credits.js`).

## Code Style and Conventions
- **Framework:** React with Next.js App Router (Server & Client Components).
- **Styling:** Tailwind CSS (Vanilla) + Framer Motion for animations. Do NOT use standard CSS files unless necessary; rely on Tailwind utility classes.
- **State Management:** Use Zustand for global state. Avoid React Context unless absolutely necessary.
- **Components:** Use functional components and hooks. Prepend `'use client'` at the very top of components using interactivity (useState, useEffect, onClick, motion).
- **Design Aesthetic:** Glassmorphism, dark mode default, vibrant gradients (cyan, violet, emerald). Always ensure high-quality UI/UX.

## "Do Not Edit" Zones
- `firebase.json` and `firestore.rules` - Unless explicitly asked to modify security rules or hosting config.
- `next.config.ts` - Unless adding specific domains for images or modifying build targets.
- `/src/lib/firebase.ts` and `/src/lib/firebase-admin.ts` - Core infrastructure setup, modify with extreme caution.

## How to Verify Changes
- Always ensure `npm run build` succeeds before finalizing major structural changes.
- Check browser console for hydration errors when mixing Server and Client components.

## Cost Efficiency & Caution
- Do NOT run `npm install` for heavy dependencies unless explicitly requested.
- Avoid modifying the Gemini API streaming logic (`/api/predict/route.ts`) without careful consideration of the Safety Intercept circuit breaker logic.
- When in doubt about modifying billing or AI token consumption logic, ask for confirmation first.

---

## Deployment & Infrastructure

### Git
- **Repo:** `https://github.com/skoustav35/health.git` (private)
- **Local linked Netlify site:** `meddr`

### Netlify
- **Active Site:** `meddr`
  - **Site ID:** `eed4ed80-ceaf-4239-908e-3d74c0e915c4`
  - **URL:** `https://meddr.netlify.app`
  - **Personal Access Token:** `nfp_7vtzqTwBKUbGUZ8RGiwLiNWUu7CgzkVZ7a8f`
  - **Deploy command:** `npx netlify deploy --prod --site eed4ed80-ceaf-4239-908e-3d74c0e915c4 --auth nfp_7vtzqTwBKUbGUZ8RGiwLiNWUu7CgzkVZ7a8f`
- **Old Site (credits exhausted, do not use):** `snehras`
  - **Site ID:** `30d13e84-601a-4f58-bc3a-9edd57211f81`
  - **URL:** `https://snehras.netlify.app`
  - **Old Token:** `nfp_StWTR1tNcZsqP8TWpJaxtxS3PcxYJGrG5215`

### Firebase
- **Project ID:** `mediscan-ai-425617`
- **Auth Emulator:** Not configured for production
- **Service Account Key:** Stored in `.env.local` as `FIREBASE_SERVICE_ACCOUNT_KEY` (JSON string)
- **Note:** Netlify env: must be used for long JSON secrets (CLI `env:set` corrupts them — use `netlify env:import` with a `.env` file)

### Build System
- **Turbopack:** Used for dev (`npm run dev`), NOT for production builds
- **Production Build:** `next build --webpack` (configured in `netlify.toml`)
- **Plugin:** `@netlify/plugin-nextjs` requires webpack output
- **Windows issue:** `EISDIR: illegal operation on a directory, readlink` on firebase-admin junction point — Netlify remote builds (Linux) succeed

---

## Critical Environment Variables (Netlify `meddr` site)

All of these are set on the `meddr` Netlify site and must be present before build:

| Variable | Purpose | Notes |
|---|---|---|
| `NEXT_PUBLIC_FIREBASE_API_KEY` | Firebase client config | Inlined at build time |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | Firebase client config | Inlined at build time |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | Firebase client config | Inlined at build time |
| `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` | Firebase client config | Inlined at build time |
| `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | Firebase client config | Inlined at build time |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | Firebase client config | Inlined at build time |
| `NEXT_PUBLIC_APP_URL` | App base URL for API origin validation | Must be `https://meddr.netlify.app` — defaults to `localhost:3000` if unset, causing 403 on API routes |
| `FIREBASE_SERVICE_ACCOUNT_KEY` | Firebase Admin SDK credentials | JSON string — stored via `netlify env:import` (too long/corrupts via `env:set`) |
| `GEMINI_API_KEY` or equivalent | AI model API key | Used in `/api/predict/route.ts` |
| Other env vars | Check `.env.local` for full list | Must be set before build |

**Important:** `NEXT_PUBLIC_*` env vars are inlined at build time for client code but also read at runtime for server code. Must be set BEFORE build, and require a redeploy to take effect.

---

## Architecture Decisions & Known Issues

### CSP (Content Security Policy)
- **Root cause:** `proxy.ts` used nonce-based `script-src 'nonce-...'` which blocked Next.js's own inline RSC streaming/hydration scripts.
- **Fix:** Switched to `'unsafe-inline'` for `script-src` on page routes; strict CSP kept for API routes.
- **Files:** `src/proxy.ts` (middleware), `src/app/layout.tsx`, `src/components/providers.tsx`, `src/components/layout/analytics.tsx` — all nonce plumbing removed.

### API 403 Errors
- **Root cause:** `validateOrigin()` in `src/lib/api-utils.ts` checks `NEXT_PUBLIC_APP_URL` env var — defaults to `http://localhost:3000` if unset, rejecting requests from deployed domain.
- **Fix:** Set `NEXT_PUBLIC_APP_URL=https://meddr.netlify.app` on Netlify site.

### AI Response Normalization
- **Issue:** AI returns probability/confidence as decimals (0-1), but UI displayed them with `%` without multiplying by 100 — showing `0.75%` instead of `75%`.
- **Fix:** Created `src/lib/normalize-report.ts` with `toPercent()` and `toPercent1()` helpers; normalized all AI responses before display/PDF.

### PDF Exports
- **Issue:** `@react-pdf/renderer` does not evaluate inline function calls like `{toPercent(x)}` inside `<Text>` components — values must be pre-computed before JSX.
- **Fix:** Values are pre-computed in the report data object before rendering.

### Rate Limiting
- **Issue:** Token bucket rate limiter used Firebase RTDB (`adminRtdb`) — was crashing on RTDB disconnects, causing 500s on `/api/predict`.
- **Fix:** Fail-open on disconnect in `src/lib/rate-limit.ts`.

### Streaming AI Responses
- **Issue:** No internal abort timeout — the `withTimeout` wrapper only raced the handler return, not the async stream inside `ReadableStream.start()`.
- **Fix:** Added stream abort timeout + credit refund on abort in `src/app/api/predict/route.ts`.

---

## User Accounts

| Email | UID | Credits | Role |
|---|---|---|---|
| `skoustav35@gmail.com` | `hNVWiWubGWZpJV4ksetIwolvHCH3` | 10 | Admin/Dev |
| `janasarkarkrishna@gmail.com` | `LVP8Jpt3YvSPmkZavFHaAHv3jp02` | 10.5 | User |

**To add credits:** `node scripts/add-credits.js <email> [amount]`
- Reads credentials from `.env.local`, uses Firebase Admin SDK.

---

## Key Files Reference

| File | Purpose |
|---|---|
| `src/proxy.ts` | CSP middleware — `'unsafe-inline'` for `script-src` (page routes), strict CSP for API routes |
| `src/app/layout.tsx` | Root layout — uses `<Providers>` and `<Analytics>` without nonce |
| `src/components/providers.tsx` | `MotionConfig` wrapper — no nonce prop |
| `src/components/layout/analytics.tsx` | Google Analytics — no nonce prop |
| `src/lib/api-utils.ts` | `validateOrigin()` — checks `NEXT_PUBLIC_APP_URL` env var |
| `src/lib/normalize-report.ts` | `toPercent()` and `toPercent1()` helpers |
| `src/app/api/predict/route.ts` | AI report generation — normalize, stream abort timeout, rate limiter fail-open |
| `src/lib/rate-limit.ts` | Token bucket rate limiter with RTDB fail-open |
| `src/lib/firebase.ts` | Firebase client SDK init — throws in production if config fails |
| `src/lib/firebase-admin.ts` | Firebase Admin SDK (server-only) |
| `src/lib/credits.ts` | Credit system — `addCredits()`, `getCreditBalance()`, `initializeStarterCredits()` using RTDB |
| `src/store/credit-store.ts` | Client-side credit subscription via RTDB `onValue` + API fallback |
| `src/components/auth/auth-guard.tsx` | Dashboard auth gate |
| `src/app/loading.tsx` | Root Suspense fallback — `fixed inset-0 z-50` overlay |
| `src/app/page.tsx` | Landing page composition |
| `src/app/api/auth/init/route.ts` | Auth init — uses `validateOrigin()`, creates user doc + starter credits |
| `scripts/add-credits.js` | CLI tool to add credits to any user by email |
| `netlify.toml` | Build config — `next build --webpack`, publish `.next`, `@netlify/plugin-nextjs` |
| `.env.local` | Firebase + API keys (committed to private repo) |
| `.gitignore` | `/node_modules`, `/.next/`, `/.netlify/` |

---

## Autonomous Execution Pipeline

Every autonomous task MUST follow this 3-phase pipeline. No shortcuts.

### Phase 1: Scan & Map (parallel agents)
Launch 3-5 agents simultaneously to:
1. **Architecture scan** — map all API routes, components, stores, and their import chains via `graphify query` or direct file exploration.
2. **Security audit** — grep for hardcoded secrets, missing validation, XSS/injection vectors, missing auth checks, and exposed sensitive data.
3. **Bug hunt** — scan React components for: missing `useEffect` cleanup, stale closures, missing error boundaries, hydration mismatches. Scan API routes for: missing try/catch, unhandled rejections, credit refund gaps, race conditions.
4. **Dependency check** — read `package.json` for outdated/vulnerable deps and misconfigurations.

### Phase 2: Fix & Patch (prioritized)
Fix bugs in this order:
1. **Security** — hardcoded secrets, missing auth, injection, CSRF, missing input validation.
2. **Data integrity** — race conditions in credit operations, missing idempotency keys, double-refund edge cases.
3. **API reliability** — missing try/catch, missing abort signal handling, missing OPTIONS handlers for CORS.
4. **React correctness** — memory leaks (missing cleanup), stale closures, missing loading/error states.
5. **UX** — mobile responsiveness, z-index collisions, hardcoded social proof.

Each fix MUST:
- Use `withSecurityHeaders()` wrapper on all API responses.
- Use `validateOrigin()` + `rateLimitByUser()` on state-changing endpoints.
- Include idempotency keys (`transactionId`) on all credit mutations.
- Clean up `abortSignal` listeners and `AbortController` on unmount.

### Phase 3: Verify
1. Run `npx tsc --noEmit` — zero errors required.
2. Run `npm run build` if environment allows (note: Turbopack has Windows worktree junction issues — use `next build --webpack` or `npx tsc` as fallback).
3. Manually verify: no new lint warnings, no regressions in existing features.

---

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

When the user types `/graphify`, use the installed graphify skill or instructions before doing anything else.

Rules:
- For codebase questions, first run `graphify query "<question>"` when graphify-out/graph.json exists. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- Dirty graphify-out/ files are expected after hooks or incremental updates; dirty graph files are not a reason to skip graphify. Only skip graphify if the task is about stale or incorrect graph output, or the user explicitly says not to use graphify.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).

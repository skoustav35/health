# MediScan AI Project Overview

Use this file for fast repo orientation before reading broad source trees.

## What This App Is

MediScan AI is a `Next.js 16` App Router app for AI-assisted clinical workflows:

- diagnostic lab analysis
- clinic visit intake
- report-linked clinical chat
- billing and top-ups
- clinic-level analytics
- PDF export and report sharing

## Recommended Read Order

1. [AGENTS.md](/D:/health/AGENTS.md)
2. [PROJECT_OVERVIEW.md](/D:/health/PROJECT_OVERVIEW.md)
3. Nested rules only when relevant:
   [src/components/AGENTS.md](/D:/health/src/components/AGENTS.md)
   [src/app/api/AGENTS.md](/D:/health/src/app/api/AGENTS.md)
4. Only then open the exact feature files you will edit.

## Main Surfaces

- Landing page: [src/app/page.tsx](/D:/health/src/app/page.tsx)
- Dashboard shell: [src/app/dashboard/layout.tsx](/D:/health/src/app/dashboard/layout.tsx)
- Diagnostic flow: [src/app/dashboard/diagnostic/page.tsx](/D:/health/src/app/dashboard/diagnostic/page.tsx)
- Clinic flow: [src/app/dashboard/clinic/page.tsx](/D:/health/src/app/dashboard/clinic/page.tsx)
- Clinical chat: [src/app/dashboard/chat/page.tsx](/D:/health/src/app/dashboard/chat/page.tsx)
- Billing: [src/app/dashboard/billing/page.tsx](/D:/health/src/app/dashboard/billing/page.tsx)
- Analytics: [src/app/dashboard/analytics/page.tsx](/D:/health/src/app/dashboard/analytics/page.tsx)
- History: [src/app/dashboard/history/page.tsx](/D:/health/src/app/dashboard/history/page.tsx)

## Architecture

- `src/app/api/*`: route handlers for auth init, prediction, chat, clinic management, billing, WhatsApp.
- `src/components/diagnostic/*`: diagnostic entry, results, symptom checker, education, trends.
- `src/components/clinic/*`: clinic setup, intake, archive, results, voice dictation.
- `src/components/billing/*`: plans, top-up UI, referral, usage UI.
- `src/store/*`: Zustand state for auth, credits, reports, chat.
- `src/lib/*`: Firebase setup, billing helpers, credit logic, stream handling, auth helpers.
- `src/types/index.ts`: shared product and report schema types.

## Current Product Highlights

- Landing page now includes an ROI calculator targeted at Indian clinics.
- Analytics page now computes workflow mix, common findings, urgent follow-ups, and adoption signals.
- Symptom checker now produces a local quick-triage snapshot instead of ending in a mock alert.
- `lint` and `build` are currently passing.

## Guardrails

- Do not casually modify:
  `src/lib/firebase.ts`
  `src/lib/firebase-admin.ts`
  `firebase.json`
  `firestore.rules`
  `next.config.ts`
- Prefer Tailwind and existing glassmorphism patterns.
- Prefer Zustand over new context layers.
- For searches, use `rg`.
- Verify meaningful UI or type changes with `npm run lint` and `npm run build`.

## Known Caveat

- Local build logs still show Firebase Admin falling back to default credentials because the configured service-account private key is invalid/mocked in the current environment. That is a secret/config problem, not an active TypeScript or bundling failure.

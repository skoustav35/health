---
name: mediscan-overview
description: Provides a concise architectural overview, graphify-first workflow, fault hotspots, and monetization guidance for the MediScan AI Next.js 16 application. Use this skill when starting work on MediScan, reviewing faults, improving conversion, or editing diagnostic, clinic, billing, referral, report-sharing, and growth surfaces without rediscovering the repo.
---

# MediScan AI — Architectural Overview

## 1. Project Context
MediScan AI is a clinical decision-support application built with Next.js 16 (App Router). It provides AI-driven diagnostic analysis and clinic intake automation, allowing doctors to upload patient vitals, symptoms, and medical images. 

## 2. Core Stack
- **Framework:** Next.js 16 (App Router)
- **State Management:** Zustand (`src/store/`)
- **Styling:** Tailwind CSS (Vanilla) + Framer Motion
- **Database & Auth:** Firebase (Firestore, RTDB for credits, Firebase Auth)
- **AI Backend:** Google GenAI (Gemini) via `@google/genai`
- **Billing:** Stripe & Razorpay

## 3. Directory Layout
- `/src/app`: Contains all Next.js routes.
  - `/api/predict/route.ts`: The core AI inference endpoint. Uses `generateContentStream` with structured outputs and function calling (e.g., drug interactions, clinical trials).
  - `/api/billing/*`: Webhooks and checkout endpoints.
  - `/dashboard`: Main authenticated user area.
- `/src/components`: UI components separated by domain (`clinic`, `diagnostic`, `chat`, `billing`).
- `/src/store`: Zustand stores (`auth-store.ts`, `credit-store.ts`, `report-store.ts`).
- `/src/lib`: Utilities (`firebase-admin.ts`, `credits.ts` for transactions, `api-utils.ts` for rate limiting).
- `/src/types/index.ts`: The absolute source of truth for data models (e.g., `UnifiedReportDocument`).

## 4. Fast Workflow
- Read `D:\health\AGENTS.md` and `D:\health\PROJECT_OVERVIEW.md` first.
- If `D:\health\graphify-out\graph.json` exists, run `graphify query "<question>"` before broad file reads.
- Use these files as high-signal entry points:
  - Landing conversion: `src/app/page.tsx`, `src/components/landing/pricing-section.tsx`, `src/components/landing/roi-calculator-section.tsx`
  - Billing UI: `src/app/dashboard/billing/page.tsx`, `src/components/billing/subscription-plans.tsx`, `src/components/billing/topup-hub.tsx`
  - Growth/referral utilities: `src/components/billing/referral-system.tsx`, `src/lib/growth-utils.ts`
  - Clinic flow: `src/components/clinic/clinic-intake.tsx`, `src/components/clinic/clinic-results.tsx`
  - Diagnostic flow: `src/components/diagnostic/clinical-entry.tsx`, `src/components/diagnostic/results-flashcards.tsx`
  - Report sharing: `src/components/pdf/share-report.tsx`, `src/components/history/report-detail.tsx`
- After code changes, run `npm run lint`, `npm run build`, and `graphify update .`.

## 5. Key Mechanics to Know
- **Credit System:** Managed via Firebase Realtime Database (RTDB) transactions to prevent race conditions. Do not use Firestore for credit deductions. The logic lives in `src/lib/credits.ts`.
- **Safety Intercepts:** The AI prediction route calculates log probabilities for the generated JSON. If confidence falls below 85%, a "Safety Circuit Breaker" replaces the AI output with a hardcoded fallback advising a doctor's manual review.
- **Firebase Admin Local Dev:** The mock services fallback in `firebase-admin.ts` handles local development without needing real service account keys.
- **Data Shape:** Clinic results include `icd10Codes`, `therapeuticInterventions` (with `drugInteractions`), and a `followUpPlan`.
- **Billing Catalog Fallback:** `/api/billing/products` can return `price_mock*` IDs when Stripe fetch fails. Treat those as pilot-only offers in UI; never send them to checkout.
- **Pilot Requests:** Use `buildPilotRequestMailto()` from `src/lib/growth-utils.ts` for non-live subscription plans.

## 6. Guardrails
- **Do not randomly read all files.** The architecture is highly standard. If you need to edit the UI for clinic results, go to `src/components/clinic/clinic-results.tsx`.
- **Always use `npm run lint` and `npm run build`** after touching `src/types/` or `src/app/api/predict/route.ts`.
- **Graphify:** A `graphify-out` directory exists. Use the `graphify` skill (`graphify query`) for complex relationship mapping instead of brute-force `grep`.
- **Protected files:** Avoid casual edits to `src/lib/firebase.ts`, `src/lib/firebase-admin.ts`, `firebase.json`, `firestore.rules`, and `next.config.ts`.
- **High-risk areas:** Billing, auth, credit deductions, and AI token-consuming routes need narrower diffs and full verification.

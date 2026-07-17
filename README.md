# MediScan AI

MediScan AI is a Next.js 16 clinical workflow application for Indian doctors and clinics. It combines AI-assisted diagnostics, structured clinic intake, clinical chat, credit-based billing, PDF report export, and clinic analytics in one dashboard.

## Core Product Areas

- `Diagnostic Lab`: upload vitals and imaging, then review structured differential outputs.
- `Clinic Intake`: turn symptom narratives and prescription inputs into structured visit summaries.
- `Clinical Chat`: maintain report-linked follow-up conversations and export SOAP notes.
- `Billing`: support India-first credit packs and subscriptions with Stripe and Razorpay routes.
- `History + PDF`: store reports, review them later, and share or export clinical summaries.
- `Clinic Analytics`: monitor report volume, common findings, workflow mix, and urgent follow-ups.

## Recent Improvements

- Fixed repo-wide type and lint failures so `npm run lint` and `npm run build` both pass.
- Replaced the analytics placeholder with working clinic intelligence cards and workflow insights.
- Added a landing-page ROI calculator to improve conversion for clinics evaluating pricing.
- Replaced the symptom checker mock alert with a usable quick-triage snapshot and a diagnostic handoff.
- Removed unsafe `require()` navigation in diagnostic results and hardened stream / speech-recognition typing.

## Stack

- `Next.js 16` App Router
- `React 19`
- `TypeScript`
- `Tailwind CSS v4`
- `Framer Motion`
- `Firebase` client + admin
- `Zustand`
- `Stripe` and `Razorpay`
- `Google GenAI`

## Important Paths

- [AGENTS.md](/D:/health/AGENTS.md)
- [PROJECT_OVERVIEW.md](/D:/health/PROJECT_OVERVIEW.md)
- [src/app](/D:/health/src/app)
- [src/components](/D:/health/src/components)
- [src/lib](/D:/health/src/lib)
- [src/store](/D:/health/src/store)
- [src/types](/D:/health/src/types)

## Commands

```bash
npm run dev
npm run lint
npm run build
npm start
```

## Environment Notes

- The app expects Firebase client keys plus a valid `FIREBASE_SERVICE_ACCOUNT_KEY` JSON payload for admin routes.
- In the current local environment, build succeeds but Firebase Admin falls back to default credentials because the configured private key is placeholder/invalid. Fix the secret value before production validation.
- Avoid editing `src/lib/firebase.ts`, `src/lib/firebase-admin.ts`, `firebase.json`, `firestore.rules`, and `next.config.ts` unless the task explicitly requires it.

## Verification

Latest verification completed on `2026-06-27`:

```bash
npm run lint
npm run build
```

# MediScan AI — Codebase Review & Product Roadmap

**Date:** 2026-07-26
**Scope:** Full read-only review of `src/`, API routes, Firebase rules, config, and build/deploy setup. No files were modified.
**Stack reviewed:** Next.js 16 (App Router) · React 19 · Firebase (Auth/Firestore/RTDB) · Zustand · Tailwind v4 · Framer Motion · OpenAI-compatible AI (Zen/GLM) · Stripe + Razorpay · ~27.5k LOC across ~120 TS/TSX files.

---

## Part 0 — TL;DR

The app is feature-dense and visually well-executed, but three classes of problems hold it back:

1. **Security** — live secrets are committed to Git, and `/api/reports` has an unauthenticated-tenant IDOR that leaks other clinics' patient reports.
2. **Correctness** — several silent logic bugs around credits, streaks, onboarding, and share/unlock gating that quietly cost money or confuse users.
3. **Product feel** — the growth/gamification layer (19 diagnostic components, 9 billing components, upsell modals, streaks, share-to-unlock, viral loops) overwhelms the clinical core. Doctors get nagged more than they get helped. Premium feel comes from *restraint plus depth*, not from more banners.

Recommended order: **P0 security → P1 correctness → P2 trust/polish → P3 new features.**

---

# Part 1 — Bugs & Issues

Severity: **P0** = fix today · **P1** = fix this sprint · **P2** = fix soon · **P3** = cleanup.

## P0 — Critical / Security

### 1. `.env.local` with live secrets is committed to Git
`git ls-files` shows `.env.local` is tracked. `.gitignore` only contains `/node_modules`, `/.next/`, `/.netlify/`.

Exposed: Firebase Admin service-account private key, `OPENCODE_API_KEY`, `STRIPE_SECRET_KEY` (test), `RAZORPAY_KEY_SECRET`, Firebase web config.

Additionally `AGENTS.md` (tracked) contains **plaintext Netlify personal access tokens** for two sites and the Firebase project ID.

**Fix:**
- Treat every committed credential as compromised: rotate the Firebase service account, the Zen/OpenCode key, Stripe keys, Razorpay key secret, and both Netlify PATs — today.
- `git rm --cached .env.local`; add `.env*.local`, `*.log`, `tsconfig.tsbuildinfo` to `.gitignore`.
- Scrub tokens out of `AGENTS.md`; replace with "stored in Netlify env / 1Password".
- History is still poisoned. Since the repo is private with few collaborators, run `git filter-repo` (or BFG) to purge `.env.local` and the token lines, then force-push. Rotation matters more than scrubbing, but do both.
- Add a `gitleaks` or `trufflehog` pre-commit hook.

### 2. IDOR in `GET /api/reports` — cross-clinic patient data leak
`src/app/api/reports/route.ts`:

```ts
const clinicId = url.searchParams.get('clinicId');
if (clinicId) {
  q = q.where('clinicId', '==', clinicId);   // ← never checked against the caller
} else {
  q = q.where('userId', '==', uid);
}
```

Any authenticated user can pass `?clinicId=<any-uuid>` and read every report belonging to that clinic — full PHI (vitals, symptoms, diagnoses, ICD-10 codes). The token is verified, but authorization is not. Firestore rules do not help because this path uses the Admin SDK, which bypasses rules entirely.

**Fix:** load the caller's `users/{uid}.clinicId`, load `clinics/{clinicId}.authorizedDoctors`, and reject unless the caller is a member. Ignore the client-supplied `clinicId` entirely and derive it server-side.

### 3. Duplicate, weaker `validateOrigin` in `/api/reports`
The same file redefines a local `validateOrigin` that returns `true` whenever `host === allowed.host`. `Host` is attacker-influenced in some proxy setups, and this bypasses the shared, stricter helper in `src/lib/api-utils.ts`. Delete the local copy and import the shared one.

### 4. `verifyRazorpaySignature` can throw on attacker input
`src/app/api/billing/razorpay/webhook/route.ts`:

```ts
return crypto.timingSafeEqual(Buffer.from(expectedSignature), Buffer.from(signature));
```

`timingSafeEqual` throws `RangeError` when buffer lengths differ, so a short `x-razorpay-signature` header produces a 500 instead of a clean 401 — an unauthenticated remote error trigger and a noisy log-flood vector. The verify route (`razorpay/verify`) does this correctly via `signaturesMatch()`; the webhook does not. Add a length guard.

### 5. Rate limiter fails open on every RTDB error
`src/lib/rate-limit.ts` returns `{ success: true }` whenever RTDB throws. Since the Admin SDK falls back to default credentials when the service-account key is invalid (a documented condition in `PROJECT_OVERVIEW.md`), a misconfigured or degraded RTDB silently disables *all* rate limiting across predict, chat, billing, and auth-init — the exact endpoints that cost real money per call.

**Fix:** keep fail-open for read-only endpoints, but fail **closed** (429) for credit-spending endpoints (`/api/predict`, `/api/chat`, `/api/whatsapp`) and payment endpoints. Add a bounded in-memory LRU fallback per instance so a single node still throttles when RTDB is down, and emit a metric/alert.

### 6. Firestore rules let users grant themselves clinic access
```
allow update: if request.auth.uid == uid
  && !...affectedKeys().hasAny(['clinicId', 'role']);
```
`clinicId` and `role` are protected, but `dailyStreak`, `lastStreakReward`, `lastActiveDate`, `referralCode`, and `referredBy` are all client-writable. A user can set `dailyStreak: 999` in the console and then call `POST /api/billing/streak-reward` to mint free credits — the server trusts the Firestore value it just read. Same for rewriting `referralCode` to collide with another user's.

**Fix:** move streak advancement server-side (see bug #9), and extend the protected-key list to `['clinicId','role','dailyStreak','lastStreakReward','lastActiveDate','referralCode','referredBy','onboardingComplete']`.

### 7. CSP allows `'unsafe-inline'` scripts
`src/proxy.ts` sets `script-src 'self' 'unsafe-inline' …`, which defeats most of the XSS protection CSP is there to provide. Next.js supports nonce-based CSP via middleware; the inline `<Script>` blocks in `layout.tsx` (SW registration, JSON-LD) are the only things needing it and both can carry a nonce. Also note `font-src` allows `frontend-cdn.perplexity.ai`, which appears to be copy-paste residue — remove it.

---

## P1 — Correctness / Money / UX-breaking

### 8. `onboardingComplete` is never set to `true`
Grep across `src/` finds only reads and a single `set({ onboardingComplete: false })` in `/api/auth/init`. Nothing ever writes `true`. `OnboardingWizard` therefore relies solely on the `mediscan_onboarding_dismissed` localStorage key — so the wizard reappears on every new device, every incognito session, and after any cache clear, forever. Add a `POST /api/auth/complete-onboarding` (or extend `/api/auth/init`) and persist it server-side.

### 9. Client-side streak writes are trivially forgeable and race-prone
`DailyStreakTracker` computes and writes `dailyStreak` from the browser inside a Firestore transaction. Combined with bug #6, this is a direct path to free credits. It also uses a `globalThis[inFlightKey]` boolean as a Strict-Mode guard, and the cleanup function deletes that key on unmount — so an unmount during the in-flight transaction re-enables a duplicate write. Move streak computation to a server route keyed on server time.

### 10. Streak timezone mismatch between client and server
The client writes `lastActiveDate` using **local** time (`getFullYear/getMonth/getDate`), while `/api/billing/share-verify` buckets daily share rewards using **UTC** (`toISOString().split('T')[0]`). For IST (+5:30) users these disagree for 5.5 hours a day, so a doctor working an evening shift can see a streak tick that the reward endpoint disagrees with. Pick one timezone policy (server-side IST, or store an explicit user TZ) and apply it everywhere.

### 11. `debitCredits` on `/api/predict` has no idempotency key
```ts
const debitResult = await debitCredits(uid, 1);   // no transactionId
```
Every other credit mutation in the codebase passes a `transactionId`. Here, a client retry or a Netlify function retry double-charges the doctor. `/api/chat` and `/api/whatsapp` have the same omission. `reportId` is already generated before the debit — pass `predict_${reportId}`.

### 12. `/api/billing/credits` re-grants starter credits at zero balance
```ts
let credits = await getCreditBalance(uid);
if (credits === 0) {
  const result = await initializeStarterCredits(uid);   // ← runs whenever balance hits 0
  credits = result.balance;
}
```
`initializeStarterCredits` aborts only if the `credits` key **exists**, so this is safe today — but the intent ("no credits yet") is conflated with "spent all credits," and `getCreditBalance` returns `0` for both `null` and a genuine `0`. One refactor away from an infinite free-credit faucet. Distinguish "uninitialized" (`null`) from "zero" explicitly.

### 13. Predict refund double-credits on the "insufficient credits" path
In `/api/predict`, the 402 insufficient-credits response is a `return` inside `try`, so it does not hit the refund. Good. But if `debitCredits` **succeeds** and the AI call later throws, the catch block refunds `1` with key `refund_predict_error_${reportId}` — while the debit itself had **no** idempotency key (bug #11). So debit-twice + refund-once is possible on a retried request: the user is charged for a failure. Fixing #11 fixes this.

### 14. `transferCreditsFromPool` can lose credits
`src/lib/credits.ts`:
```ts
const withdrawal = await withdrawFromPool(...);
if (!withdrawal.success) return withdrawal;
const credit = await addCredits(uid, amount, `team_pool_credit_${operationId}`);
return credit.success ? {...} : { success: false, balance: withdrawal.balance };
```
If the withdrawal commits and `addCredits` fails, credits vanish from the pool and never arrive in the user's balance, and the caller gets a 409 "Insufficient pool balance" — a misleading error for a state that actually lost money. The idempotency keys mean a *retry* is safe, but nothing retries. Add a compensating re-deposit on failure, or a durable outbox row and a reconciliation job.

Related: `transferCreditsToPool` returns the **pool** balance on success while `transferCreditsFromPool` returns the **pool** balance too — but the UI shows one of them as the user's personal balance. Inconsistent semantics; make both return `{ userBalance, poolBalance }`.

### 15. Dead code: `getPoolMembers` / `addPoolMember` are never called
Nothing outside `lib/credits.ts` references them, and `getClinicAccess` derives `memberCount` from `clinics/{id}.authorizedDoctors` instead. So `billing/clinic_{id}/pool/members` is never populated — meaning **any** authorized doctor can withdraw the entire shared pool with no per-member entitlement check. Either wire up membership/limits or delete the functions and document the "any member can withdraw all" policy.

### 16. `src/lib/encryption.ts` is entirely unused
A full AES-256-GCM module (PBKDF2, 310k iterations, per-UID keys) with zero importers. Meanwhile `/privacy` tells users "Data is encrypted both at rest and in transit using industry-standard AES-256" and the FAQ says "All data is encrypted in transit and at rest." That claim is technically true only because Google encrypts Firestore at rest by default — not because of anything this app does. For a medical product this is a compliance-statement risk.

Also, the key is derived from `uid` (a public, non-secret identifier) plus `NEXT_PUBLIC_ENCRYPTION_SALT` (shipped to the browser). Anyone with the bundle and a UID can derive the key, so as designed it provides no meaningful confidentiality against the server or an attacker with DB access. **Either** implement real field-level encryption with a server-held KMS key, **or** delete the module and soften the marketing copy to "encrypted at rest by Google Cloud (AES-256) and in transit (TLS 1.3)."

### 17. PDF unlock gate is pure localStorage
`prescription-generator.tsx` stores `unlocked_pdf_${reportId}` in localStorage. Users bypass the share-to-unlock paywall with one DevTools line. Same pattern in `share-reward-banner.tsx` (`mediscan_share_stats_${todayStr}`). If these gates are meant to drive real behavior, entitlement must live in Firestore alongside `premiumEntitlements`, which the Razorpay verify route already writes correctly.

### 18. `ReportList` subscribes to unbounded history
```ts
query(collection(db,'reports'), where('userId','==',uid), orderBy('timestamp','desc'))
```
No `limit()`. A busy clinic accumulates thousands of documents with embedded diagnostic JSON; this is a live `onSnapshot` that re-renders on every write. The API fallback in the same effect correctly uses `?limit=50`. Add `limit(50)` plus cursor pagination. `AnalyticsDashboard` has the same problem — it pulls the entire `clinicId` report set client-side to compute aggregates.

### 19. `AnalyticsDashboard` computes aggregates in the browser
Full report download → client-side reduce. This will not scale past a few hundred visits, and it ships PHI to the client that the user may not need. Precompute daily rollups server-side (a `clinics/{id}/analytics/{yyyy-mm}` doc updated on report write) and read that.

### 20. Contact form is a `mailto:` with a hard-coded personal address
`src/app/contact/page.tsx` opens `mailto:skoustav35@gmail.com`. It shows "Message Sent! … We'll respond within 24 hours" even though nothing was sent — many users have no mail client configured, so the message is silently lost. This is the single most damaging "not premium" detail on the marketing site. Ship a real `POST /api/contact` writing to Firestore + a transactional email, and use `NEXT_PUBLIC_SUPPORT_EMAIL`.

### 21. Fabricated testimonials with named doctors and real institutions
`testimonials-section.tsx` hard-codes "Dr. Priya Sharma — Apollo Clinics, Mumbai", "Dr. Ananya Gupta — AIIMS, Delhi", etc. Attributing invented quotes to real, named hospitals is a legal and reputational exposure in healthcare marketing. Replace with anonymized pilot feedback ("GP, 2-doctor clinic, Pune"), a "Design partners" logo wall you actually have permission for, or remove the section until you have real quotes.

### 22. `metadataBase`/canonical URL is `https://mediscan.ai` but the app deploys to `meddr.netlify.app`
`layout.tsx`, `sitemap.ts`, `robots.ts`, and the JSON-LD all hard-code a domain that (per `AGENTS.md`) is not the live site. Every OG image, canonical link, and sitemap entry points at the wrong host, and `robots.txt` advertises a sitemap that 404s. Drive all of these from `NEXT_PUBLIC_APP_URL`.

### 23. `sitemap.ts` has hard-coded future `lastModified` dates
Dates like `2026-07-09` are static literals that will silently rot. Derive from build time or a content manifest.

---

## P2 — Quality, performance, accessibility

24. **No global toast/notification system.** Grep finds zero toast components. Feedback is delivered via inline state, and `subscription-plans.tsx` still routes a mock plan through a mailto. Every async action (credit purchase, share reward, clinic invite, PDF generation) needs consistent, non-blocking confirmation. This is the highest-leverage single "feels premium" change.

25. **Only 13 `aria-*`/`role` attributes across ~120 components.** Modals (`upsell-modal`, `soap-modal`, `image-viewer-modal`, `share-to-unlock-modal`, `viral-unlock-modal`) lack `role="dialog"`, `aria-modal`, focus trapping, and focus restore. Only `image-viewer-modal` handles Escape. For a tool clinicians use dozens of times a day, keyboard operability is a real productivity feature, not a checkbox.

26. **`prefers-reduced-motion` is declared once in `globals.css` but ignored by Framer Motion.** Dozens of `animate={{...}} repeat: Infinity` loops (glow pulses in `report-list`, orbs, particles) keep running. Use `useReducedMotion()` and gate the infinite loops — also a battery/CPU win on clinic tablets.

27. **Heavy 3D on the landing page.** `three`, `@react-three/fiber`, `drei`, and `postprocessing` power `MainScene`/`DoctorBuddy` (~400 LOC). That is a multi-hundred-KB payload before a visitor reads a single word. Lazy-load behind an intersection observer with a static poster fallback, and skip entirely on `prefers-reduced-motion` / low-memory devices.

28. **Four raw `<img>` tags** (`chat-console`, `chat-input-dock`, `clinic-intake`, `image-dropzone`) bypass `next/image` optimization; `clinic-intake:651` uses a blob preview where that is fine, the others are not.

29. **`useSyncExternalStore` misuse for the tip of the day.** `DailyStreakTracker` uses a no-op subscribe with `HEALTH_TIPS[new Date().getDay()]` as the snapshot — `getSnapshot` must be referentially stable and pure; this recomputes a `Date` on every call. It works only because the value happens to be a stable string. Use a `useState` initializer or `useEffect`.

30. **Duplicated auth boilerplate in ~15 route handlers.** `verifyAuth`/`AuthError` exist in `api-utils.ts`, yet nearly every route re-implements the Bearer parse + `verifyIdToken` + try/catch inline. Consolidate into a `withAuth(handler)` wrapper that also applies origin validation, rate limiting, and security headers — this is how bugs like #2 and #3 slipped in.

31. **`prices` / mock-product fallbacks leak into production UI.** `/api/billing/products` returns `prod_mock_starter` when Stripe is unconfigured, and `subscription-plans.tsx` renders pilot cards with a banner admitting "Recurring checkout catalog is not live yet." Honest, but it reads as unfinished. Hide the recurring tier entirely behind a flag until Stripe is live.

32. **Repo hygiene.** Tracked build/scan artifacts: `graphify-out/` (1.6 MB, 50+ AST cache files), 11 `glasswing-*.json` scan reports, `.next-dev.log`, `.next-dev.err.log`, `tmp_query1.txt`, `vibe_memory.jsonl`, `tsconfig.tsbuildinfo`. Add to `.gitignore` and `git rm --cached`.

33. **No test runner.** `tests/*.test.ts` exist but `package.json` has no `test` script and no test framework dependency, and one test still mocks a `@google/genai` API the app no longer uses. Add `vitest`, wire `npm test`, and add coverage for `lib/credits.ts`, `lib/redaction.ts`, and signature verification — the three places where a bug costs money or leaks PHI.

34. **No CI.** No `.github/workflows`. Add lint + typecheck + test + `gitleaks` on PR.

35. **Service worker caches `/` with a network-first race but never handles updates.** `public/sw.js` bumps `CACHE_NAME` manually (`mediscan-v3`) and calls `skipWaiting()` immediately — an active user can have their JS chunks swapped mid-session, producing chunk-load errors. Add an update prompt instead of silent `skipWaiting`.

36. **Silent `catch {}` blocks.** `currency.ts` swallows timezone detection errors; `credits.ts` pool helpers swallow all errors and return `[]`/`false`. Errors that affect billing should surface, at minimum to logs with context.

37. **`PROJECT_OVERVIEW.md` links use Windows absolute paths** (`/D:/health/AGENTS.md`) — broken for every other contributor and on GitHub. Use repo-relative links.

---

# Part 2 — Feature Roadmap

Two goals: make it *look* premium (confidence, calm, craft) and *feel* useful (saves the doctor time on visit #2, #10, #100). The current growth layer optimizes acquisition; almost nothing optimizes retention.

## Theme A — Make the product feel premium

### A1. Consolidate the monetization surface *(highest impact, mostly deletion)*
There are currently 19 components in `diagnostic/` and 9 in `billing/`, including `upsell-banner`, `upsell-modal`, `upsell-countdown-timer`, `quick-upsell`, `chat-micro-upsell`, `share-reward-banner`, `share-to-unlock-modal`, `viral-unlock-modal`, `whatsapp-viral-loop`, `patient-share-card`, and `referral-system` + `referral-dashboard` (two overlapping implementations).

A doctor finishing a diagnosis can hit a countdown timer, a share-to-unlock gate, a micro-upsell, and a low-credit alert in one screen. That reads as a mobile game, not a clinical tool — and it is the single biggest thing standing between this app and looking premium.

- Collapse to **one** contextual upsell component with a variant prop, shown at most once per session.
- Kill artificial urgency (`upsell-countdown-timer`) — fake scarcity actively destroys trust with clinicians.
- Merge `referral-system` + `referral-dashboard` into one.
- Move share-to-unlock from "gate the deliverable" to "bonus for sharing." Never hold a patient's report hostage.

### A2. Design-system pass
Introduce `src/components/ui/` primitives — `Button`, `Card`, `Input`, `Modal`, `Badge`, `Skeleton`, `Toast`, `Tooltip` — with consistent radii, elevation, focus rings, and motion tokens. Right now glassmorphism classes (`rounded-2xl border border-white/[0.05] bg-white/[0.02] backdrop-blur-3xl`) are hand-copied with slight drift (`/[0.03]`, `/[0.06]`, `/[0.08]`) across dozens of files. Consistency is what reads as expensive.

### A3. Light mode + density control
Dark-only is a strong aesthetic but a real problem in bright clinic rooms and for printed handoffs. Add a theme toggle (tokens already centralize color) and a "compact / comfortable" density switch for high-volume users.

### A4. Command palette (`⌘K`)
Jump to any patient report, start a diagnostic, switch tabs, top up credits, open a SOAP note. Fastest way to make a web app feel like a professional tool. Pairs naturally with the search work in B1.

### A5. Real empty, loading, and error states
Skeletons matching final layout instead of spinners; illustrated empty states with a single clear next action; error states with a retry and a support link. `dashboard/error.tsx` and `error.tsx` exist but the in-component error paths mostly `console.error` and render nothing.

### A6. Onboarding that finishes
Fix bug #8, then make the wizard set up the clinic, capture specialty + typical patient volume, and run one sample diagnostic on demo data so a new user sees value before spending a credit. Add a persistent "3 of 5 steps complete" checklist that disappears for good once done.

### A7. Print & handoff polish
The PDF layer (`ClinicalReportPDF`, `PDFDownloadTrigger`, `share-report`) is a real differentiator. Invest: clinic letterhead with uploaded logo, doctor registration number, signature block, QR code linking to a patient-safe web view, and a print stylesheet for the on-screen report.

## Theme B — Make the product more useful

### B1. Patient records as first-class entities
Today reports are isolated documents keyed by `reportId`; there is no patient concept anywhere in `types/index.ts`. That caps the product at "one-off AI answers." Introduce `patients/{patientId}` with MRN, demographics, allergies, chronic conditions, and current medications, and link every report to it.

Unlocks: longitudinal vitals trends (`health-trends.tsx` already exists but has no history to plot), "last visit was 6 weeks ago for the same complaint," drug-interaction checks against the actual active med list, and patient search. This is the biggest single jump in usefulness.

### B2. Follow-up and recall engine
`followUpPlan.timelineDays` is already generated by the AI and then discarded. Turn it into a scheduled task list: a "Due this week" dashboard widget, WhatsApp/SMS recall reminders (the `/api/whatsapp` plumbing exists but is mocked), and a "no-show / overdue" queue. Clinics lose real revenue to missed follow-ups — this is a feature they will pay for.

### B3. Templates & smart defaults
Let doctors save intake templates per complaint type (fever workup, diabetes review, antenatal check) with pre-filled vitals ranges and prompt scaffolding. Cuts the highest-friction step — data entry — from ~2 minutes to ~15 seconds. Combine with a per-specialty prompt profile so a pulmonologist and a paediatrician get differently-tuned output.

### B4. Make the confidence gate transparent and useful
The safety intercept (`CLINICAL_CONFIDENCE_THRESHOLD = 0.85`) currently discards the entire response and shows a wall of text. Worse, when the model returns no logprobs, confidence is set to a hard-coded `0.92`/`0.88` based only on whether the JSON parsed — that is not a confidence measure, and it means the "85% safety baseline" advertised in the intercept message is often not being measured at all.

Replace with: per-field confidence badges, an explicit "what additional input would raise confidence" list, and a one-click "re-run with these extra inputs" flow. Be honest in the UI about what is measured.

### B5. Differential-diagnosis workspace
Let the doctor accept/reject/reorder AI-suggested diagnoses, add their own, and record the final impression. Then feed that back as a quality metric ("AI top-1 matched your final impression in 71% of cases this month"). This converts the AI from an oracle into a collaborator and gives you the retention metric that matters.

### B6. Real WhatsApp integration
`/api/whatsapp` debits a credit, masks the number, writes a log, and returns `success: true` — nothing is sent. Users are being charged for a no-op. Either wire the WhatsApp Cloud API with proper message templates and delivery-status webhooks, or clearly label it "coming soon" and stop debiting.

### B7. Clinic operations layer
`clinic-admin/page.tsx` exists but is thin. Add roles beyond `owner` (nurse, front-desk, locum) with scoped permissions, per-doctor credit budgets on the team pool (see bug #15), an exportable audit log — `audit_logs` is already written on every predict but never surfaced — and a monthly clinic report.

### B8. Data export & interoperability
CSV/JSON export of reports (grep finds zero CSV handling), FHIR-shaped export for anyone integrating with a HIS, and ABDM/ABHA linkage for the Indian market. "You can leave with your data" is a trust unlock for clinics evaluating a purchase.

### B9. Offline-tolerant capture
Clinics have unreliable connectivity. The service worker already exists; extend it so intake forms queue locally and sync when back online, with clear pending-state UI.

### B10. Trust page with real substance
Given the app's medical claims, add a `/security` page covering data residency, retention windows, sub-processors (Google Cloud, the AI vendor, Razorpay/Stripe), a DPA download, and a breach-notification policy. Combined with fixing bug #16, this becomes a genuine sales asset rather than an exposure.

---

# Part 3 — Suggested Sequencing

| Phase | Duration | Contents |
|---|---|---|
| **0 — Stop the bleeding** | 1–2 days | Rotate all credentials · fix `/api/reports` IDOR (#2) · untrack `.env.local` + scrub `AGENTS.md` (#1) · webhook signature length guard (#4) · rate-limit fail-closed on paid endpoints (#5) |
| **1 — Money & correctness** | ~1 week | Idempotency keys on all debits (#11, #13) · pool-transfer compensation (#14) · lock down Firestore user fields + server-side streaks (#6, #9) · fix `onboardingComplete` (#8) · timezone policy (#10) · server-side entitlements for PDF unlock (#17) |
| **2 — Trust & polish** | ~1 week | Real contact endpoint (#20) · remove fabricated testimonials (#21) · resolve the encryption claim (#16) · domain/canonical from env (#22) · toast system (#24) · modal a11y + focus traps (#25) · query limits & pagination (#18, #19) · repo hygiene + CI + tests (#32–34) |
| **3 — Premium feel** | 2–3 weeks | Upsell consolidation (A1) · design system (A2) · command palette (A4) · skeletons & empty states (A5) · onboarding rebuild (A6) · PDF/print polish (A7) · lazy-load 3D (#27) |
| **4 — Usefulness** | 4–8 weeks | Patient entities (B1) · follow-up engine (B2) · templates (B3) · transparent confidence (B4) · differential workspace (B5) · real WhatsApp (B6) |
| **5 — Scale** | ongoing | Clinic ops & roles (B7) · export/FHIR/ABDM (B8) · offline capture (B9) · trust page (B10) |

---

## Quick wins (under an hour each)
- Add `.env*.local`, `*.log`, `graphify-out/`, `glasswing-*.json`, `tsconfig.tsbuildinfo`, `tmp_query1.txt`, `vibe_memory.jsonl` to `.gitignore` and untrack them.
- Add `limit(50)` to the `ReportList` Firestore query.
- Remove `frontend-cdn.perplexity.ai` from the CSP `font-src`.
- Delete the local `validateOrigin` in `/api/reports`; import the shared one.
- Fix the Windows absolute paths in `PROJECT_OVERVIEW.md`.
- Add a length guard to `verifyRazorpaySignature`.
- Delete `src/lib/encryption.ts` (or open a ticket to actually use it) and soften the `/privacy` + `/faq` encryption wording.
- Point `metadataBase`, `sitemap`, `robots`, and JSON-LD at `NEXT_PUBLIC_APP_URL`.

# MediScan AI — Mobile-First Redesign Plan
## Apple-grade Mobile Experience with Automatic Desktop / Mobile Routing
*Date: 2026-08-06 · Branch: `arena/019fd7b2-health` · Codebase: `skoustav35/health`*

---

## 0. Executive Summary

**Goal:** Ship a second, fully parallel frontend that feels like a native iOS app — rounded super-ellipses, glass, spring physics, haptics, edge-swipe navigation — while keeping **zero** business-logic forks. Desktop browsers continue to see the exact current UI. Mobile browsers (< 768 px + UA) automatically see the new mobile shell.

**Core principle:** `logic === presentation × device`. All stores (`auth-store`, `credit-store`, `report-store`, `chat-ui-store`), Firebase SDK calls, API routes, rate-limiters, billing and Razorpay flows are *shared*. Only the *view layer* branches.

**Delivery posture:** Additive. No desktop file is edited except for a single `DeviceProvider` wrapper in `layout.tsx` and the `proxy.ts` UA hook — both are no-ops on desktop.

---

## 1. Full App Audit

### 1.1 Stack
| Layer | Detail |
|-------|--------|
| Framework | **Next 16.2.6** (App Router), React 19, TypeScript 5 |
| Styling | **Tailwind 4** + 1800-line `globals.css` design system (glass, glow, shimmer tokens) |
| Motion | **framer-motion 12.40** — already pervasive (`tabContentVariants`, `springTransition`) |
| State | **Zustand 5** (`auth`, `credit`, `report`, `chat-ui`) |
| Backend | Firebase 12 / Admin 13, Firestore, Stripe + Razorpay, OpenAI chat stream |
| 3D | `@react-three/fiber` landing scene (`SceneWrapper` / `DoctorBuddy`) |
| Current breakpoints | Mostly `sm:` / `md:` / `lg:` with `overflow-x-auto` tab bars; not thumb-reachable |

### 1.2 Routes & Current UX Debt on Mobile

| Route | Desktop UI | Mobile pain |
|-------|-----------|-------------|
| `/` Landing (`page.tsx` = 9 sections) | Full-width glass hero + 3D canvas, top `Navbar` with scroll-progress bar | 3D canvas heavy, hamburger is thin lines, sections not stacked for thumb, pricing grid overflows |
| `/dashboard` shell (`dashboard/layout.tsx` → `DashboardLayout`) | Sticky header (credit capsule + profile) + `sticky top-[88px]` horizontal pill nav (`overflow-x-auto`) + `DailyStreakTracker` + activation checklist | Horizontal pills require horizontal scroll, header eats 88px, `focusMode` collapsed chrome only on `/chat`, no bottom nav |
| `/dashboard/diagnostic` | 6 sub-tabs lazy-loaded (`ClinicalEntry`, `ResultsFlashcards`, `SymptomChecker` …) | Flashcards need horizontal swipe, entry textarea too small, image dropzone not camera-first |
| `/dashboard/clinic` | `ClinicDashboard` / `Intake` / `Results` / `Archive` | Intake form is desktop grid, voice button hidden |
| `/dashboard/chat` | Already the most polished: full-height flex column, `useViewportHeight` → `--app-vh`, slash menu, composer dock, `useStickToBottom` | Composer pill is still desktop-radius, no native keyboard avoidance, no swipe-to-close drawer |
| `/dashboard/history` | `ReportList` ↔ `ReportDetail` split | Needs bottom-sheet, not side-by-side |
| `/dashboard/analytics`, `/research`, `/billing`, `/premium`, `/notifications`, `/clinic-admin` | Card grids / modals | Cards too dense, modals not sheet-style, billing upsell banners too wide |
| `/login`, `/pricing`, `/features`, etc. | Marketing pages reused from landing tokens | Same as landing |

**Positive inventory to reuse:**
- `glass-luxury-shell`, `glass-luxury-pill`, `sidepane-glass-dock` tokens — perfect for Apple glass.
- `useViewportHeight` + `--app-vh` — already solves the collapsing-chrome / keyboard bug. Mobile will extend it with `visualViewport` + `env(safe-area-inset-*)`.
- `chat-scroll`, `chat-composer-dock`, `chat-surface` — proven polish to clone for mobile.
- All Zustand stores — logic isolation already clean.

---

## 2. Device Detection — Automatic, SSR-safe, Zero Flicker

### 2.1 Why not just `window.innerWidth`

A pure client `matchMedia('(max-width: 767px)')` causes a **FOUC**: SSR always renders desktop then swaps on hydration. On slow 3G the user sees a desktop flash for ~300 ms.

### 2.2 Chosen: Hybrid UA + viewport

```
Request            proxy.ts (edge)              Client hydration
 ──────►  UA sniff → set cookie `ms_device=m|d`  ──►  useDevice() hook
         + header `x-device-type`               reads cookie + matchMedia
         + `Vary: User-Agent`                   + resize/orientation listener
         └─ SSR picks correct shell on first paint
```

**Implementation — 3 files only:**

1. **`src/proxy.ts`** — already the middleware. Add 15 lines:
   ```ts
   const MOBILE_RE = /Android|iPhone|iPad|iPod|Mobile|Opera Mini|IEMobile/i;
   export function proxy(req: NextRequest) {
     // ...existing security headers...
     const ua = req.headers.get('user-agent') ?? '';
     const isMobileUA = MOBILE_RE.test(ua);
     // Cookie is sticky; viewport can override later on client
     const cookie = req.cookies.get('ms_device')?.value;
     const device: 'mobile' | 'desktop' =
       cookie === 'mobile' || cookie === 'desktop'
         ? cookie as any
         : isMobileUA ? 'mobile' : 'desktop';
     const res = NextResponse.next();
     res.headers.set('x-device-type', device);
     if (!cookie) res.cookies.set('ms_device', device, { path:'/', maxAge: 60*60*24*30, sameSite:'lax' });
     res.headers.set('Vary', 'User-Agent, Cookie');
     return res;
   }
   ```

2. **`src/hooks/use-device.tsx`** (new):
   ```tsx
   'use client';
   import { createContext, useContext, useEffect, useState } from 'react';
   type Device = 'mobile' | 'desktop';
   const Ctx = createContext<Device>('desktop');
   export function DeviceProvider({ initial, children }: { initial: Device; children: React.ReactNode }) {
     const [device, setDevice] = useState<Device>(initial);
     useEffect(() => {
       const mq = window.matchMedia('(max-width: 767px)');
       const sync = () => {
         const next: Device = mq.matches ? 'mobile' : 'desktop';
         if (next !== device) {
           setDevice(next);
           document.cookie = `ms_device=${next}; path=/; max-age=${60*60*24*30}; SameSite=Lax`;
           document.documentElement.dataset.device = next;
         }
       };
       sync();
       mq.addEventListener('change', sync);
       return () => mq.removeEventListener('change', sync);
     }, [device]);
     return <Ctx.Provider value={device}>{children}</Ctx.Provider>;
   }
   export const useDevice = () => useContext(Ctx);
   export const useIsMobile = () => useDevice() === 'mobile';
   ```

3. **`src/app/layout.tsx`** — read the header/cookie on the server:
   ```tsx
   import { headers, cookies } from 'next/headers';
   export default async function RootLayout({ children }) {
     const h = await headers(); const c = await cookies();
     const fromHeader = h.get('x-device-type') as 'mobile'|'desktop'|null;
     const fromCookie = c.get('ms_device')?.value as any;
     const initialDevice = fromCookie ?? fromHeader ?? 'desktop';
     return (
       <html lang="en" data-device={initialDevice}>
         <body><DeviceProvider initial={initialDevice}>{children}</DeviceProvider></body>
       </html>
     );
   }
   ```

**Features:**
- SSR renders the correct shell on *first paint* — no flash.
- User rotating tablet or resizing desktop devtools flips instantly via `matchMedia`.
- `data-device` attribute lets `globals.css` scope any mobile-only overrides without JS.
- Cookie persists choice; add an optional "View desktop site" toggle just by flipping the cookie.
- No new dependency.

**Alternative considered & rejected:** `next/dynamic` with `ssr:false` per page — breaks SEO on landing and still flashes.

---

## 3. Architecture — Logic stays, Views fork

```
src/
  app/
    layout.tsx              ← injects DeviceProvider (server)
    page.tsx                ← LandingSwitch: {isMobile ? MobileLanding : DesktopLanding}
    dashboard/
      layout.tsx            ← DashboardSwitch: {isMobile ? MobileDashboardShell : DashboardLayout}
      diagnostic/page.tsx   ← same pattern (or keep one page that switches inside)
  components/
    landing/                ← untouched desktop components
    dashboard/              ← untouched desktop components
    mobile/                 ← NEW — 1:1 mobile twins, same props & stores
      landing/
        MobileNavbar.tsx
        MobileHero.tsx
        MobileFeatures.tsx
        ... (one per desktop section, ~6 files)
        MobileLanding.tsx   ← composes above
      shell/
        MobileDashboardShell.tsx   ← bottom tab bar + top glass header + sheet nav
        MobileTabBar.tsx
        MobileHeader.tsx
      diagnostic/
        MobileClinicalEntry.tsx
        MobileResultsFlashcards.tsx  ← horizontal snap carousel
        ...
      chat/
        MobileChatConsole.tsx        ← extends existing ChatConsole, adds native keyboard padding + swipe gestures
      history/
        MobileReportList.tsx         ← card stack + bottom sheet detail
      billing/
        MobileTopUpSheet.tsx
      ui/
        MobileSheet.tsx              ← vaul Drawer wrapper (already dep `vaul`)
        MobileSegment.tsx
        AppleCard.tsx
        Haptics.ts
  hooks/
    use-device.tsx            ← as above
    use-haptics.ts            ← navigator.vibrate wrapper
    use-swipe-back.ts
  lib/
    animations.mobile.ts      ← Apple spring presets (separate from desktop to avoid churn)
```

**Routing strategy — per-route switch (recommended over `/m/` folder):**

Keep the *same URLs* (`/`, `/dashboard/chat`, …). Inside each `page.tsx`:

```tsx
'use client';
import { useIsMobile } from '@/hooks/use-device';
import DesktopDiagnostic from '@/components/diagnostic/...';
import MobileDiagnostic from '@/components/mobile/diagnostic/...';
export default function Page() {
  const isMobile = useIsMobile();
  if (isMobile === undefined) return <DesktopSkeleton />; // first frame before hydration
  return isMobile ? <MobileDiagnostic /> : <DesktopDiagnostic />;
}
```

For purely server pages (landing), use the `headers()` initial device to avoid the client flash.

**State sharing — the critical invariant:**

```ts
// MOBILE component — same imports, zero duplication
import { useReportStore } from '@/store/report-store';
import { useAuthStore } from '@/store/auth-store';
import { db } from '@/lib/firebase';
// Only the JSX changes. No copy of fetch/subscribe/credit-deduct logic.
```

If a future logic change is needed, it is made once in `store/` or `lib/` and both shells benefit.

---

## 4. Mobile Design System — Apple-grade

### 4.1 Tokens (extend `globals.css`, don't replace)

```css
:root[data-device="mobile"] {
  --radius-apple: 28px;          /* card */
  --radius-apple-lg: 32px;       /* hero / sheet */
  --radius-apple-pill: 999px;
  --apple-blur: 28px;
  --apple-ease: cubic-bezier(0.2, 0.8, 0.2, 1); /* iOS spring */
}

/* Apple card — super-ellipse feel via large radius + inner highlight */
.apple-card {
  border-radius: var(--radius-apple);
  background: linear-gradient(180deg, rgba(255,255,255,0.08), rgba(255,255,255,0.03));
  backdrop-filter: blur(var(--apple-blur)) saturate(160%);
  -webkit-backdrop-filter: blur(var(--apple-blur)) saturate(160%);
  border: 0.5px solid rgba(255,255,255,0.12); /* hairline like iOS */
  box-shadow:
    0 10px 30px rgba(0,0,0,0.35),
    inset 0 1px 0 rgba(255,255,255,0.18),
    inset 0 -1px 0 rgba(255,255,255,0.04);
}
.apple-sheet {
  border-radius: var(--radius-apple-lg) var(--radius-apple-lg) 0 0;
  padding-bottom: max(16px, env(safe-area-inset-bottom));
}
```

Reuse existing `glass-luxury-shell` as base, override radius/border on mobile via `[data-device="mobile"]` selector.

### 4.2 Typography & Spacing

- **Font:** Keep `Geist` but bump mobile base to `16px` (prevents iOS zoom on inputs), headings `tracking-tight`.
- **Spacing:** 16px outer page padding, 12px card gap, 20px section gap — thumb-friendly 44pt targets everywhere (already enforced globally).
- **Safe areas:** Every fixed element uses `env(safe-area-inset-bottom/top)` + `--app-vh`.

### 4.3 Motion — iOS Spring, Not CSS Ease

All mobile motion uses **Framer spring with Apple stiffness**:

```ts
// lib/animations.mobile.ts
export const appleSpring = { type:'spring', stiffness: 420, damping: 32, mass: 0.8 } as const;
export const appleGentle = { type:'spring', stiffness: 280, damping: 30 } as const;
export const appleSnappy = { type:'spring', stiffness: 520, damping: 34 } as const;

// Variants
export const mobilePageVariant = {
  initial: { opacity:0, y:16, filter:'blur(8px)' },
  animate: { opacity:1, y:0, filter:'blur(0px)', transition: appleGentle },
  exit:    { opacity:0, y:-8, filter:'blur(8px)', transition:{ duration:0.18 } },
};
export const mobileCardStagger = {
  animate: { transition:{ staggerChildren: 0.06, delayChildren: 0.08 } }
};
export const mobileSheetVariant = {
  initial: { y:'100%' }, animate: { y:0, transition: appleSpring }, exit:{ y:'100%', transition:{ duration:0.22 } }
};
```

**Governing rules:**
- No `filter: blur()` on surfaces taller than 60vh (GPU cost — already learned on chat).
- All scrollable containers `scroll-behavior: smooth` + `-webkit-overflow-scrolling: touch`.
- Respect `prefers-reduced-motion`.

### 4.4 Haptics & Sound (optional)

```ts
// hooks/use-haptics.ts
export const haptic = {
  light: () => navigator.vibrate?.(10),
  medium: () => navigator.vibrate?.(20),
  success: () => navigator.vibrate?.([10,30,10]),
};
```
Triggered on: tab switch, sheet open, credit deduct, message send.

---

## 5. Page-by-Page Mobile Spec

### 5.1 Landing (`/`)

**MobileNavbar** — 56px glass pill floating 12px from top, `backdrop-blur-2xl`, logo left, `CreditCapsule` center, hamburger becomes **bottom sheet** (vaul `Drawer`) not dropdown. Sheet items: Features / Models / Pricing / FAQ / Dashboard CTA (large 52px CTA, full-width, cyan→violet gradient, 16px radius).

**MobileHero** — Stack vertically: headline (32px bold, gradient), subhead (15px white/60), single CTA 52px height, full-width, haptic on tap, 3D scene either hidden below `md` or replaced with static `bg-abstract.png` parallax (perf). Add trust badges as horizontal scroll snap.

**Sections** — Each section becomes a single-column stack of `apple-card`s with 28px radius. `Features` icons 48px, `Models` becomes horizontal snap carousel (scroll-snap, drag), `Pricing` cards 100% width stacked, `Testimonials` swipeable, `Footer` collapsible accordions.

**Transitions:** Hero fades up (`heroFadeUp`), sections use `whileInView` + `staggerContainer` (already built) — just reduce `staggerChildren` to 0.04 for snappier feel.

### 5.2 Dashboard Shell

Replace `DashboardLayout`'s top pill nav on mobile with:

```
┌─────────────────────────────┐
│  MobileHeader (56px glass)  │  ← logo + credit + bell + avatar
├─────────────────────────────┤
│                             │
│   page content (scroll)     │  ← pb-[88px] to clear tab bar
│                             │
├─────────────────────────────┤
│  MobileTabBar (72px + safe) │  ← 4 primary + "More" overflow sheet
└─────────────────────────────┘
```

**MobileTabBar:**
- 4 primary tabs: **Lab / Clinic / Chat / History** (most-used). Remaining (Analytics, Research, AI Suite, Billing) inside a **"More" sheet** triggered by `⋯`.
- Each tab: 28px icon pill + 10px label, active state = filled pill `bg-white/10` + spring scale 1.08, inactive `white/35`.
- `layoutId="mobileActiveIndicator"` for sliding pill.
- Edge swipe from left = back, swipe from right edge = open More sheet (via `use-swipe-back`).

**MobileHeader:** Same glass tokens but 14px horizontal padding, credit capsule shrinks to pill, bell badge, avatar. Hide `DailyStreakTracker` on mobile header; instead show it as first card inside content with 28px radius.

**Focus mode on chat:** On mobile, chat *always* runs in immersive (header hidden, tab bar auto-hides on scroll down, reappears on scroll up). Use `useScroll` + `useMotionValueEvent` to translate tab bar `y`.

### 5.3 Diagnostic Lab

**MobileClinicalEntry:** Single column, large `clinic-textarea` (min-height 140px, 20px radius), camera-first `prescription-dropzone` (full-width, 28px radius, "Take Photo" primary + "Choose File" secondary), vitals inputs become 2-col grid, submit button sticky bottom 56px full-width with safe-area.

**MobileResultsFlashcards:** Horizontal **snap carousel**, one card per viewport (92vw), `scroll-snap-type: x mandatory`, drag with framer, dots indicator, swipe haptic. Each flashcard `apple-card` 28px radius, progress ring top-right.

**SymptomChecker / HealthTrends / ProgressTracker:** Stack vertically, each `apple-card`, charts use 100% width with horizontal scroll if needed.

### 5.4 Virtual Clinic

**MobileClinicIntake:** Stepper dots top (4 steps), each step is a full-width `apple-card` 28px radius, voice dictation button is a **floating FAB** (56px circle, bottom-right above tab bar) with pulse animation (`vaul` not needed). Next/Back are sticky bottom bar (two buttons, primary  flex-1).

**ClinicResults / Archive:** Card stack, tap card → **bottom sheet** (`MobileSheet`) shows detail, not page push.

### 5.5 Clinical Chat — biggest polish surface

Start from existing `ChatConsole` + `chat-*` CSS, then mobile overrides:

- Transcript: remove side padding, `chat-surface` border-radius 28px, top safe-area.
- Composer: **floating pill** `32px` radius, `env(safe-area-inset-bottom)` padding, `visualViewport` offset so keyboard never covers it (already handled by `useViewportHeight`, extend to listen to `visualViewport` `scroll`/`resize`).
- Attach/dictate buttons 44px, send FAB 44px.
- Day pill sticky, slash menu as bottom sheet on mobile.
- Swipe on user bubble → quick actions (copy/regenerate).
- `chat-meta-row` always visible on mobile (no hover).

### 5.6 History / Analytics / Research / Billing / Premium / Notifications

- **History:** `ReportList` cards 28px radius, tap → bottom sheet `ReportDetail` (full sheet, drag handle, 32px top radius).
- **Analytics:** Charts become full-width `apple-card`s stacked, stats grid 2-col.
- **Research:** Category chips horizontal scroll, model cards `apple-card`, notebook download sticky CTA.
- **Billing:** `TopUpHub` tabs become `MobileSegment` (pill segmented control, Apple style), credit packs 2-col grid, checkout sheet.
- **Premium (AI Suite):** Feature grid 1-col on mobile, each feature `apple-card` with 28px radius, lock overlay, tap → sheet with paywall.
- **Notifications:** Full-width list, swipe-to-dismiss, 16px radius rows.

---

## 6. Shared Components to Build

| Component | Purpose | Notes |
|-----------|---------|-------|
| `MobileSheet` | Bottom sheet wrapper around `vaul` | Drag handle, `apple-sheet` class, `snapPoints` [0.45, 0.92] |
| `MobileSegment` | Segmented control (Diagnostic/Clinic tabs) | Pill with sliding indicator, `layoutId` |
| `AppleCard` | Base card | `apple-card` + `motion.div` with `appleGentle` |
| `MobileCarousel` | Snap carousel | `scroll-snap`, framer drag, dots |
| `MobileHeader` / `MobileTabBar` | Shell chrome | Safe-area, haptics, `useScroll` hide-on-scroll |
| `useHaptics` / `useSwipeBack` | Gestures | Thin wrappers |
| `animations.mobile.ts` | Motion presets | Apple springs, page/sheet/card variants |

---

## 7. Implementation Phases

### Phase 0 — Foundation (1 day)
- [ ] Add `proxy.ts` UA + cookie logic, `use-device.tsx`, `DeviceProvider` in `layout.tsx`.
- [ ] Add `[data-device]` CSS overrides + `--radius-apple` tokens in `globals.css`.
- [ ] Add `animations.mobile.ts` + `use-haptics.ts`.
- [ ] Build `MobileSheet` (vaul) + `AppleCard` + `MobileSegment` primitives.
- [ ] Verify desktop untouched (playwright: desktop UA still renders old shell).

### Phase 1 — Shell & Landing (2 days)
- [ ] `MobileDashboardShell` + `MobileHeader` + `MobileTabBar` (with More sheet).
- [ ] `MobileLanding` (Navbar sheet, Hero stack, Features/Models/Pricing stacks, Footer accordion).
- [ ] Wire `app/page.tsx` and `app/dashboard/layout.tsx` switches.
- [ ] Visual QA on iPhone 14/15, Pixel, iPad portrait.

### Phase 2 — Core Workflows (3 days)
- [ ] Diagnostic Lab mobile twins (Entry, Flashcards carousel, SymptomChecker, Trends, Progress).
- [ ] Clinic mobile twins (Intake stepper + FAB, Results/Archive sheets).
- [ ] History list + sheet detail.
- [ ] Chat mobile polish (composer keyboard avoidance, swipe actions, always-visible meta row).

### Phase 3 — Secondary Surfaces (2 days)
- [ ] Billing (segment + sheets), Premium AI Suite (grid + paywall sheets), Analytics (stacked cards), Research (chip carousel), Notifications (swipe list), Clinic-Admin (owner sheets).

### Phase 4 — Motion & Polish (1-2 days)
- [ ] Page transitions (`mobilePageVariant`) with `AnimatePresence mode="wait"`.
- [ ] Card stagger on every list (`mobileCardStagger`).
- [ ] Tab bar hide-on-scroll, header parallax, hero parallax on scroll.
- [ ] Haptics on all primary actions, `prefers-reduced-motion` audit, `prefers-color-scheme` check.
- [ ] Perf: lazy-load 3D scene on mobile, image `priority` tuning, bundle analyzer pass.

### Phase 5 — QA & Ship (1 day)
- [ ] Device matrix: iOS Safari 17/18, Chrome Android, Samsung Internet, iPadOS.
- [ ] Keyboard QA: chat composer, clinic textarea, login form (no zoom, no overlap).
- [ ] A11y: VoiceOver/TalkBack nav, 44pt targets, focus rings, `skip-to-content`.
- [ ] E2E: credit deduct, Razorpay, file upload, voice dictation on mobile.
- [ ] Add "View desktop site" toggle (flips `ms_device` cookie).

**Total: ~9–11 days for a single engineer; 5–6 days with two.**

---

## 8. What We Do NOT Do

- No logic fork — no `if (isMobile) deductCredits differently`.
- No URL fork (`/m/...`) — SEO and deep links stay clean.
- No desktop visual change without explicit opt-in.
- No new state library; no new CSS framework.
- No `userAgent` sniffing beyond the edge — viewport is the source of truth after hydration.

---

## 9. File-Level Change Budget

| Area | Files touched | New files | Risk |
|------|--------------|-----------|------|
| Detection | `src/proxy.ts`, `src/app/layout.tsx` | `src/hooks/use-device.tsx` | Low — additive, SSR fallback `desktop` |
| Design tokens | `src/app/globals.css` | `src/lib/animations.mobile.ts` | Low |
| Primitives | — | `MobileSheet`, `AppleCard`, `MobileSegment`, `MobileCarousel`, `use-haptics` (5 files) | Low |
| Landing | `src/app/page.tsx` (switch) | `src/components/mobile/landing/*` (6 files) | Medium |
| Dashboard shell | `src/app/dashboard/layout.tsx` (switch) | `src/components/mobile/shell/*` (3 files) | Medium |
| Feature pages | 7 `page.tsx` switches (one line each) | `src/components/mobile/{diagnostic,clinic,chat,history,billing,premium}/*` (~14 files) | Medium |
| **Total** | ~10 existing files (minimal edits) | ~28 new files | **No desktop regression** |

---

## 10. Acceptance Criteria

- [ ] On desktop UA + ≥768px: pixel-identical to current `main`.
- [ ] On mobile UA or ≤767px: every route renders the Apple-style mobile shell with 28–32px radii, spring motion, bottom tab bar, safe-area insets, and 44pt targets.
- [ ] Rotating device or resizing devtools swaps shell without reload.
- [ ] All credit, auth, chat-stream, file-upload, billing flows pass on both shells.
- [ ] Lighthouse mobile performance ≥90, no CLS, no input zoom.
- [ ] `prefers-reduced-motion` disables springs; `prefers-color-scheme` untouched (dark-only is intentional).

---

## 11. Immediate Next Step

Create the foundation PR:

```bash
git checkout -b feat/mobile-shell-foundation
# proxy.ts  → UA sniff
# hooks/use-device.tsx → DeviceProvider
# app/layout.tsx → provide initialDevice
# globals.css → --radius-apple tokens
# components/mobile/ui/* → MobileSheet, AppleCard
npm run dev  # verify desktop still renders, mobile UA renders mobile shell skeleton
```

Then iterate phases 1→5 behind the `useIsMobile` gate — desktop users never see work-in-progress.

---

*This plan intentionally leaves all desktop JSX, CSS, and motion untouched. The mobile shell is a second skin over the same brain.*

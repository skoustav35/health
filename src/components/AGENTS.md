# UI Components Rules

## Context
This directory contains all reusable React components for the frontend.

## Guidelines
- **Directive:** Add `'use client';` at the top of any file that uses React hooks (`useState`, `useEffect`), Framer Motion (`motion.div`), or DOM APIs.
- **Animations:** Use Framer Motion for interactive elements. Rely on standardized animation variants exported from `src/lib/animations.ts` when possible.
- **Styling:** Use Tailwind CSS for all styling. Maintain the glassmorphism and modern dark-mode aesthetic (e.g., `glass-card`, `bg-white/[0.04]`, vibrant gradient texts). Do not create separate `.css` files for component styles.
- **State:** Use Zustand hooks (e.g., `useAuthStore`, `useReportStore`) to access global state instead of passing props deeply through many layers.
- **Modularity:** Keep components small, focused, and reusable. Split large components into smaller sub-components if they exceed 300 lines.

## React Correctness Checklist (every component)
Before shipping any component, verify:
1. **useEffect cleanup** — all subscriptions, intervals, event listeners, and AbortControllers are cleaned up in the return function.
2. **AbortController** — any `fetch()` call that streams data MUST use an `AbortController` signal, with cleanup on unmount.
3. **Stale closures** — if a callback is used in `setTimeout` or passed as a dependency, store it in a ref (`useRef`) to avoid stale values.
4. **Error boundaries** — async operations in components must have try/catch with user-facing error states.
5. **Loading states** — every data-fetching component must show a loading indicator.
6. **Social proof** — never hardcode numbers like "X doctors purchased today". Use vague trust statements ("Trusted by clinicians across India") or dynamic data.

## Do Not Edit
- Do not modify `src/components/layout/` unless you are explicitly restructuring the app's core navigation or shell.

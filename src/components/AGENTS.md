# UI Components Rules

## Context
This directory contains all reusable React components for the frontend.

## Guidelines
- **Directive:** Add `'use client';` at the top of any file that uses React hooks (`useState`, `useEffect`), Framer Motion (`motion.div`), or DOM APIs.
- **Animations:** Use Framer Motion for interactive elements. Rely on standardized animation variants exported from `src/lib/animations.ts` when possible.
- **Styling:** Use Tailwind CSS for all styling. Maintain the glassmorphism and modern dark-mode aesthetic (e.g., `glass-card`, `bg-white/[0.04]`, vibrant gradient texts). Do not create separate `.css` files for component styles.
- **State:** Use Zustand hooks (e.g., `useAuthStore`, `useReportStore`) to access global state instead of passing props deeply through many layers.
- **Modularity:** Keep components small, focused, and reusable. Split large components into smaller sub-components if they exceed 300 lines.

## Do Not Edit
- Do not modify `src/components/layout/` unless you are explicitly restructuring the app's core navigation or shell.

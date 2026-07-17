# Global Project Rules: MediScan AI

## Overview
MediScan AI is a Next.js 16 (App Router) application that provides AI-powered clinical diagnostics and patient management for doctors and clinics. It uses Firebase for authentication and database, and Zustand for state management.

## Build and Run Commands
- **Development Server:** `npm run dev`
- **Production Build:** `npm run build`
- **Start Production Server:** `npm start`
- **Linting:** `npm run lint`

## File Layout and Important Folders
- `/src/app`: Next.js App Router pages and layouts.
- `/src/app/api`: Backend API routes (Next.js Route Handlers).
- `/src/components`: Reusable React components, organized by feature (`/auth`, `/clinic`, `/diagnostic`, `/chat`, etc.).
- `/src/store`: Zustand global state management (`auth-store.ts`, `credit-store.ts`, etc.).
- `/src/lib`: Utility functions, Firebase initialization, and animation configs.
- `/src/types`: Global TypeScript interfaces (`index.ts`).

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

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

When the user types `/graphify`, use the installed graphify skill or instructions before doing anything else.

Rules:
- For codebase questions, first run `graphify query "<question>"` when graphify-out/graph.json exists. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- Dirty graphify-out/ files are expected after hooks or incremental updates; dirty graph files are not a reason to skip graphify. Only skip graphify if the task is about stale or incorrect graph output, or the user explicitly says not to use it.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).

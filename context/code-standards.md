# LoopLens — Engineering & Coding Standards

## TypeScript & Next.js Conventions

- **Strict TypeScript:** `strict: true` is enforced. Never use `any`; use `unknown` with Zod or explicit type guards.
- **Next.js 16.5.0 App Router:**
  - Keep pages and layouts as **Server Components** by default.
  - Add `'use client'` only at the lowest interactive leaf/container boundary that needs browser APIs, state, or event handlers.
  - Never import Node-only modules into client components.
  - Read `node_modules/next/dist/docs/` before using new Next.js APIs (e.g., metadata routes, font optimization, headers).

## Separation of Concerns

- **Domain logic (`src/lib/`):** Pure TypeScript modules for parsing, validation, normalization, loop detection, failure analysis, metrics, and export. Zero React/DOM imports in `src/lib/trace/`.
- **Presentation (`src/components/`):** Stateless or UI-state-only components receiving typed props and invoking pure domain functions.
- **No duplicated logic:** Extract shared helpers for repeated formatting, timestamp parsing, or status mapping.

## Error Handling & Data Integrity

- Use explicit discriminated union results (`{ ok: true; data: T } | { ok: false; error: ImportError }`) in the trace import pipeline rather than throwing unhandled exceptions.
- Never silently swallow errors.
- Never overwrite a valid active trace when a subsequent import fails.
- Never fabricate missing trace fields (`timestamp`, `durationMs`, `parentId`, `status`).

## Code Quality & Documentation

- Write concise JSDoc comments on exported functions, types, and classes explaining *why* or contracts, not obvious *what*.
- Keep functions small, single-purpose, with early returns and shallow nesting.
- Lint (`npm run lint`) and typecheck (`npx tsc --noEmit`) must pass with zero errors before completing any phase.

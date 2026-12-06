# Contributing to LoopLens

Thank you for your interest in contributing to **LoopLens** — a local-first AI agent run forensics and debugging platform.

## Prerequisites

- **Node.js** 20+ (LTS recommended)
- **npm** 10+

## Local Development Setup

```bash
git clone <repository-url>
cd Looplens
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Coding Standards

- **Strict TypeScript:** `strict: true` is enforced. Avoid `any`; use `unknown` with Zod schemas or explicit type guards.
- **Next.js App Router:** Keep pages and layouts as Server Components by default. Add `"use client"` only at interactive client boundaries.
- **Separation of Concerns:**
  - Pure domain logic (parsing, validation, normalization, loop detection, failure analysis, metrics, export) lives in `src/lib/`.
  - Reusable UI primitives live in `src/components/ui/`.
  - Feature components live in `src/components/trace/` and `src/components/layout/`.
- **Design Tokens & Accessibility:**
  - Use centralized CSS tokens (`src/styles/tokens.css` & `src/app/globals.css`) rather than hardcoded hex colors.
  - Target WCAG 2.2 AA contrast and full keyboard navigation.
  - Never rely on color alone for status; pair status indicators with `lucide-react` icons and clear labels.
- **Evidence Integrity:** Never fabricate missing timestamps, durations, parent links, statuses, token counts, or costs. Surface `"insufficient data"` explicitly when evidence is absent.
- **Security:** Never use `eval()`, `new Function()`, `dangerouslySetInnerHTML`, or `innerHTML`. Treat all imported trace data as untrusted input.

## Verification & Testing Requirements

Run all static checks and tests before opening a pull request:

```bash
npx tsc --noEmit
npm run lint
npx vitest run
npm run build
```

All checks must pass with zero errors.

## Pull Request Guidelines

1. Keep pull requests focused on a single feature, fix, or documentation improvement.
2. Add or update unit/integration tests for any changes to `src/lib/` or trace analysis behavior.
3. Update relevant documentation if you change architecture, dependencies, or user-facing behavior.
4. Confirm that `npx tsc --noEmit`, `npm run lint`, `npx vitest run`, and `npm run build` pass after your final edit.

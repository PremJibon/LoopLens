# AGENTS.md — LoopLens Engineering & Agent Instructions

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

---

## 1. Product Purpose

**LoopLens** (*Find out where your AI agent went wrong*) is a **local-first AI Agent Run Forensics & Debugging Platform**. It analyzes recorded execution traces (JSON/JSONL) to visualize timelines, inspect tool calls, detect loops/retries with evidence, surface failures, replay recorded steps, compute supported metrics, and export diagnostic reports.

- LoopLens **never executes agents, imported code, or external tools** in v1.
- All imported data is **untrusted input**.

## 2. Technical Architecture

- **Framework:** Next.js `16.5.0` (App Router), React `19.3.1`, TypeScript (`strict: true`), Tailwind CSS `4.3.3`
- **Pipeline:** `Raw input -> Format detection -> Parsing -> Validation (Zod) -> Normalization -> Analysis -> Visualization & Export`
- **Separation of Concerns:** Pure domain logic lives in `src/lib/`; UI primitives in `src/components/ui/`; layout in `src/components/layout/`; trace features in `src/components/trace/`.

## 3. Mandatory Reading Order

Before starting **any** implementation task, read these files in order:

1. `context/project-overview.md`
2. `context/architecture.md`
3. `context/ui-tokens.md`
4. `context/ui-rules.md`
5. `context/ui-registry.md`
6. `context/code-standards.md`
7. `context/library-docs.md`
8. `context/build-plan.md`
9. `context/progress-tracker.md`
10. `context/security-rules.md`
11. `context/seo-strategy.md`
12. `context/responsive-strategy.md`
13. `context/testing-strategy.md`
14. `context/deployment-guide.md`

Then read the relevant `SKILL.md` in `.agents/skills/` and relevant Next.js docs in `node_modules/next/dist/docs/`.

## 4. Phase Approval & Scope Restrictions

- **NEVER proceed to the next phase in `context/build-plan.md` without explicit user approval.**
- Do not introduce a backend, database, authentication, or paid external API without explicit approval.
- Do not overwrite existing user work or delete important files without permission.

## 5. Coding, Design & Security Rules

- **Strict TypeScript:** No `any` unless explicitly justified; prefer `unknown` + Zod/type guards.
- **Design Tokens:** Use centralized tokens (`src/styles/tokens.css` & `globals.css`). Never hardcode hex colors or raw Tailwind palette classes in components. Check `context/ui-registry.md` before creating new UI components.
- **Accessibility:** Target WCAG 2.2 AA. Never rely on color alone for status; use SVG icons (`lucide-react`), never emojis.
- **Security:** Never use `eval()`, `new Function()`, `dangerouslySetInnerHTML`, or `innerHTML`. Strip `__proto__`/`constructor`/`prototype` keys on imported JSON. Enforce file-size (`10 MB`) and nesting-depth caps.
- **Evidence Integrity:** Never fabricate missing timestamps, durations, parent links, statuses, token counts, or costs.

## 6. Testing & Verification

- Never mark a phase or test as passing unless actually executed after the final edit.
- Run `npx tsc --noEmit`, `npm run lint`, `npm run build`, and relevant Vitest / Playwright suites per `context/testing-strategy.md`.

## 7. Recovery Procedure & Documentation Maintenance

- If something breaks or a session goes off-track, follow `.agents/skills/recover/SKILL.md` (diagnose: Targeted fix vs. Hard reset vs. Rethink).
- After each approved phase: update `context/progress-tracker.md`.
- When creating/modifying reusable UI components: update `context/ui-registry.md` (per `.agents/skills/imprint/SKILL.md`).
- When adding/changing dependencies: update `context/library-docs.md`.
- When architecture or scope changes: update `context/build-plan.md` and `context/architecture.md`.

# LoopLens — Phased Build Plan

> **Rule:** Never proceed to the next phase without explicit user approval.

## Phase 0 — Research, Environment, Skills, and Project Foundation (Current)
- **Scope:** Inspect environment, install Next.js (`16.5.0`), inspect & install verified skills, research Next.js docs & trace model, create folder structure, `context/*.md`, and `AGENTS.md`.
- **Acceptance Criteria:** All 14 context files + `AGENTS.md` populated, skills verified in `.agents/skills/`, folder structure created, no product feature code written.

## Phase 1 — Project Scaffolding and Design Foundation
- **Scope:** Install `lucide-react`, configure `src/styles/tokens.css` & `globals.css` (`IBM Plex Sans` + `JetBrains Mono`), build reusable UI primitives (`Button`, `Badge`, `Card`, `Dialog`, `Tabs`, `EmptyState`), build `AppShell` with responsive navigation and main dashboard shell.
- **Acceptance Criteria:** `npm run build` and `npm run lint` pass; zero hardcoded hex colors in components; responsive shell verified at 320px–1920px.

## Phase 2 — Trace Import and Data Normalization
- **Scope:** Install `zod` and `vitest`. Implement security guards (file size cap, JSON depth guard, prototype pollution strip), format detection (`generic-json`, `generic-jsonl`), parser, Zod validator, normalizer, realistic sample traces, and `TraceImporter` UI (drag/drop, file picker, paste, sample loader). Invalid imports must preserve any previously loaded valid trace.
- **Acceptance Criteria:** Unit tests pass for valid, malformed, oversized, and prototype-polluted inputs; invalid import preserves prior state.

## Phase 3 — Execution Timeline and Inspector
- **Scope:** Build filterable, keyboard-navigable `ExecutionTimeline`, `ToolCallInspector` with `CodeBlock` (clean JSON formatting, copy, truncation/collapse for large payloads), and event selection.
- **Acceptance Criteria:** Integration tests pass for timeline filtering, keyboard navigation, and large payload inspection; no fabricated timestamps/durations.

## Phase 4 — Loop Detection and Failure Analysis
- **Scope:** Implement evidence-based `loopDetector` (repeated tool calls, identical args, repeated failures, retry patterns, distinguishing confirmed loops vs. possible loops vs. normal retries vs. insufficient evidence) and `failureAnalyzer` (failed ops, missing parent refs, invalid timestamps, incomplete sequences, bottlenecks). Build `DiagnosticsPanel`.
- **Acceptance Criteria:** Comprehensive unit tests covering true loops, normal retries (no false positives), and structural anomalies.

## Phase 5 — Replay and Metrics
- **Scope:** Implement `ReplayControls` (Play, Pause, Next, Previous, Reset, Speed) stepping strictly through recorded events, and `MetricsBento` showing only data-supported metrics (with explicit "insufficient data" states when unsupported).
- **Acceptance Criteria:** Replay and metrics unit/integration tests pass; zero code execution; large trace performance verified.

## Phase 6 — Reports and Export
- **Scope:** Implement Normalized JSON exporter, Markdown diagnostic report exporter (summary, key events, detected patterns, failures, evidence, next steps), and `ExportDialog` with optional sensitive-key redaction preview.
- **Acceptance Criteria:** Export unit tests pass; downloaded JSON/Markdown files match schema and evidence.

## Phase 7 — Accessibility, Responsiveness, Security, and Performance
- **Scope:** Install Playwright. Run responsive checks across `320, 375, 430, 768, 1024, 1440, 1920px`, keyboard/WCAG 2.2 AA audit, malformed/oversized fuzz tests, `npm audit`, CSP/security headers review, and bundle/performance measurements.
- **Acceptance Criteria:** All Playwright & Vitest suites pass; zero critical/high security or accessibility findings.

## Phase 8 — Final QA and Deployment Preparation
- **Scope:** Complete SEO metadata (`sitemap.ts`, `robots.ts`, `manifest.ts`, `opengraph-image.tsx`, `twitter-image.tsx`, icons), update `README.md`, `SECURITY.md`, `context/deployment-guide.md`, run production `npm run build`, and verify all 9 E2E user journeys.
- **Acceptance Criteria:** Production build succeeds cleanly; all E2E journeys pass; documentation complete.

# LoopLens — Product Requirements Document (PRD)

## 1. Product Overview

- **Product Name:** LoopLens
- **Tagline:** Find out where your AI agent went wrong.
- **Vision:** A local-first AI Agent Run Forensics & Debugging Platform that turns raw JSON/JSONL agent execution traces into an interactive, evidence-based debugging workspace in the browser.
- **Non-Goals (v1):**
  - Never executes agents, imported code, or external tools.
  - No backend, database, user accounts, or paid external APIs.
  - Never fabricates missing timestamps, durations, parent links, statuses, token counts, or costs.

## 2. Target Users & Core Jobs-to-be-Done

1. **AI & Agentic Developers:** Inspect why an agent looped, retried, or called tools with bad arguments.
2. **Automation & Full-Stack Engineers:** Pinpoint failed tool calls, latency bottlenecks, and structural trace anomalies.
3. **Technical Teams:** Export clean, secret-redacted diagnostic reports (Markdown / Normalized JSON) for bug reports and postmortems.

## 3. Functional Requirements & Acceptance Criteria

### FR-1: Trace Import & Persistence
- Support `.json`, `.jsonl`, and `.txt` file upload (drag-and-drop + file picker), paste-to-import, and 3 built-in sample traces (`infinite-tool-loop`, `retry-storm-recovery`, `healthy-multi-agent`).
- Enforce `10 MB` byte limit, `50,000` event limit, `64`-level JSON depth limit, and recursive prototype-pollution stripping (`__proto__`, `constructor`, `prototype`).
- Invalid imports must display clear inline errors and **never** overwrite an active valid trace.
- **Local Persistence:** Persist the active trace / recent traces locally in IndexedDB (with safe fallback and user-controlled Clear).

### FR-2: Trace Normalization
- Pipeline: `Raw Input -> Format Detection -> Safe Parsing -> Zod Validation -> Normalization -> Analysis -> Visualization`.
- Normalize into `NormalizedTrace` (`generic-json`, `generic-jsonl`) without fabricating missing fields.

### FR-3: Execution Timeline
- Display event index, type, name, status (icon + text + color), timestamp (if present), duration (if present), parent indicator (if present), and diagnostic highlight badges.
- Support search, status filter, event-type filter, and full keyboard navigation (`ArrowUp`, `ArrowDown`, `Home`, `End`, `Enter`, `Space`).
- Auto-scroll active replay/jumped event into view when navigating from Replay or Diagnostics.

### FR-4: Tool Call Inspector
- Display selected event's name, type, status, timestamp (`"Not recorded"` if missing), duration (`"Not recorded"` if missing), clickable parent/child/sibling links, error details, and formatted `CodeBlock` for `input`, `output`, and `metadata` with Copy and large-payload truncation.

### FR-5: Evidence-Based Loop Detection & Failure Analysis
- Distinguish `confirmed_loop`, `possible_loop`, `normal_retry`, and `insufficient_evidence` (avoiding false positives on transient retries that recover).
- Detect failed operations, missing parent references, out-of-order timestamps, incomplete sequences, and latency bottlenecks.
- Link every finding to clickable `#index` event pills that jump to the exact event in the timeline.

### FR-6: Visual Replay
- Step strictly through recorded events with Play, Pause, Previous, Next, Reset, Speed (`0.5x`, `1x`, `2x`, `4x`), and scrubber controls.

### FR-7: Evidence-Only Metrics
- Display `totalEvents`, `toolCalls`, `llmCalls`, `successfulOps`, `failedOps`, `unknownOps`, `repeatedOps`, `retryCount`, `recordedDurationMs` (only if supported), and event distribution.
- Explicitly explain insufficient data when timestamps/durations are missing.

### FR-8: Diagnostic Report Export
- Export Normalized JSON and Markdown Diagnostic Reports with secret-key redaction enabled by default, previewable and downloadable via Blob URL.

## 4. Non-Functional Requirements

- **Design:** OLED Dark Mode (`#0F172A` canvas, `#1B2336` cards, `#22C55E` accent), `IBM Plex Sans` + `JetBrains Mono`, centralized tokens only.
- **Responsiveness:** Zero horizontal overflow across `320px`, `375px`, `430px`, `768px`, `1024px`, `1440px`, `1920px`.
- **Accessibility:** WCAG 2.2 AA (keyboard nav, visible focus rings, ARIA roles, color + icon + text pairing, `prefers-reduced-motion`).
- **SEO & Deployment:** Static prerendered Vercel-ready Next.js `16.5.0` App Router with `sitemap.ts`, `robots.ts`, `manifest.ts`, `opengraph-image.tsx`, `twitter-image.tsx`, and CSP/security headers.

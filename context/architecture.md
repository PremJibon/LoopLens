# LoopLens — System Architecture

## High-Level Architecture

LoopLens is a **local-first Next.js 16.5.0 (App Router) + React 19.3.1 + TypeScript (strict)** application. All trace parsing, validation, normalization, analysis, replay, and report generation run **client-side in the browser**. Server-rendered routes are used strictly for static shell delivery, SEO metadata (`sitemap.ts`, `robots.ts`, `manifest.ts`, `opengraph-image.tsx`, `twitter-image.tsx`), and documentation/landing views.

## Trace Processing Pipeline

```text
Raw Input (File / Paste / Sample)
  │
  ▼  [1. Size & Depth Guard]  (src/lib/security/)
Format Detection              (src/lib/trace/formats/)
  │
  ▼
Safe Parsing (JSON / JSONL)   (src/lib/trace/parser.ts)
  │
  ▼
Schema Validation (Zod)       (src/lib/trace/validator.ts)
  │
  ▼
Normalization (Adapter)       (src/lib/trace/normalizer.ts)
  │
  ▼
Forensic Analysis             (src/lib/trace/analyzer/)
  ├── Loop Detection
  ├── Failure Analysis
  └── Metrics Computation
  │
  ▼
Visualization & Export        (src/components/trace/, src/lib/trace/exporters/)
```

## Initial Normalized Trace Model (`NormalizedTrace`)

- `id`: string (generated or source trace ID)
- `sourceFormat`: `'generic-json' | 'generic-jsonl'` (extensible via adapters)
- `importedAt`: ISO-8601 string
- `metadata`: `{ title?, agentName?, totalEvents, hasTimestamps, hasDurations, hasParentLinks }`
- `events`: `NormalizedEvent[]`
  - `id`: string (unique within trace; generated index-based fallback flagged if missing)
  - `index`: number (0-based sequence order in trace)
  - `type`: `'agent_start' | 'agent_end' | 'llm_call' | 'tool_call' | 'tool_result' | 'error' | 'retry' | 'thought' | 'other'`
  - `name`: string
  - `status`: `'success' | 'error' | 'pending' | 'unknown'`
  - `timestamp?`: string (ISO-8601, only if present and valid)
  - `timestampMs?`: number (parsed epoch ms, only if valid)
  - `durationMs?`: number (only if explicitly provided or reliably derivable)
  - `parentId?`: string
  - `input?`: unknown (sanitized JSON-safe value)
  - `output?`: unknown (sanitized JSON-safe value)
  - `error?`: `{ message: string; code?: string; details?: unknown }`
  - `rawIndex`: number

## Directory Structure

- `src/app/` — App Router pages, root layout, SEO metadata routes
- `src/components/ui/` — Design-system primitives
- `src/components/layout/` — App shell, navigation, responsive workspace layout
- `src/components/trace/` — Import, timeline, inspector, diagnostics, replay, metrics, export UI
- `src/lib/trace/` — Pure TypeScript trace pipeline (zero React dependencies)
- `src/lib/storage/` — IndexedDB / localStorage persistence for recent local traces
- `src/lib/security/` — Prototype pollution stripping, size/depth limits, redaction
- `src/styles/` — Centralized design tokens
- `tests/` — `unit/`, `integration/`, `e2e/`

## Key Architectural Decisions & Trade-offs

- **Local-first, zero-backend:** Eliminates server data exposure and hosting costs; trace size is bounded by browser memory (enforced via explicit file-size and event-count caps).
- **Custom SVG/HTML Virtualized Timeline vs. Heavy Graph Library:** A custom, keyboard-accessible, virtualized horizontal/vertical execution timeline built with React + Tailwind tokens avoids heavy canvas/D3/ReactFlow bundle overhead while giving full WCAG 2.2 AA and mobile responsiveness control. (Re-evaluated in Phase 3 if DAG view is needed.)
- **Persistence:** IndexedDB (with `localStorage` fallback for lightweight preferences) keeps large traces out of synchronous storage.

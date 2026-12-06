# LoopLens — Testing & Quality Assurance Strategy

## Tooling

- **Unit & Integration Tests:** `Vitest` + `@testing-library/react` + `jsdom` (installed in Phase 2)
- **End-to-End & Responsive Tests:** `Playwright` (installed in Phase 7)
- **Static Checks:** `npx tsc --noEmit` (strict TypeScript) and `npm run lint` (ESLint)

## Test Layers

1. **Unit Tests (`tests/unit/`):**
   - Trace parser & prototype-pollution sanitizer
   - File size & JSON depth guards
   - Format detection & Zod schema validation
   - Normalization adapters (missing fields, invalid timestamps, parent links)
   - Loop detection (confirmed loops vs. normal retries vs. insufficient evidence)
   - Failure analysis (missing parents, invalid timestamps, bottlenecks)
   - Metrics calculator (data-supported vs. insufficient data)
   - JSON & Markdown report exporters
2. **Integration Tests (`tests/integration/`):**
   - Full import -> normalize -> analyze -> render pipeline
   - Invalid import preserving prior valid trace
   - Timeline filtering & event selection updating ToolCallInspector
3. **End-to-End Tests (`tests/e2e/`):**
   - Journey 1–9: Open app -> Load sample trace -> Inspect timeline -> Select tool call -> Review failure -> Identify repeated pattern -> Replay events -> Export diagnostic report -> Import invalid data safely.
   - Responsive viewport checks (`320px`, `375px`, `430px`, `768px`, `1024px`, `1440px`, `1920px`) asserting zero horizontal overflow.
   - Keyboard navigation & accessibility checks.

> Rule: Never mark a test or phase as passing unless the command was executed after the final edit and all cases passed.

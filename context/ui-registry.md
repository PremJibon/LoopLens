# LoopLens — UI Component Registry

> Maintain this file via `/imprint` discipline whenever a reusable UI component is created or updated. No duplicate components for the same responsibility.

## Design-System Primitives (`src/components/ui/`)

| Component | Purpose | Implemented Variants & Key Props | Status |
|---|---|---|---|
| `Button` | Primary actions, toolbar controls, icon buttons | Variants: `primary`, `secondary`, `ghost`, `destructive`; Sizes: `sm`, `md`, `icon`; Props: `loading`, `leftIcon`, `rightIcon` | Implemented (Phase 1) |
| `Badge` | Status & event-type indicators (paired with icon + text) | Variants: `success`, `error`, `warning`, `info`, `neutral`; Props: `icon`, `children` | Implemented (Phase 1) |
| `Card` | Bento grid panels and diagnostic containers (`CardHeader`, `CardTitle`, `CardDescription`, `CardContent`, `CardFooter`) | Variants: `default`, `elevated`, `interactive` | Implemented (Phase 1) |
| `Dialog` | Accessible modal for trace import & export preview (Escape key, backdrop, glass surface) | Sizes: `sm`, `md`, `lg`; Props: `open`, `onClose`, `title`, `description`, `footer` | Implemented (Phase 1) |
| `Tabs` | View switching (`Tabs`, `TabPanel`) with arrow/Home/End/Enter keyboard navigation | Variants: `underline`, `pill`; Props: `items`, `value`, `onValueChange`, `ariaLabel`, `idPrefix` | Implemented (Phase 1) |
| `CodeBlock` | Formatted JSON/text viewer with Copy button, line/char truncation & Show more toggle | Variants: `compact`, `expanded`; Props: `code`, `language`, `label`, `maxLines`, `maxChars` | Implemented (Phase 1) |
| `EmptyState` | Actionable empty/error state with CTA slot | Variants: `empty`, `error`; Props: `title`, `description`, `icon`, `action` | Implemented (Phase 1) |

## Layout & Feature Components

| Component | Location | Purpose | Status |
|---|---|---|---|
| `AppShell` | `src/components/layout/AppShell.tsx` | Responsive header (logo, tagline, `headerActions`, `statusBadge`), skip link, `min-w-0` main workspace | Implemented (Phase 1) |
| `TraceImporter` | `src/components/trace/TraceImporter.tsx` | File dropzone (`.json`/`.jsonl`/`.txt`, `MAX_TRACE_BYTES`), paste box, `SAMPLE_TRACES` quick-load, inline error banner preserving active trace (`onImportSuccess`, `hasActiveTrace`) | Implemented (Phase 2) |
| `ExecutionTimeline` | `src/components/trace/ExecutionTimeline.tsx` | Filterable (search/status/type), keyboard-navigable (ArrowUp/Down/Home/End/Enter/Space) event timeline with evidence-only metadata & optional `diagnosticBadges` | Implemented (Phase 3) |
| `ToolCallInspector` | `src/components/trace/ToolCallInspector.tsx` | Selected `NormalizedEvent` details, clickable parent/child/sibling links, error details, `CodeBlock` input/output/metadata, explicit "Not recorded" for missing fields | Implemented (Phase 3) |
| `DiagnosticsPanel` | `src/components/trace/DiagnosticsPanel.tsx` | Loop detection & failure analysis findings with clickable `#index` evidence pills (`analysis`, `selectedEventId`, `onSelectEvent`) | Implemented (Phase 4) |
| `LoopLensWorkspace` | `src/components/trace/LoopLensWorkspace.tsx` | Main interactive forensic workspace connecting import, timeline, inspector, diagnostics, replay, metrics, and export | Implemented (Phases 1-6) |
| `ReplayControls` | `src/components/trace/ReplayControls.tsx` | Play/Pause/Step/Reset/Speed bar | Implemented (Phase 5/6) |
| `MetricsBento` | `src/components/trace/MetricsBento.tsx` | Evidence-backed trace metrics cards | Implemented (Phase 5/6) |
| `ExportDialog` | `src/components/trace/ExportDialog.tsx` | Normalized JSON & Markdown report export | Implemented (Phase 5/6) |

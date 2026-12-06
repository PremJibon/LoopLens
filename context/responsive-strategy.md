# LoopLens — Responsive Design Strategy

## Target Viewports

All primary workflows must be tested at:
- **Mobile:** `320px`, `375px`, `430px`
- **Tablet:** `768px`
- **Laptop / Desktop:** `1024px`, `1440px`, `1920px`

## Layout Adaptation (Mobile-First, No Desktop Shrinking)

- **Desktop (`>= 1024px`):** Split forensic workspace — top summary Bento bar, left/center filterable `ExecutionTimeline`, right-hand sticky `ToolCallInspector` / `DiagnosticsPanel` drawer, bottom/top `ReplayControls`.
- **Tablet (`768px – 1023px`):** Two-column Bento metrics, stacked Timeline + collapsible Inspector drawer (`Dialog` or bottom sheet) so timeline rows retain readable widths.
- **Mobile (`320px – 767px`):**
  - Single-column vertical layout with `Tabs` switching between **Timeline**, **Diagnostics**, and **Metrics**.
  - Selecting an event opens the `ToolCallInspector` in a full-height accessible slide-over/dialog with a clear Back/Close button.
  - Compact `ReplayControls` bar with `44x44px` minimum touch targets and `>= 8px` spacing.
  - Zero horizontal page overflow (`overflow-x: hidden` only as last resort; fix root flex/grid `min-w-0` and `break-words` on JSON/long tool names).
  - Respect `prefers-reduced-motion: reduce`.

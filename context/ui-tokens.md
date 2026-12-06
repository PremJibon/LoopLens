# LoopLens — Design Tokens

## Visual Direction

- **Primary Style:** **Neo-Brutalism** (raw HTML aesthetics, high-contrast ink `#000000` on warm paper `#FFFDF7`, thick `2px` black borders, hard unblurred offset shadows)
- **Supporting Layout:** Bento Grid (metrics, summaries, and diagnostic panels)

## Color Palette (Centralized CSS Custom Properties)

Defined centrally in `src/styles/tokens.css` and mapped to Tailwind CSS v4 `@theme inline` in `src/app/globals.css`. **Never hardcode hex values or raw Tailwind palette classes in components.**

| Token | Value | Role |
|---|---|---|
| `--color-background` | `#FFFDF7` | Primary warm paper app canvas |
| `--color-foreground` | `#000000` | Primary ink text |
| `--color-card` | `#FFFFFF` | Bento cards, panels, timeline track |
| `--color-card-foreground` | `#000000` | Card text |
| `--color-primary` | `#FFDE00` | Neo-Yellow header/brand highlight |
| `--color-on-primary` | `#000000` | Ink text on primary |
| `--color-secondary` | `#FFFFFF` | Secondary buttons, active tabs |
| `--color-on-secondary` | `#000000` | Ink text on secondary |
| `--color-muted` | `#EAEAE2` | Subtle backgrounds, code blocks, tab wells |
| `--color-muted-foreground` | `#3F3F46` | Secondary labels, timestamps (high contrast >= 9:1) |
| `--color-accent` | `#A3E635` | Acid Lime primary CTA, healthy/success run state |
| `--color-on-accent` | `#000000` | High-contrast ink on accent |
| `--color-warning` | `#FBBF24` | Vivid Amber possible loop, bottleneck, retry |
| `--color-on-warning` | `#000000` | Ink on warning |
| `--color-destructive` | `#FF5C5C` | Hot Coral failed operations, confirmed loop errors |
| `--color-on-destructive` | `#000000` | Ink on destructive |
| `--color-info` | `#22D3EE` | Electric Cyan LLM/tool call markers |
| `--color-border` | `#000000` | Thick `2px` black borders |
| `--color-ring` | `#000000` | Crisp keyboard focus ring |

## Typography

- **UI Sans:** System UI / Grotesk stack (`IBM Plex Sans`, system-ui, `-apple-system`, sans-serif), base `16px`, line-height `1.5`
- **Code / Trace / Timestamps:** `JetBrains Mono` / system `ui-monospace`, `tabular-nums` for durations and indices

## Spacing, Radius & Hard Offset Shadows

- **Spacing scale:** 4px base (`4, 8, 12, 16, 24, 32, 48, 64px`)
- **Radii:** `--radius-sm: 2px`, `--radius-md: 4px`, `--radius-lg: 4px`
- **Hard Offset Shadows:**
  - `--shadow-brutal-sm: 2px 2px 0px #000000`
  - `--shadow-brutal: 4px 4px 0px #000000`
  - `--shadow-brutal-lg: 6px 6px 0px #000000`
- **Motion:** Snappy `100ms–150ms` tactile press transitions; `prefers-reduced-motion: reduce` disables transforms/transitions.

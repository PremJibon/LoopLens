# LoopLens — Design Tokens

Researched with `ui-ux-pro-max` (`developer tool observability debugging analytics`).

## Visual Direction

- **Primary Style:** Minimalism + Dark Mode (OLED-friendly, eye-strain reduction for developer debugging)
- **Supporting Layout:** Bento Grid (for metrics, summaries, and diagnostic panels)
- **Limited Visual Treatment:** Subtle Glassmorphism (reserved strictly for floating inspectors/overlays/dialogs)

## Color Palette (Centralized CSS Custom Properties)

Defined centrally in `src/styles/tokens.css` and mapped to Tailwind CSS v4 `@theme` in `src/app/globals.css`. **Never hardcode hex values or raw Tailwind palette classes (e.g., `bg-slate-900`) in components.**

| Token | Value | Role |
|---|---|---|
| `--color-background` | `#0F172A` | Primary app canvas |
| `--color-foreground` | `#F8FAFC` | Primary text |
| `--color-card` | `#1B2336` | Bento cards, panels, timeline track |
| `--color-card-foreground` | `#F8FAFC` | Card text |
| `--color-primary` | `#1E293B` | Elevated surfaces, headers |
| `--color-on-primary` | `#FFFFFF` | Text on primary |
| `--color-secondary` | `#334155` | Secondary buttons, active tabs |
| `--color-on-secondary` | `#FFFFFF` | Text on secondary |
| `--color-muted` | `#272F42` | Subtle backgrounds, code blocks |
| `--color-muted-foreground` | `#94A3B8` | Secondary labels, timestamps |
| `--color-accent` | `#22C55E` | Primary CTA, healthy/success run state |
| `--color-on-accent` | `#0F172A` | High-contrast text on accent |
| `--color-warning` | `#F59E0B` | Possible loop, bottleneck, retry |
| `--color-on-warning` | `#0F172A` | Text on warning |
| `--color-destructive` | `#EF4444` | Failed operations, confirmed loop errors |
| `--color-on-destructive` | `#000000` | Text on destructive |
| `--color-info` | `#38BDF8` | LLM/tool call informational markers |
| `--color-border` | `#475569` | Hairline 1px borders |
| `--color-ring` | `#FFFFFF` | Keyboard focus ring |

## Typography

- **UI Sans:** `IBM Plex Sans` (via `next/font/google`), base `16px`, line-height `1.5`
- **Code / Trace / Timestamps:** `JetBrains Mono` (via `next/font/google`), `tabular-nums` for durations and indices
- **Minimum body size:** `14px` (`0.875rem`); compact metadata labels minimum `12px` (`0.75rem`)

## Spacing, Radius & Elevation

- **Spacing scale:** 4px base (`4, 8, 12, 16, 24, 32, 48, 64px`)
- **Radii:** `--radius-sm: 4px`, `--radius-md: 8px`, `--radius-lg: 12px`
- **Shadows / Glass:** Subtle `backdrop-filter: blur(12px)` with `rgba(27, 35, 54, 0.85)` only on floating overlays/modals.
- **Motion:** `150ms–200ms` ease-out transitions; `prefers-reduced-motion: reduce` disables non-essential transitions.

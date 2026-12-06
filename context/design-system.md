# LoopLens — Neo-Brutalist Design System

## 1. Visual Direction & Rationale

- **Primary Style:** **Neo-Brutalism** (inspired by Gumroad, Figma Config microsites, and indie developer tools)
- **Why Neo-Brutalism Fits LoopLens:**
  - AI agent debugging is a high-signal, developer-first forensic workflow. Raw, high-contrast typography, thick `2px` black borders, and hard unblurred offset shadows create immediate visual hierarchy between the timeline, inspector, and diagnostic findings without decorative blur or low-contrast gray-on-gray cards.
  - Sharp `2px–4px` corners, tactile button press states, and vivid semantic accents (`#FFDE00` Neo-Yellow, `#A3E635` Acid Lime, `#22D3EE` Electric Cyan, `#FF5C5C` Hot Coral) make loops, failures, and status badges impossible to miss.

## 2. Design Principles

1. **Raw Clarity Over Decoration:** No soft gradients, no blurred drop-shadows, no glassmorphism haze. Every surface is anchored by a `2px solid #000000` border and a hard offset shadow.
2. **Maximum Contrast (WCAG 2.2 AA+):** Pure ink `#000000` on warm paper `#FFFDF7` and `#FFFFFF` (> 18:1 contrast), paired with `#000000` ink on vivid semantic fills.
3. **Tactile Feedback:** Interactive buttons and cards shift slightly on hover and press (`translate(2px, 2px)` collapsing the offset shadow) so every click feels physical.
4. **Never Rely on Color Alone:** Every status badge (`success`, `error`, `warning`, `info`, `neutral`) pairs a vivid Neo-Brutalist fill with a `lucide-react` SVG icon and explicit text label.
5. **Centralized Tokens Only:** All colors, shadows, borders, and radii live in `src/styles/tokens.css` and `src/app/globals.css`. Components must never hardcode hex colors.

## 3. Core Surface & Shadow Tokens

| Token | Value | Usage |
|---|---|---|
| `--color-background` | `#FFFDF7` | Warm paper app canvas |
| `--color-card` | `#FFFFFF` | Bento cards, panels, timeline track |
| `--color-muted` | `#EAEAE2` | Code blocks, inactive tab wells, secondary strips |
| `--color-border` | `#000000` | Thick `2px` structural borders |
| `--color-accent` | `#A3E635` | Primary CTA, healthy/success state (`#000000` ink) |
| `--color-primary` | `#FFDE00` | Header brand accent / Neo-Yellow highlight (`#000000` ink) |
| `--color-info` | `#22D3EE` | Informational markers, LLM/Tool badges (`#000000` ink) |
| `--color-warning` | `#FBBF24` | Possible loop, bottleneck, retry (`#000000` ink) |
| `--color-destructive` | `#FF5C5C` | Failed ops, confirmed loop errors (`#000000` ink) |
| `--shadow-brutal-sm` | `2px 2px 0px #000000` | Badges, compact pills, inputs |
| `--shadow-brutal` | `4px 4px 0px #000000` | Cards, buttons, timeline items |
| `--shadow-brutal-lg` | `6px 6px 0px #000000` | Modals (`Dialog`) and hero panels |

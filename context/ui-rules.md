# LoopLens — UI & UX Rules

Derived from `ui-ux-pro-max`, `context/design-system.md` (Neo-Brutalism), and WCAG 2.2 AA guidelines.

## Core Principles

1. **Token Discipline:** Every color, font, radius, shadow, and spacing value must reference semantic tokens from `src/styles/tokens.css` / `globals.css`. Zero hardcoded hex codes in TSX/TS files.
2. **Neo-Brutalist Clarity:** Use thick `2px` black borders (`border-2 border-border`), sharp `2px–4px` corners, and hard unblurred offset shadows (`shadow-brutal`, `shadow-brutal-sm`). Avoid blurred drop-shadows, gradients, and glassmorphism.
3. **Never Rely on Color Alone:** Every status (`success`, `error`, `warning`, `pending`, `unknown`) must pair color with an explicit SVG icon (Lucide) and a text label/badge.
4. **No Emojis as UI Icons:** Use crisp SVG icons (`lucide-react`) with `aria-hidden="true"` when decorative, or `aria-label` when standalone.
5. **Accessibility (WCAG 2.2 AA):**
   - Text contrast >= 4.5:1 (3:1 for large text/UI components).
   - Visible keyboard focus ring (`--color-ring`) on all interactive controls (`outline-offset: 2px`).
   - Minimum touch target `44x44px` on mobile/touch controls with >= `8px` spacing.
   - Full keyboard navigation for timeline event selection (Up/Down/Left/Right, Enter/Space) and dialog Escape handling.
   - Respect `prefers-reduced-motion: reduce`.
6. **Large Payload Safety:** Never render unbounded JSON strings directly into the DOM without truncation, collapsible tree nodes, or virtualization. Provide a one-click Copy button.
7. **Explicit States:** Every view must handle Empty, Loading, Error, and Populated states cleanly without layout shift (`CLS < 0.1`).
8. **Component Reuse:** Before creating any new UI component, check `context/ui-registry.md`. Register every new reusable component there upon creation.

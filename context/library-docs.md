# LoopLens — Library & Skills Documentation

## Installed Core Dependencies (Phase 0)

| Package | Version | Purpose | Docs / Verification |
|---|---|---|---|
| `next` | `16.5.0` | App Router framework, static shell, SEO metadata routes | `node_modules/next/dist/docs/` |
| `react` / `react-dom` | `19.3.1` | UI runtime | React 19 conventions |
| `tailwindcss` | `4.3.3` | Utility-first styling with CSS `@theme` tokens | Tailwind v4 CSS-first config (`globals.css`) |
| `@tailwindcss/turbopack` | `4.3.3` | Turbopack CSS integration | Bundled with Next.js 16.5.0 |
| `typescript` | `^5` | Strict static typing | `tsconfig.json` (`strict: true`) |
| `eslint` / `eslint-config-next` | `^10` / `16.5.0` | Linting & Next.js rules | `eslint.config.mjs` |

## Planned Dependencies (To Be Installed Upon Phase Approval)

- **Phase 1:** `lucide-react` (SVG icon set — no emojis as icons)
- **Phase 2:** `zod` (runtime schema validation for untrusted trace inputs), `vitest` + `@vitejs/plugin-react` + `@testing-library/react` (unit & integration testing)
- **Phase 7/8:** `@playwright/test` (end-to-end user journey & responsive viewport testing)

> Rule: Before installing any new library, verify its latest stable version, read its official docs, check for security advisories, and record usage notes here.

## Installed Agent Skills (`.agents/skills/`)

All skills follow the `agentskills.io` `SKILL.md` standard and were inspected prior to installation:

| Source Repository | Installed Skills | Purpose in LoopLens |
|---|---|---|
| `jsmastery-pro/jsm-agent-skill` | `architect`, `imprint`, `recover`, `remember`, `review` | Engineering discipline, UI registry imprinting, structured review |
| `UnitOneAI/SecuritySkills` | `owasp-top-10-web`, `threat-modeling`, `secure-code-review`, `dependency-scanning`, `api-security`, `agent-security`, `agentic-top-10`, `prompt-injection`, `ai-data-privacy` | Threat modeling, untrusted input defense, dependency & web security |
| `nextlevelbuilder/ui-ux-pro-max-skill` | `ui-ux-pro-max`, `design-system`, `ui-styling` | Design tokens, OLED dark palette, typography, WCAG 2.2 AA rules |
| `vercel/next.js` (skills) | `next-performance`, `next-bundle-optimizer`, `next-dev-loop` | Bundle auditing & Next.js performance diagnostics (canary-only cache/PPR skills excluded as incompatible with stable local-first scope) |
| `every-app/open-seo` | `openseo-review-web-content` | Public page copy/SEO review (MCP/DataForSEO paid-API skills excluded) |

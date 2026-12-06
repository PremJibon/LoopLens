# LoopLens

**Find out where your AI agent went wrong.**

LoopLens is a **local-first AI Agent Run Forensics & Debugging Platform**. It analyzes recorded execution traces (`JSON` / `JSONL`) in your browser to visualize timelines, inspect tool calls, detect loops and retries with evidence, surface failures, replay recorded steps, compute supported metrics, and export diagnostic reports.

## Core Principles

- **Local-First & Zero-Backend (v1):** No backend, no database, no authentication, and no external API calls. Your trace payloads never leave your machine.
- **Analysis Only:** LoopLens only inspects recorded execution data — it never executes agents, imported code, or external tools.
- **Untrusted Input Posture:** All imported files and pasted traces are validated with strict size (`10 MB`), nesting depth, and prototype-pollution guards.
- **Evidence-First Diagnostics:** Never fabricates missing timestamps, durations, parent-child links, statuses, token counts, or costs.

## Key Capabilities

- **Trace Import & Normalization:** Upload `.json`/`.jsonl` files, paste raw traces, or load built-in sample traces with safe error recovery (invalid imports never overwrite an active valid trace).
- **Execution Timeline:** Filterable timeline displaying event types, names, timestamps, durations, statuses, parent-child relationships, tool calls, errors, and retries.
- **Tool Call Inspector:** Depth-safe, copyable JSON viewer for arguments, outputs, errors, and related events.
- **Loop Detection:** Evidence-based pattern detection distinguishing confirmed loops, possible loops, normal retries, and insufficient evidence.
- **Failure Analysis:** Surfaces failed operations, missing parent references, invalid timestamps, incomplete sequences, and bottlenecks.
- **Visual Replay:** Step-by-step playback (`Play`, `Pause`, `Next`, `Previous`, `Reset`, speed control) over recorded events.
- **Metrics & Export:** Evidence-backed metrics with explicit `"insufficient data"` explanations, plus normalized JSON and Markdown diagnostic report exports.

## Tech Stack

- **Framework:** Next.js `16.5.0` (App Router)
- **UI:** React `19.3.1`, Tailwind CSS `4.3.3`, `lucide-react`
- **Language & Validation:** TypeScript `5` (`strict: true`), Zod `4.6.7`
- **Testing:** Vitest `5.1.2`, `@testing-library/react`, `jsdom`

## Local Setup

```bash
npm install
cp .env.example .env.local   # Optional: only needed to customize NEXT_PUBLIC_SITE_URL
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Scripts & Verification

```bash
npm run dev          # Start local development server
npx tsc --noEmit     # Run strict TypeScript typechecking
npm run lint         # Run ESLint
npx vitest run       # Run Vitest unit/integration tests
npm run build        # Create production build
npm run start        # Start production server
```

## Security

See [SECURITY.md](./SECURITY.md) for LoopLens's local-first security posture, STRIDE threat model summary, and vulnerability reporting process.

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md) for development setup, coding standards, and pull request guidelines.

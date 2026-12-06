# LoopLens — Project Overview

## Identity

- **Product Name:** LoopLens
- **Tagline:** Find out where your AI agent went wrong.
- **Category:** AI Agent Observability, Execution Trace Analysis, and Debugging
- **Deployment Model:** Local-first developer web application (no backend, no database, no auth, no external API calls in v1)

## Problem Statement

AI agents frequently call tools repeatedly, enter infinite or near-infinite loops, fail silently, retry operations with identical arguments, or produce unexpected execution sequences. Developers debugging agentic workflows lack a focused, local-first forensic tool to inspect recorded execution traces without uploading sensitive trace payloads to third-party SaaS platforms.

## Core Product Principle

- LoopLens **only analyzes recorded execution data**.
- LoopLens **never executes agents**, runs imported code, or connects to external agents in v1.
- All imported data is treated as **untrusted input**.
- Evidence-first diagnostics: never fabricate missing timestamps, durations, parent-child relationships, statuses, token counts, or costs.

## Target Users

- AI engineers and agentic AI developers
- Full-stack and automation engineers building tool-calling agents
- Technical teams debugging multi-step AI workflows

## Core Capabilities (v1)

1. **Trace Import:** Upload JSON/JSONL, paste raw trace text, or load realistic sample traces with strict validation and safe error recovery (invalid imports never overwrite an active valid trace).
2. **Trace Normalization:** Multi-stage pipeline (`Raw input -> Format detection -> Parsing -> Validation -> Normalization -> Analysis -> Visualization`) with format-specific adapters (starting with Generic Agent Execution JSON/JSONL).
3. **Execution Timeline:** Filterable visual timeline showing event types, names, timestamps, durations, statuses, parent-child relationships, tool calls, errors, and retries.
4. **Tool Call Inspector:** Clean, copyable, depth-safe JSON viewer for arguments, outputs, errors, and related events.
5. **Loop Detection:** Evidence-based pattern detection distinguishing confirmed repeated patterns, possible loops, normal retries, and insufficient evidence.
6. **Failure Analysis:** Detection of failed operations, missing parent references, invalid timestamps, incomplete sequences, bottlenecks, and structural inconsistencies.
7. **Visual Replay:** Step-by-step playback (Play, Pause, Next, Previous, Reset, Speed) over recorded events without executing any code.
8. **Metrics:** Evidence-backed metrics (total events, tool calls, successes, failures, repetitions, recorded duration, distribution, retry count) with explicit "insufficient data" explanations when data is missing.
9. **Exportable Reports:** Normalized JSON and developer-friendly Markdown diagnostic reports.

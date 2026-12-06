# Security Policy

## Local-First Security Posture

LoopLens v1 is a **zero-backend, local-first** AI agent execution trace analyzer. All trace parsing, validation, normalization, loop detection, failure analysis, and report export run locally in your browser.

- **No trace uploads:** Imported traces are never sent to external servers, databases, or third-party APIs.
- **No code execution:** LoopLens only inspects recorded JSON/JSONL execution data. It never executes agents, imported code, or external tools.
- **Untrusted input by default:** Every uploaded file, pasted trace, and query/route input is treated as untrusted data.

## Threat Model Summary

| Threat | Mitigation |
|---|---|
| **XSS / Script Injection** | React safe text rendering only; `dangerouslySetInnerHTML`, `innerHTML`, `eval()`, and `new Function()` are prohibited. |
| **Prototype Pollution** | Dangerous keys (`__proto__`, `constructor`, `prototype`) are stripped recursively during JSON parsing and normalization. |
| **Denial of Service (OOM / Deep Nesting)** | File size caps (`10 MB`), JSON nesting depth limits, event count guards, and bounded UI payload rendering. |
| **Sensitive Data Exposure** | Trace payloads are not logged to the console in production; optional redaction is supported during report export. |
| **Unsafe Report Exports** | Untrusted strings are fenced/escaped in Markdown exports; JSON exports use `application/json` Blobs. |
| **Dependency Supply Chain** | Minimal dependency footprint, pinned lockfile (`package-lock.json`), and periodic `npm audit` checks. |

## Reporting a Vulnerability

If you discover a security vulnerability in LoopLens:

1. **Do not** open a public issue with exploit details or sensitive trace samples.
2. Report the issue privately to the repository maintainers via GitHub Security Advisories (or private maintainer contact if configured).
3. Include a clear description of the issue, reproduction steps, and the affected version or commit.

We will acknowledge receipt, investigate the impact, and coordinate a fix before public disclosure.

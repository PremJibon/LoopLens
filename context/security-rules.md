# LoopLens — Security Rules & Threat Model

Grounded in `UnitOneAI/SecuritySkills` (`owasp-top-10-web`, `threat-modeling`, `secure-code-review`, `dependency-scanning`, `prompt-injection`, `ai-data-privacy`).

## Core Security Posture

LoopLens treats **all imported trace files, pasted JSON/JSONL, and URL/query parameters as untrusted input**. LoopLens never executes imported code, never evaluates expressions, and never connects to external agents.

## STRIDE Threat Model (Local-First Client App)

| Threat | Attack Vector | Mitigation |
|---|---|---|
| **XSS / Script Injection** | Malicious `<script>` or HTML in tool arguments, error messages, or event names | React safe text rendering only; never use `dangerouslySetInnerHTML`, `innerHTML`, or `eval()` / `new Function()`. |
| **Prototype Pollution** | Imported JSON containing `__proto__`, `constructor`, or `prototype` keys | Strip dangerous keys recursively during parsing/normalization (`src/lib/security/`). |
| **Denial of Service (DoS / OOM)** | Huge files (>10 MB), deeply nested JSON (>64 levels), or 100k+ events | Enforce file-size cap (`10 MB`), JSON nesting depth limit, event count cap, and UI payload truncation/virtualization. |
| **Sensitive Data Exposure** | Traces containing API keys, bearer tokens, or PII exported or logged | Never log trace contents to console in production; provide optional secret-redaction pass during Markdown/JSON export. |
| **Supply Chain / Dependencies** | Vulnerable npm packages | Minimize dependencies; run `npm audit` in Phase 7 & CI; pin lockfile. |
| **Unsafe Export (CSV/HTML Injection)** | Malicious Markdown/HTML in exported reports | Escape/fence untrusted strings inside Markdown code blocks; export raw JSON with `application/json` Blob + `rel="noopener"`. |
| **Future AI Features (Out of Scope v1)** | Prompt injection from trace payloads if LLM summarization is added later | Any future AI integration requires explicit approval, strict prompt/data separation, and human-in-the-loop confirmation. |

## Security Headers (Phase 7/8 `next.config.ts`)

- `Content-Security-Policy`: Restrict `default-src 'self'`, `script-src 'self'`, `object-src 'none'`, `base-uri 'self'`, `frame-ancestors 'none'`.
- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy`: Disable unused camera/microphone/geolocation APIs.

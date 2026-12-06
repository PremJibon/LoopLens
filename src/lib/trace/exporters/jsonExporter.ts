import { redactSensitiveKeys } from '@/lib/security/sanitize';
import type { NormalizedTrace } from '../types';

export interface ExportJsonOptions {
  /** Whether to mask common sensitive keys (API keys, tokens, secrets). Defaults to true. */
  redactSecrets?: boolean;
  /** Whether to pretty-print JSON with 2-space indentation. Defaults to true. */
  pretty?: boolean;
}

/**
 * Serializes a NormalizedTrace to JSON, optionally redacting sensitive keys
 * such as API keys, bearer tokens, passwords, and secrets.
 */
export function exportNormalizedJson(
  trace: NormalizedTrace,
  options: ExportJsonOptions = {}
): string {
  const { redactSecrets = true, pretty = true } = options;
  const payload = redactSecrets ? redactSensitiveKeys(trace) : trace;
  return JSON.stringify(payload, null, pretty ? 2 : undefined);
}

import type { SourceFormat } from '../types';

/**
 * Detects whether a raw trace string is standard JSON (`generic-json`)
 * or newline-delimited JSON (`generic-jsonl`). Returns `null` if the
 * input is empty or does not look like JSON/JSONL.
 */
export function detectTraceFormat(raw: string): SourceFormat | null {
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return null;
  }

  if (trimmed.startsWith('[')) {
    return 'generic-json';
  }

  if (trimmed.startsWith('{')) {
    const nonEmptyLines = trimmed
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line.length > 0);

    if (nonEmptyLines.length <= 1) {
      return 'generic-json';
    }

    const firstLine = nonEmptyLines[0];
    if (firstLine.endsWith('}')) {
      try {
        const parsed: unknown = JSON.parse(firstLine);
        if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) {
          return 'generic-jsonl';
        }
      } catch {
        // First line is not a standalone JSON object; treat as multi-line JSON.
      }
    }

    return 'generic-json';
  }

  return null;
}

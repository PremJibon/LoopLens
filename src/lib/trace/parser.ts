import {
  MAX_EVENTS_COUNT,
  MAX_JSON_DEPTH,
  checkByteSize,
  sanitizeJsonValue,
} from '../security/sanitize';
import { detectTraceFormat } from './formats/detect';
import type { ImportResult, SourceFormat } from './types';

export interface ParsedTraceData {
  format: SourceFormat;
  data: unknown;
}

function getErrorMessage(err: unknown): string {
  return err instanceof Error ? err.message : 'Unknown parsing error';
}

function isDepthError(err: unknown): boolean {
  return err instanceof Error && err.message.includes('nesting depth');
}

/**
 * Safely parses raw JSON or JSONL trace input, enforcing byte-size,
 * event-count, and nesting-depth caps while stripping prototype-pollution keys.
 */
export function parseTraceInput(raw: string): ImportResult<ParsedTraceData> {
  const sizeCheck = checkByteSize(raw);
  if (!sizeCheck.ok) {
    return {
      ok: false,
      error: {
        code: 'SIZE_LIMIT_EXCEEDED',
        message: sizeCheck.error,
      },
    };
  }

  if (raw.trim().length === 0) {
    return {
      ok: false,
      error: {
        code: 'EMPTY_INPUT',
        message: 'Trace input is empty. Paste JSON/JSONL or upload a trace file.',
      },
    };
  }

  const format = detectTraceFormat(raw);
  if (format === null) {
    return {
      ok: false,
      error: {
        code: 'UNSUPPORTED_FORMAT',
        message:
          'Unsupported trace format. Input must be a JSON object, JSON array, or JSONL stream.',
      },
    };
  }

  if (format === 'generic-json') {
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch (err) {
      return {
        ok: false,
        error: {
          code: 'PARSE_ERROR',
          message: `Invalid JSON: ${getErrorMessage(err)}`,
        },
      };
    }

    try {
      const sanitized = sanitizeJsonValue(parsed, MAX_JSON_DEPTH);
      return {
        ok: true,
        data: { format, data: sanitized },
      };
    } catch (err) {
      return {
        ok: false,
        error: {
          code: isDepthError(err) ? 'DEPTH_LIMIT_EXCEEDED' : 'PARSE_ERROR',
          message: getErrorMessage(err),
        },
      };
    }
  }

  // generic-jsonl
  const lines = raw.split(/\r?\n/);
  const sanitizedRecords: unknown[] = [];

  for (let i = 0; i < lines.length; i++) {
    const lineNumber = i + 1;
    const trimmedLine = lines[i].trim();
    if (trimmedLine.length === 0) {
      continue;
    }

    if (sanitizedRecords.length >= MAX_EVENTS_COUNT) {
      return {
        ok: false,
        error: {
          code: 'EVENT_LIMIT_EXCEEDED',
          line: lineNumber,
          message: `Trace exceeds the maximum limit of ${MAX_EVENTS_COUNT.toLocaleString()} events.`,
        },
      };
    }

    let parsedLine: unknown;
    try {
      parsedLine = JSON.parse(trimmedLine);
    } catch (err) {
      return {
        ok: false,
        error: {
          code: 'PARSE_ERROR',
          line: lineNumber,
          message: `Invalid JSON on line ${lineNumber}: ${getErrorMessage(err)}`,
        },
      };
    }

    try {
      const sanitizedLine = sanitizeJsonValue(parsedLine, MAX_JSON_DEPTH);
      sanitizedRecords.push(sanitizedLine);
    } catch (err) {
      return {
        ok: false,
        error: {
          code: isDepthError(err) ? 'DEPTH_LIMIT_EXCEEDED' : 'PARSE_ERROR',
          line: lineNumber,
          message: `Line ${lineNumber}: ${getErrorMessage(err)}`,
        },
      };
    }
  }

  if (sanitizedRecords.length === 0) {
    return {
      ok: false,
      error: {
        code: 'EMPTY_INPUT',
        message: 'Trace input contains no events.',
      },
    };
  }

  return {
    ok: true,
    data: { format, data: sanitizedRecords },
  };
}

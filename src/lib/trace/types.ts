/**
 * Core domain types for LoopLens trace import, normalization, and analysis.
 * Zero React/DOM dependencies.
 */

export type EventType =
  | 'agent_start'
  | 'agent_end'
  | 'llm_call'
  | 'tool_call'
  | 'tool_result'
  | 'error'
  | 'retry'
  | 'thought'
  | 'other';

export type EventStatus = 'success' | 'error' | 'pending' | 'unknown';

export type SourceFormat = 'generic-json' | 'generic-jsonl';

export interface NormalizedEventError {
  message: string;
  code?: string;
  details?: unknown;
}

export interface NormalizedEvent {
  id: string;
  idGenerated?: boolean;
  index: number;
  type: EventType;
  name: string;
  status: EventStatus;
  timestamp?: string;
  timestampMs?: number;
  durationMs?: number;
  parentId?: string;
  input?: unknown;
  output?: unknown;
  error?: NormalizedEventError;
  metadata?: Record<string, unknown>;
  rawIndex: number;
}

export interface TraceMetadata {
  title?: string;
  agentName?: string;
  totalEvents: number;
  hasTimestamps: boolean;
  hasDurations: boolean;
  hasParentLinks: boolean;
}

export interface NormalizedTrace {
  id: string;
  sourceFormat: SourceFormat;
  importedAt: string;
  metadata: TraceMetadata;
  events: NormalizedEvent[];
}

export type TraceImportErrorCode =
  | 'EMPTY_INPUT'
  | 'SIZE_LIMIT_EXCEEDED'
  | 'EVENT_LIMIT_EXCEEDED'
  | 'DEPTH_LIMIT_EXCEEDED'
  | 'UNSUPPORTED_FORMAT'
  | 'PARSE_ERROR'
  | 'VALIDATION_ERROR';

export interface TraceImportError {
  code: TraceImportErrorCode;
  message: string;
  line?: number;
  details?: string[];
}

export type ImportResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: TraceImportError };

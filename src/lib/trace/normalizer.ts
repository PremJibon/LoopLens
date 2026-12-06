import { parseTraceInput } from './parser';
import type {
  EventStatus,
  EventType,
  ImportResult,
  NormalizedEvent,
  NormalizedEventError,
  NormalizedTrace,
} from './types';
import { type RawTraceEvent, validateTracePayload } from './validator';

const EVENT_TYPE_MAP: Record<string, EventType> = {
  agent_start: 'agent_start',
  start: 'agent_start',
  run_start: 'agent_start',
  agent_end: 'agent_end',
  end: 'agent_end',
  run_end: 'agent_end',
  llm_call: 'llm_call',
  llm: 'llm_call',
  model_call: 'llm_call',
  chat_completion: 'llm_call',
  tool_call: 'tool_call',
  tool: 'tool_call',
  function_call: 'tool_call',
  tool_result: 'tool_result',
  function_result: 'tool_result',
  error: 'error',
  exception: 'error',
  retry: 'retry',
  thought: 'thought',
  reasoning: 'thought',
  plan: 'thought',
  other: 'other',
};

const EVENT_STATUS_MAP: Record<string, EventStatus> = {
  success: 'success',
  succeeded: 'success',
  ok: 'success',
  completed: 'success',
  done: 'success',
  error: 'error',
  failed: 'error',
  failure: 'error',
  pending: 'pending',
  running: 'pending',
  in_progress: 'pending',
  unknown: 'unknown',
};

function normalizeEventType(rawType?: string): EventType {
  if (!rawType) {
    return 'other';
  }
  const normalized = rawType.trim().toLowerCase();
  return EVENT_TYPE_MAP[normalized] ?? 'other';
}

function normalizeEventStatus(rawStatus?: string): EventStatus {
  if (!rawStatus) {
    return 'unknown';
  }
  const normalized = rawStatus.trim().toLowerCase();
  return EVENT_STATUS_MAP[normalized] ?? 'unknown';
}

function parseTimestamp(
  rawTs: string | number | undefined
): { timestamp: string; timestampMs: number } | undefined {
  if (rawTs === undefined) {
    return undefined;
  }

  if (typeof rawTs === 'number') {
    if (!Number.isFinite(rawTs) || rawTs <= 0) {
      return undefined;
    }
    // Heuristic: values under 1e12 are Unix epoch seconds; >= 1e12 are milliseconds.
    const ms = rawTs < 1e12 ? rawTs * 1000 : rawTs;
    const date = new Date(ms);
    if (Number.isNaN(date.getTime())) {
      return undefined;
    }
    return {
      timestamp: date.toISOString(),
      timestampMs: ms,
    };
  }

  const trimmed = rawTs.trim();
  if (trimmed.length === 0) {
    return undefined;
  }

  const ms = Date.parse(trimmed);
  if (Number.isNaN(ms)) {
    return undefined;
  }

  return {
    timestamp: new Date(ms).toISOString(),
    timestampMs: ms,
  };
}

function normalizeEventError(
  rawError: RawTraceEvent['error']
): NormalizedEventError | undefined {
  if (rawError === undefined) {
    return undefined;
  }

  if (typeof rawError === 'string') {
    return { message: rawError };
  }

  return {
    message: rawError.message ?? 'Unknown error',
    ...(rawError.code !== undefined ? { code: String(rawError.code) } : {}),
    ...(rawError.details !== undefined ? { details: rawError.details } : {}),
  };
}

function createTraceId(): string {
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }
  return `trace-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function normalizeEvent(
  raw: RawTraceEvent,
  index: number,
  seenIds: Set<string>
): NormalizedEvent {
  const rawId = raw.id !== undefined ? String(raw.id).trim() : '';
  let id: string;
  let idGenerated = false;

  if (rawId.length > 0 && !seenIds.has(rawId)) {
    id = rawId;
  } else {
    id = rawId.length > 0 ? `${rawId}-${index}` : `evt-${index}`;
    idGenerated = true;
  }
  seenIds.add(id);

  const type = normalizeEventType(raw.type ?? raw.kind);
  const name =
    raw.name ??
    raw.tool ??
    raw.model ??
    raw.type ??
    raw.kind ??
    `Event ${index + 1}`;
  const status = normalizeEventStatus(raw.status);

  const parsedTs = parseTimestamp(raw.timestamp ?? raw.ts ?? raw.createdAt);
  const rawDuration = raw.durationMs ?? raw.duration_ms ?? raw.latencyMs;
  const durationMs =
    typeof rawDuration === 'number' && Number.isFinite(rawDuration) && rawDuration >= 0
      ? rawDuration
      : undefined;

  const rawParent = raw.parentId ?? raw.parent_id;
  const parentStr = rawParent !== undefined ? String(rawParent).trim() : '';
  const parentId = parentStr.length > 0 ? parentStr : undefined;

  const input = raw.input ?? raw.args ?? raw.arguments;
  const output = raw.output ?? raw.result;
  const error = normalizeEventError(raw.error);

  const event: NormalizedEvent = {
    id,
    ...(idGenerated ? { idGenerated: true } : {}),
    index,
    type,
    name,
    status,
    ...(parsedTs ? { timestamp: parsedTs.timestamp, timestampMs: parsedTs.timestampMs } : {}),
    ...(durationMs !== undefined ? { durationMs } : {}),
    ...(parentId !== undefined ? { parentId } : {}),
    ...(input !== undefined ? { input } : {}),
    ...(output !== undefined ? { output } : {}),
    ...(error !== undefined ? { error } : {}),
    ...(raw.metadata !== undefined ? { metadata: raw.metadata } : {}),
    rawIndex: index,
  };

  return event;
}

/**
 * Full trace import pipeline:
 * Raw input -> Size/Depth Guard -> Format Detection -> Safe Parsing -> Zod Validation -> Normalization.
 * Never fabricates missing timestamps, durations, parent links, or statuses.
 */
export function importTrace(
  raw: string,
  options?: { title?: string }
): ImportResult<NormalizedTrace> {
  const parsed = parseTraceInput(raw);
  if (!parsed.ok) {
    return parsed;
  }

  const validated = validateTracePayload(parsed.data.data);
  if (!validated.ok) {
    return validated;
  }

  const seenIds = new Set<string>();
  const events = validated.data.events.map((rawEvent, index) =>
    normalizeEvent(rawEvent, index, seenIds)
  );

  const title = options?.title ?? validated.data.title;
  const agentName = validated.data.agentName;

  const trace: NormalizedTrace = {
    id: validated.data.traceId ?? createTraceId(),
    sourceFormat: parsed.data.format,
    importedAt: new Date().toISOString(),
    metadata: {
      ...(title !== undefined ? { title } : {}),
      ...(agentName !== undefined ? { agentName } : {}),
      totalEvents: events.length,
      hasTimestamps: events.some((e) => e.timestampMs !== undefined),
      hasDurations: events.some((e) => e.durationMs !== undefined),
      hasParentLinks: events.some((e) => e.parentId !== undefined),
    },
    events,
  };

  return {
    ok: true,
    data: trace,
  };
}

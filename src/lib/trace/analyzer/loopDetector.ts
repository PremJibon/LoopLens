import type { NormalizedEvent, NormalizedTrace } from '../types';

export type LoopClassification =
  | 'confirmed_loop'
  | 'possible_loop'
  | 'normal_retry'
  | 'insufficient_evidence';

export interface LoopEvidence {
  eventIds: string[];
  eventIndices: number[];
  toolName?: string;
  count: number;
}

export interface LoopFinding {
  id: string;
  classification: LoopClassification;
  title: string;
  explanation: string;
  evidence: LoopEvidence;
  suggestedStep: string;
}

const VOLATILE_ARG_KEYS = new Set([
  'attempt',
  'retry',
  'retrycount',
  'retry_count',
  'delayms',
  'delay_ms',
  'timestamp',
  'requestid',
  'request_id',
  'nonce',
]);

/**
 * Deterministic JSON serialization with sorted object keys for argument comparison.
 */
function stableStringify(value: unknown): string {
  if (value === undefined) {
    return '__undefined__';
  }
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => stableStringify(item)).join(',')}]`;
  }
  const record = value as Record<string, unknown>;
  const keys = Object.keys(record).sort();
  const entries = keys.map(
    (key) => `${JSON.stringify(key)}:${stableStringify(record[key])}`
  );
  return `{${entries.join(',')}}`;
}

/**
 * Strips volatile retry/attempt metadata keys so retry calls with incrementing
 * attempt counters can be recognized as targeting the same logical operation.
 */
function stripVolatileKeys(value: unknown): unknown {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    return value;
  }
  const record = value as Record<string, unknown>;
  const cleaned: Record<string, unknown> = {};
  for (const key of Object.keys(record)) {
    if (!VOLATILE_ARG_KEYS.has(key.toLowerCase())) {
      cleaned[key] = record[key];
    }
  }
  return cleaned;
}

function areArgsIdentical(events: NormalizedEvent[]): boolean {
  if (events.length < 2) {
    return false;
  }
  const first = stableStringify(events[0].input);
  return events.every((event) => stableStringify(event.input) === first);
}

function areArgsBaseIdentical(events: NormalizedEvent[]): boolean {
  if (events.length < 2) {
    return false;
  }
  const first = stableStringify(stripVolatileKeys(events[0].input));
  return events.every(
    (event) => stableStringify(stripVolatileKeys(event.input)) === first
  );
}

function hasAnyDefinedInput(events: NormalizedEvent[]): boolean {
  return events.some((event) => event.input !== undefined);
}

function traceEndedInSuccess(trace: NormalizedTrace): boolean {
  const endEvents = trace.events.filter((e) => e.type === 'agent_end');
  if (endEvents.length === 0) {
    return false;
  }
  return endEvents[endEvents.length - 1].status === 'success';
}

function findAssociatedRetries(
  trace: NormalizedTrace,
  toolCalls: NormalizedEvent[]
): NormalizedEvent[] {
  if (toolCalls.length === 0) {
    return [];
  }
  const firstIndex = toolCalls[0].index;
  const lastIndex = toolCalls[toolCalls.length - 1].index;
  const toolCallIds = new Set(toolCalls.map((e) => e.id));

  return trace.events.filter(
    (event) =>
      event.type === 'retry' &&
      ((event.parentId !== undefined && toolCallIds.has(event.parentId)) ||
        (event.index > firstIndex && event.index < lastIndex))
  );
}

function analyzeToolCallGroup(
  toolName: string,
  calls: NormalizedEvent[],
  trace: NormalizedTrace
): LoopFinding | null {
  if (calls.length < 2) {
    return null;
  }

  const associatedRetries = findAssociatedRetries(trace, calls);
  const errorCalls = calls.filter((c) => c.status === 'error');
  const lastCall = calls[calls.length - 1];
  const recovered =
    errorCalls.length > 0 &&
    lastCall.status === 'success' &&
    (associatedRetries.length > 0 || traceEndedInSuccess(trace));

  // Transient failures that recover cleanly via retries are normal retries, not loops.
  if (recovered) {
    const combinedEvents = [...calls, ...associatedRetries].sort(
      (a, b) => a.index - b.index
    );
    return {
      id: `loop-retry-${toolName}-${calls[0].index}`,
      classification: 'normal_retry',
      title: `Recovered retry sequence on ${toolName}`,
      explanation: `${toolName} failed ${errorCalls.length} time(s) with ${associatedRetries.length} explicit retry event(s) before succeeding on event #${lastCall.index}.`,
      evidence: {
        eventIds: combinedEvents.map((e) => e.id),
        eventIndices: combinedEvents.map((e) => e.index),
        toolName,
        count: calls.length,
      },
      suggestedStep:
        'No loop action required. Optionally monitor upstream rate limits or transient error frequency.',
    };
  }

  const identicalArgs = areArgsIdentical(calls);
  const baseIdenticalArgs = areArgsBaseIdentical(calls);
  const definedInputs = hasAnyDefinedInput(calls);
  const allUnknownStatus = calls.every((c) => c.status === 'unknown');

  // If we only have 2 calls and lack both input payloads and status outcomes, evidence is insufficient.
  if (calls.length === 2 && !definedInputs && allUnknownStatus) {
    return {
      id: `loop-insufficient-${toolName}-${calls[0].index}`,
      classification: 'insufficient_evidence',
      title: `Repeated ${toolName} calls lack argument/status evidence`,
      explanation: `${toolName} was called ${calls.length} times, but input arguments and status values are missing or unknown.`,
      evidence: {
        eventIds: calls.map((c) => c.id),
        eventIndices: calls.map((c) => c.index),
        toolName,
        count: calls.length,
      },
      suggestedStep:
        'Include tool input arguments and execution status in trace logs to confirm whether this is a loop.',
    };
  }

  // Confirmed loop: >= 3 tool calls with identical (or retry-volatile-identical) arguments without recovery
  if (calls.length >= 3 && (identicalArgs || baseIdenticalArgs)) {
    return {
      id: `loop-confirmed-${toolName}-${calls[0].index}`,
      classification: 'confirmed_loop',
      title: `Repeated identical calls to ${toolName} (${calls.length}x)`,
      explanation: `${toolName} was invoked ${calls.length} times with ${
        identicalArgs ? 'identical' : 'equivalent'
      } arguments without converging or recovering.`,
      evidence: {
        eventIds: calls.map((c) => c.id),
        eventIndices: calls.map((c) => c.index),
        toolName,
        count: calls.length,
      },
      suggestedStep: `Inspect the tool output after #${calls[0].index} and add a stop condition, argument variation check, or max-retry guard for ${toolName}.`,
    };
  }

  // Repeated consecutive failures on the same tool (>= 3 errors without recovery)
  if (errorCalls.length >= 3 && lastCall.status === 'error') {
    return {
      id: `loop-fail-${toolName}-${calls[0].index}`,
      classification: 'confirmed_loop',
      title: `Repeated failing calls to ${toolName} (${errorCalls.length} errors)`,
      explanation: `${toolName} failed ${errorCalls.length} times across ${calls.length} invocations without recovering.`,
      evidence: {
        eventIds: calls.map((c) => c.id),
        eventIndices: calls.map((c) => c.index),
        toolName,
        count: calls.length,
      },
      suggestedStep: `Check the error payload on #${errorCalls[0].index} and add circuit-breaking or fallback handling for ${toolName}.`,
    };
  }

  // 2 identical calls without recovery, or >= 3 calls with varying arguments
  if (
    (calls.length === 2 && identicalArgs && definedInputs) ||
    calls.length >= 3
  ) {
    return {
      id: `loop-possible-${toolName}-${calls[0].index}`,
      classification: 'possible_loop',
      title: `Repeated calls to ${toolName} (${calls.length}x)`,
      explanation: identicalArgs
        ? `${toolName} was called twice with identical arguments.`
        : `${toolName} was called ${calls.length} times with varying arguments, which may indicate a retry or pagination loop.`,
      evidence: {
        eventIds: calls.map((c) => c.id),
        eventIndices: calls.map((c) => c.index),
        toolName,
        count: calls.length,
      },
      suggestedStep: `Verify whether each call to ${toolName} made forward progress or returned redundant results.`,
    };
  }

  return null;
}

/**
 * Detects consecutive failures on non-tool operations (e.g., repeated failing LLM calls).
 */
function detectConsecutiveOperationFailures(
  trace: NormalizedTrace
): LoopFinding[] {
  const findings: LoopFinding[] = [];
  let run: NormalizedEvent[] = [];

  const flushRun = () => {
    if (run.length >= 3) {
      const first = run[0];
      findings.push({
        id: `loop-consec-fail-${first.type}-${first.name}-${first.index}`,
        classification: 'confirmed_loop',
        title: `Consecutive failures on ${first.name} (${run.length}x)`,
        explanation: `Operation ${first.name} (${first.type}) failed ${run.length} times in a row without succeeding.`,
        evidence: {
          eventIds: run.map((e) => e.id),
          eventIndices: run.map((e) => e.index),
          count: run.length,
        },
        suggestedStep: `Inspect the error details starting at #${first.index} and add a retry limit or fallback.`,
      });
    }
    run = [];
  };

  for (const event of trace.events) {
    if (event.type === 'tool_call') {
      flushRun();
      continue;
    }
    if (event.status === 'error') {
      if (
        run.length === 0 ||
        (run[0].type === event.type && run[0].name === event.name)
      ) {
        run.push(event);
      } else {
        flushRun();
        run.push(event);
      }
    } else if (event.type !== 'retry' && event.type !== 'thought') {
      flushRun();
    }
  }
  flushRun();

  return findings;
}

/**
 * Detects standalone explicit retry sequences not already attached to a tool_call group.
 */
function detectStandaloneRetries(
  trace: NormalizedTrace,
  coveredEventIds: Set<string>
): LoopFinding[] {
  const uncoveredRetries = trace.events.filter(
    (e) => e.type === 'retry' && !coveredEventIds.has(e.id)
  );
  if (uncoveredRetries.length === 0) {
    return [];
  }

  const endedInSuccess = traceEndedInSuccess(trace);
  if (uncoveredRetries.length >= 3 && !endedInSuccess) {
    return [
      {
        id: `loop-retry-storm-${uncoveredRetries[0].index}`,
        classification: 'possible_loop',
        title: `Unresolved retry sequence (${uncoveredRetries.length} retries)`,
        explanation: `Found ${uncoveredRetries.length} retry events without a confirmed successful recovery.`,
        evidence: {
          eventIds: uncoveredRetries.map((e) => e.id),
          eventIndices: uncoveredRetries.map((e) => e.index),
          count: uncoveredRetries.length,
        },
        suggestedStep:
          'Verify whether the retried operation eventually succeeded or hit a max-retry boundary.',
      },
    ];
  }

  if (!endedInSuccess) {
    return [
      {
        id: `loop-retry-insufficient-${uncoveredRetries[0].index}`,
        classification: 'insufficient_evidence',
        title: `Retry event(s) without linked operation outcome`,
        explanation: `Found ${uncoveredRetries.length} retry event(s), but the associated operation and final outcome are not linked in the trace.`,
        evidence: {
          eventIds: uncoveredRetries.map((e) => e.id),
          eventIndices: uncoveredRetries.map((e) => e.index),
          count: uncoveredRetries.length,
        },
        suggestedStep:
          'Link retry events to their target operation via parentId to confirm recovery or loop behavior.',
      },
    ];
  }

  return [];
}

/**
 * Runs pure loop & retry detection over a NormalizedTrace.
 */
export function detectLoops(trace: NormalizedTrace): LoopFinding[] {
  const findings: LoopFinding[] = [];
  const toolGroups = new Map<string, NormalizedEvent[]>();

  for (const event of trace.events) {
    if (event.type === 'tool_call') {
      const group = toolGroups.get(event.name);
      if (group) {
        group.push(event);
      } else {
        toolGroups.set(event.name, [event]);
      }
    }
  }

  const coveredEventIds = new Set<string>();

  for (const [toolName, calls] of toolGroups.entries()) {
    const finding = analyzeToolCallGroup(toolName, calls, trace);
    if (finding) {
      findings.push(finding);
      for (const id of finding.evidence.eventIds) {
        coveredEventIds.add(id);
      }
    }
  }

  findings.push(...detectConsecutiveOperationFailures(trace));
  findings.push(...detectStandaloneRetries(trace, coveredEventIds));

  return findings;
}

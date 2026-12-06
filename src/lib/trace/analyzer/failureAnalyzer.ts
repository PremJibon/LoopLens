import type { NormalizedEvent, NormalizedTrace } from '../types';

export type FailureCategory =
  | 'failed_operation'
  | 'missing_parent'
  | 'timestamp_order'
  | 'incomplete_sequence'
  | 'bottleneck';

export type FailureSeverity = 'error' | 'warning';

export interface FailureEvidence {
  eventIds: string[];
  eventIndices: number[];
  count: number;
}

export interface FailureFinding {
  id: string;
  category: FailureCategory;
  severity: FailureSeverity;
  title: string;
  explanation: string;
  evidence: FailureEvidence;
  suggestedStep: string;
}

const BOTTLENECK_MIN_TIMED_EVENTS = 3;
const BOTTLENECK_MIN_DURATION_MS = 1000;
const BOTTLENECK_MEDIAN_MULTIPLIER = 3;

function computeMedian(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 0) {
    return (sorted[mid - 1] + sorted[mid]) / 2;
  }
  return sorted[mid];
}

function detectFailedOperations(trace: NormalizedTrace): FailureFinding[] {
  const findings: FailureFinding[] = [];

  for (const event of trace.events) {
    if (event.status === 'error' || event.type === 'error') {
      const errorDetail = event.error?.message
        ? `: ${event.error.message}`
        : '';
      const codeSuffix = event.error?.code ? ` (${event.error.code})` : '';

      findings.push({
        id: `fail-op-${event.index}`,
        category: 'failed_operation',
        severity: 'error',
        title: `Failed ${event.type}: ${event.name}${codeSuffix}`,
        explanation: `Event #${event.index} (${event.name}) recorded an error${errorDetail}.`,
        evidence: {
          eventIds: [event.id],
          eventIndices: [event.index],
          count: 1,
        },
        suggestedStep: `Inspect the error payload and input arguments on event #${event.index}.`,
      });
    }
  }

  return findings;
}

function detectMissingParents(trace: NormalizedTrace): FailureFinding[] {
  const findings: FailureFinding[] = [];
  const knownIds = new Set(trace.events.map((e) => e.id));

  for (const event of trace.events) {
    if (event.parentId !== undefined && !knownIds.has(event.parentId)) {
      findings.push({
        id: `fail-parent-${event.index}`,
        category: 'missing_parent',
        severity: 'warning',
        title: `Missing parent reference on ${event.name}`,
        explanation: `Event #${event.index} references parentId "${event.parentId}", which does not exist in this trace.`,
        evidence: {
          eventIds: [event.id],
          eventIndices: [event.index],
          count: 1,
        },
        suggestedStep:
          'Verify whether the trace was truncated or if the parent event was omitted during export.',
      });
    }
  }

  return findings;
}

function detectTimestampAnomalies(trace: NormalizedTrace): FailureFinding[] {
  const findings: FailureFinding[] = [];
  let prevTimedEvent: NormalizedEvent | null = null;

  for (const event of trace.events) {
    if (event.timestamp !== undefined && event.timestampMs === undefined) {
      findings.push({
        id: `fail-ts-invalid-${event.index}`,
        category: 'timestamp_order',
        severity: 'warning',
        title: `Invalid timestamp on ${event.name}`,
        explanation: `Event #${event.index} has an unparseable timestamp ("${event.timestamp}").`,
        evidence: {
          eventIds: [event.id],
          eventIndices: [event.index],
          count: 1,
        },
        suggestedStep:
          'Ensure trace emitters serialize timestamps in valid ISO-8601 format.',
      });
      continue;
    }

    if (event.timestampMs !== undefined) {
      if (
        prevTimedEvent !== null &&
        prevTimedEvent.timestampMs !== undefined &&
        event.timestampMs < prevTimedEvent.timestampMs
      ) {
        const deltaMs = prevTimedEvent.timestampMs - event.timestampMs;
        findings.push({
          id: `fail-ts-order-${prevTimedEvent.index}-${event.index}`,
          category: 'timestamp_order',
          severity: 'warning',
          title: `Out-of-order timestamp at #${event.index}`,
          explanation: `Event #${event.index} (${event.name}) timestamp is ${deltaMs}ms earlier than preceding event #${prevTimedEvent.index} (${prevTimedEvent.name}).`,
          evidence: {
            eventIds: [prevTimedEvent.id, event.id],
            eventIndices: [prevTimedEvent.index, event.index],
            count: 2,
          },
          suggestedStep:
            'Check for clock skew across workers or async events logged out of execution order.',
        });
      }
      prevTimedEvent = event;
    }
  }

  return findings;
}

function detectIncompleteSequences(trace: NormalizedTrace): FailureFinding[] {
  const findings: FailureFinding[] = [];

  // 1. agent_start without agent_end
  const agentStarts = trace.events.filter((e) => e.type === 'agent_start');
  const agentEnds = trace.events.filter((e) => e.type === 'agent_end');

  if (agentStarts.length > agentEnds.length) {
    const unmatchedStarts = agentStarts.slice(agentEnds.length);
    findings.push({
      id: `fail-incomplete-agent-${unmatchedStarts[0].index}`,
      category: 'incomplete_sequence',
      severity: 'warning',
      title: 'Incomplete agent run (missing agent_end)',
      explanation: `Found ${agentStarts.length} agent_start event(s) but only ${agentEnds.length} agent_end event(s). The trace may have crashed or been truncated.`,
      evidence: {
        eventIds: unmatchedStarts.map((e) => e.id),
        eventIndices: unmatchedStarts.map((e) => e.index),
        count: unmatchedStarts.length,
      },
      suggestedStep:
        'Check the final events in the timeline for unhandled exceptions, timeouts, or log truncation.',
    });
  }

  // 2. tool_call without matching tool_result (only when trace uses tool_result)
  const toolResults = trace.events.filter((e) => e.type === 'tool_result');
  if (toolResults.length > 0) {
    const matchedResultIds = new Set<string>();
    const toolCalls = trace.events.filter((e) => e.type === 'tool_call');

    for (const call of toolCalls) {
      // Prefer explicit parentId match
      const byParent = toolResults.find(
        (res) => !matchedResultIds.has(res.id) && res.parentId === call.id
      );
      if (byParent) {
        matchedResultIds.add(byParent.id);
        continue;
      }

      // Fallback: next unmatched tool_result with matching name after the call
      const byName = toolResults.find(
        (res) =>
          !matchedResultIds.has(res.id) &&
          res.index > call.index &&
          res.name === call.name
      );
      if (byName) {
        matchedResultIds.add(byName.id);
        continue;
      }

      findings.push({
        id: `fail-incomplete-tool-${call.index}`,
        category: 'incomplete_sequence',
        severity: 'warning',
        title: `Unmatched tool_call: ${call.name}`,
        explanation: `Tool call #${call.index} (${call.name}) has no matching tool_result event in a trace that records tool_result events.`,
        evidence: {
          eventIds: [call.id],
          eventIndices: [call.index],
          count: 1,
        },
        suggestedStep: `Inspect events following #${call.index} to see if ${call.name} timed out or aborted before returning.`,
      });
    }
  }

  return findings;
}

function detectBottlenecks(trace: NormalizedTrace): FailureFinding[] {
  // Exclude agent_end because it typically represents total run wall-clock duration, not a single step.
  const timedEvents = trace.events.filter(
    (e): e is NormalizedEvent & { durationMs: number } =>
      e.type !== 'agent_end' &&
      typeof e.durationMs === 'number' &&
      Number.isFinite(e.durationMs) &&
      e.durationMs >= 0
  );

  if (timedEvents.length < BOTTLENECK_MIN_TIMED_EVENTS) {
    return [];
  }

  const medianMs = computeMedian(timedEvents.map((e) => e.durationMs));
  const thresholdMs = Math.max(
    BOTTLENECK_MIN_DURATION_MS,
    medianMs * BOTTLENECK_MEDIAN_MULTIPLIER
  );

  const findings: FailureFinding[] = [];
  for (const event of timedEvents) {
    if (event.durationMs >= thresholdMs) {
      const ratioText =
        medianMs > 0
          ? `${(event.durationMs / medianMs).toFixed(1)}x the median (${Math.round(medianMs)}ms)`
          : `above ${BOTTLENECK_MIN_DURATION_MS}ms`;

      findings.push({
        id: `fail-bottleneck-${event.index}`,
        category: 'bottleneck',
        severity: 'warning',
        title: `Latency bottleneck on ${event.name} (${event.durationMs}ms)`,
        explanation: `Event #${event.index} (${event.name}) took ${event.durationMs}ms, which is ${ratioText}.`,
        evidence: {
          eventIds: [event.id],
          eventIndices: [event.index],
          count: 1,
        },
        suggestedStep: `Profile ${event.name} at #${event.index} or consider caching, streaming, or parallelizing this step.`,
      });
    }
  }

  return findings;
}

/**
 * Runs pure failure, structural integrity, and bottleneck analysis over a NormalizedTrace.
 */
export function analyzeFailures(trace: NormalizedTrace): FailureFinding[] {
  return [
    ...detectFailedOperations(trace),
    ...detectMissingParents(trace),
    ...detectTimestampAnomalies(trace),
    ...detectIncompleteSequences(trace),
    ...detectBottlenecks(trace),
  ];
}

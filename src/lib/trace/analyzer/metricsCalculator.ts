import type { EventType, NormalizedTrace } from '../types';
import type { TraceAnalysisResult } from './index';

export interface EventDistributionItem {
  type: EventType;
  count: number;
  percentage: number;
}

export interface TraceMetrics {
  totalEvents: number;
  toolCalls: number;
  llmCalls: number;
  successfulOps: number;
  failedOps: number;
  unknownOps: number;
  /** Unique events participating in detected loop or retry sequences. */
  repeatedOps: number;
  /** Explicit retry events recorded in the trace. */
  retryCount: number;
  /**
   * Total recorded duration in milliseconds, derived strictly from >= 2 valid
   * timestamps or explicit event durations. Null when source data is insufficient.
   */
  recordedDurationMs: number | null;
  eventDistribution: EventDistributionItem[];
  insufficientDataReasons: string[];
}

/**
 * Computes strictly evidence-backed metrics from a NormalizedTrace and its
 * TraceAnalysisResult. Never fabricates token usage, API costs, or missing times.
 */
export function calculateTraceMetrics(
  trace: NormalizedTrace,
  analysis: TraceAnalysisResult
): TraceMetrics {
  const { events } = trace;
  const totalEvents = events.length;

  let toolCalls = 0;
  let llmCalls = 0;
  let successfulOps = 0;
  let failedOps = 0;
  let unknownOps = 0;
  let retryCount = 0;

  const typeCounts = new Map<EventType, number>();
  const validTimestamps: number[] = [];
  const explicitDurations: number[] = [];

  for (const event of events) {
    if (event.type === 'tool_call') {
      toolCalls += 1;
    } else if (event.type === 'llm_call') {
      llmCalls += 1;
    } else if (event.type === 'retry') {
      retryCount += 1;
    }

    if (event.status === 'success') {
      successfulOps += 1;
    } else if (event.status === 'error') {
      failedOps += 1;
    } else if (event.status === 'unknown') {
      unknownOps += 1;
    }

    typeCounts.set(event.type, (typeCounts.get(event.type) ?? 0) + 1);

    if (
      typeof event.timestampMs === 'number' &&
      Number.isFinite(event.timestampMs)
    ) {
      validTimestamps.push(event.timestampMs);
    }

    if (
      typeof event.durationMs === 'number' &&
      Number.isFinite(event.durationMs) &&
      event.durationMs >= 0
    ) {
      explicitDurations.push(event.durationMs);
    }
  }

  const repeatedEventIds = new Set<string>();
  for (const loop of analysis.loops) {
    for (const eventId of loop.evidence.eventIds) {
      repeatedEventIds.add(eventId);
    }
  }
  const repeatedOps = repeatedEventIds.size;

  const insufficientDataReasons: string[] = [];

  let recordedDurationMs: number | null = null;
  if (validTimestamps.length >= 2) {
    let minTs = validTimestamps[0];
    let maxTs = validTimestamps[0];
    for (let i = 1; i < validTimestamps.length; i += 1) {
      if (validTimestamps[i] < minTs) minTs = validTimestamps[i];
      if (validTimestamps[i] > maxTs) maxTs = validTimestamps[i];
    }
    recordedDurationMs = Math.max(0, maxTs - minTs);
  } else if (explicitDurations.length > 0) {
    recordedDurationMs = explicitDurations.reduce((sum, d) => sum + d, 0);
  } else if (totalEvents === 0) {
    insufficientDataReasons.push(
      'Duration unavailable: trace contains no recorded events.'
    );
  } else if (validTimestamps.length === 1) {
    insufficientDataReasons.push(
      'Duration unavailable: only 1 valid timestamp recorded and no explicit event durations.'
    );
  } else {
    insufficientDataReasons.push(
      'Duration unavailable: trace has fewer than 2 valid timestamps and no explicit event durations.'
    );
  }

  if (totalEvents > 0) {
    if (validTimestamps.length === 0) {
      insufficientDataReasons.push(
        'Timestamps missing: no events include valid ISO-8601 timestamps.'
      );
    } else if (validTimestamps.length < totalEvents) {
      const missingCount = totalEvents - validTimestamps.length;
      insufficientDataReasons.push(
        `Partial timestamps: ${missingCount} of ${totalEvents} event(s) are missing valid timestamps.`
      );
    }

    if (unknownOps > 0) {
      insufficientDataReasons.push(
        `Unresolved statuses: ${unknownOps} event(s) have an unknown status.`
      );
    }

    if (!trace.metadata.hasParentLinks && totalEvents > 1) {
      insufficientDataReasons.push(
        'Parent links missing: causal hierarchy cannot be reconstructed from source events.'
      );
    }
  }

  const eventDistribution: EventDistributionItem[] = Array.from(
    typeCounts.entries()
  )
    .map(([type, count]) => ({
      type,
      count,
      percentage:
        totalEvents > 0 ? Math.round((count / totalEvents) * 1000) / 10 : 0,
    }))
    .sort((a, b) => {
      if (b.count !== a.count) return b.count - a.count;
      return a.type.localeCompare(b.type);
    });

  return {
    totalEvents,
    toolCalls,
    llmCalls,
    successfulOps,
    failedOps,
    unknownOps,
    repeatedOps,
    retryCount,
    recordedDurationMs,
    eventDistribution,
    insufficientDataReasons,
  };
}

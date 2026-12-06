import { describe, expect, it } from 'vitest';
import {
  analyzeFailures,
  analyzeTrace,
  detectLoops,
} from '@/lib/trace/analyzer';
import { importTrace } from '@/lib/trace/normalizer';
import { SAMPLE_TRACES } from '@/lib/trace/samples';
import type { NormalizedEvent, NormalizedTrace } from '@/lib/trace/types';

function loadSample(id: (typeof SAMPLE_TRACES)[number]['id']): NormalizedTrace {
  const sample = SAMPLE_TRACES.find((s) => s.id === id);
  if (!sample) {
    throw new Error(`Missing sample trace: ${id}`);
  }
  const result = importTrace(sample.raw);
  if (!result.ok) {
    throw new Error(`Failed to import sample ${id}: ${result.error.message}`);
  }
  return result.data;
}

function makeTrace(events: Partial<NormalizedEvent>[]): NormalizedTrace {
  const normalized: NormalizedEvent[] = events.map((partial, index) => ({
    id: partial.id ?? `evt-${index}`,
    index,
    type: partial.type ?? 'other',
    name: partial.name ?? `step-${index}`,
    status: partial.status ?? 'success',
    rawIndex: index,
    ...partial,
  }));

  return {
    id: 'synthetic-trace',
    sourceFormat: 'generic-json',
    importedAt: '2026-12-06T12:00:00.000Z',
    metadata: {
      totalEvents: normalized.length,
      hasTimestamps: normalized.some((e) => e.timestampMs !== undefined),
      hasDurations: normalized.some((e) => e.durationMs !== undefined),
      hasParentLinks: normalized.some((e) => e.parentId !== undefined),
    },
    events: normalized,
  };
}

describe('Diagnostics Analyzer — Sample Traces', () => {
  it('detects confirmed_loop with exact event indices on infinite-tool-loop', () => {
    const trace = loadSample('infinite-tool-loop');
    const result = analyzeTrace(trace);

    const confirmed = result.loops.filter(
      (l) => l.classification === 'confirmed_loop'
    );
    expect(confirmed).toHaveLength(1);
    expect(confirmed[0].evidence.toolName).toBe('search_database');
    expect(confirmed[0].evidence.eventIndices).toEqual([3, 6, 9, 12]);
    expect(confirmed[0].evidence.eventIds).toEqual([
      'evt-3',
      'evt-6',
      'evt-9',
      'evt-12',
    ]);
    expect(confirmed[0].evidence.count).toBe(4);
    expect(result.summary.overallStatus).toBe('critical');
  });

  it('classifies retry-storm-recovery as normal_retry with zero confirmed_loop false positives', () => {
    const trace = loadSample('retry-storm-recovery');
    const result = analyzeTrace(trace);

    const confirmed = result.loops.filter(
      (l) => l.classification === 'confirmed_loop'
    );
    const possible = result.loops.filter(
      (l) => l.classification === 'possible_loop'
    );
    const normalRetries = result.loops.filter(
      (l) => l.classification === 'normal_retry'
    );

    expect(confirmed).toHaveLength(0);
    expect(possible).toHaveLength(0);
    expect(normalRetries).toHaveLength(1);
    expect(normalRetries[0].evidence.toolName).toBe('fetch_stripe_invoice');
    expect(normalRetries[0].evidence.eventIndices).toEqual([1, 2, 3, 4, 5]);
  });

  it('reports zero loop findings and zero failure findings on healthy-multi-agent', () => {
    const trace = loadSample('healthy-multi-agent');
    const result = analyzeTrace(trace);

    expect(result.loops).toHaveLength(0);
    expect(result.failures).toHaveLength(0);
    expect(result.summary.overallStatus).toBe('healthy');
  });
});

describe('Diagnostics Analyzer — Synthetic Edge Cases', () => {
  it('detects missing parent references', () => {
    const trace = makeTrace([
      { id: 'e0', type: 'agent_start', name: 'agent' },
      {
        id: 'e1',
        type: 'tool_call',
        name: 'fetch_user',
        parentId: 'non-existent-parent',
      },
      { id: 'e2', type: 'agent_end', name: 'agent', parentId: 'e0' },
    ]);

    const failures = analyzeFailures(trace);
    const missingParent = failures.filter((f) => f.category === 'missing_parent');
    expect(missingParent).toHaveLength(1);
    expect(missingParent[0].evidence.eventIds).toEqual(['e1']);
    expect(missingParent[0].evidence.eventIndices).toEqual([1]);
  });

  it('detects out-of-order timestamps', () => {
    const trace = makeTrace([
      {
        id: 'e0',
        type: 'agent_start',
        name: 'agent',
        timestamp: '2026-12-06T12:00:05.000Z',
        timestampMs: Date.parse('2026-12-06T12:00:05.000Z'),
      },
      {
        id: 'e1',
        type: 'tool_call',
        name: 'lookup',
        timestamp: '2026-12-06T12:00:02.000Z',
        timestampMs: Date.parse('2026-12-06T12:00:02.000Z'),
      },
      {
        id: 'e2',
        type: 'agent_end',
        name: 'agent',
        timestamp: '2026-12-06T12:00:06.000Z',
        timestampMs: Date.parse('2026-12-06T12:00:06.000Z'),
      },
    ]);

    const failures = analyzeFailures(trace);
    const tsIssues = failures.filter((f) => f.category === 'timestamp_order');
    expect(tsIssues).toHaveLength(1);
    expect(tsIssues[0].evidence.eventIds).toEqual(['e0', 'e1']);
    expect(tsIssues[0].evidence.eventIndices).toEqual([0, 1]);
  });

  it('detects incomplete agent_start without agent_end', () => {
    const trace = makeTrace([
      { id: 'e0', type: 'agent_start', name: 'agent' },
      { id: 'e1', type: 'thought', name: 'thinking' },
    ]);

    const failures = analyzeFailures(trace);
    const incomplete = failures.filter(
      (f) => f.category === 'incomplete_sequence'
    );
    expect(incomplete).toHaveLength(1);
    expect(incomplete[0].evidence.eventIds).toEqual(['e0']);
    expect(incomplete[0].evidence.eventIndices).toEqual([0]);
  });

  it('detects unmatched tool_call when trace uses tool_result', () => {
    const trace = makeTrace([
      { id: 'e0', type: 'agent_start', name: 'agent' },
      { id: 'e1', type: 'tool_call', name: 'query_a' },
      { id: 'e2', type: 'tool_result', name: 'query_a', parentId: 'e1' },
      { id: 'e3', type: 'tool_call', name: 'query_b' },
      { id: 'e4', type: 'agent_end', name: 'agent' },
    ]);

    const failures = analyzeFailures(trace);
    const incomplete = failures.filter(
      (f) => f.category === 'incomplete_sequence'
    );
    expect(incomplete).toHaveLength(1);
    expect(incomplete[0].evidence.eventIds).toEqual(['e3']);
    expect(incomplete[0].evidence.eventIndices).toEqual([3]);
  });

  it('detects latency bottlenecks (>= 3x median and >= 1000ms with >= 3 timed events)', () => {
    const trace = makeTrace([
      { id: 'e0', type: 'agent_start', name: 'agent', durationMs: 50 },
      { id: 'e1', type: 'tool_call', name: 'fast_call_1', durationMs: 100 },
      { id: 'e2', type: 'tool_call', name: 'fast_call_2', durationMs: 120 },
      { id: 'e3', type: 'llm_call', name: 'slow_llm', durationMs: 2400 },
      { id: 'e4', type: 'agent_end', name: 'agent', durationMs: 2670 },
    ]);

    const failures = analyzeFailures(trace);
    const bottlenecks = failures.filter((f) => f.category === 'bottleneck');
    expect(bottlenecks).toHaveLength(1);
    expect(bottlenecks[0].evidence.eventIds).toEqual(['e3']);
    expect(bottlenecks[0].evidence.eventIndices).toEqual([3]);
  });

  it('classifies repeated calls lacking input and status as insufficient_evidence', () => {
    const trace = makeTrace([
      { id: 'e0', type: 'tool_call', name: 'opaque_tool', status: 'unknown' },
      { id: 'e1', type: 'tool_call', name: 'opaque_tool', status: 'unknown' },
    ]);

    const loops = detectLoops(trace);
    expect(loops).toHaveLength(1);
    expect(loops[0].classification).toBe('insufficient_evidence');
    expect(loops[0].evidence.eventIndices).toEqual([0, 1]);
  });

  it('classifies repeated tool calls with varying arguments as possible_loop', () => {
    const trace = makeTrace([
      {
        id: 'e0',
        type: 'tool_call',
        name: 'paginate_items',
        status: 'success',
        input: { page: 1 },
      },
      {
        id: 'e1',
        type: 'tool_call',
        name: 'paginate_items',
        status: 'success',
        input: { page: 2 },
      },
      {
        id: 'e2',
        type: 'tool_call',
        name: 'paginate_items',
        status: 'success',
        input: { page: 3 },
      },
    ]);

    const loops = detectLoops(trace);
    expect(loops).toHaveLength(1);
    expect(loops[0].classification).toBe('possible_loop');
    expect(loops[0].evidence.eventIndices).toEqual([0, 1, 2]);
  });

  it('detects consecutive non-tool operation failures as confirmed_loop', () => {
    const trace = makeTrace([
      { id: 'e0', type: 'llm_call', name: 'gpt-4o', status: 'error' },
      { id: 'e1', type: 'llm_call', name: 'gpt-4o', status: 'error' },
      { id: 'e2', type: 'llm_call', name: 'gpt-4o', status: 'error' },
    ]);

    const loops = detectLoops(trace);
    expect(loops).toHaveLength(1);
    expect(loops[0].classification).toBe('confirmed_loop');
    expect(loops[0].evidence.eventIndices).toEqual([0, 1, 2]);
  });
});

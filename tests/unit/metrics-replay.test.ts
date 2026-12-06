import React, { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { MetricsBento } from '@/components/trace/MetricsBento';
import { ReplayControls } from '@/components/trace/ReplayControls';
import { analyzeTrace, calculateTraceMetrics } from '@/lib/trace/analyzer';
import { importTrace } from '@/lib/trace/normalizer';
import { SAMPLE_TRACES } from '@/lib/trace/samples';
import type { NormalizedEvent, NormalizedTrace } from '@/lib/trace/types';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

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
    id: 'synthetic-metrics-trace',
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

function ReplayTestHarness({ events }: { events: NormalizedEvent[] }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  return React.createElement(ReplayControls, {
    events,
    currentIndex,
    onStepChange: setCurrentIndex,
  });
}

describe('calculateTraceMetrics', () => {
  it('computes accurate counts and duration for infinite-tool-loop sample', () => {
    const trace = loadSample('infinite-tool-loop');
    const analysis = analyzeTrace(trace);
    const metrics = calculateTraceMetrics(trace, analysis);

    expect(metrics.totalEvents).toBe(15);
    expect(metrics.toolCalls).toBe(4);
    expect(metrics.llmCalls).toBe(4);
    expect(metrics.successfulOps).toBe(13);
    expect(metrics.failedOps).toBe(2);
    expect(metrics.unknownOps).toBe(0);
    expect(metrics.repeatedOps).toBe(4);
    expect(metrics.retryCount).toBe(0);
    expect(metrics.recordedDurationMs).toBe(3370);
    expect(metrics.insufficientDataReasons).toEqual([]);

    const totalDistributed = metrics.eventDistribution.reduce(
      (sum, item) => sum + item.count,
      0
    );
    expect(totalDistributed).toBe(15);
  });

  it('computes retryCount and repeatedOps for retry-storm-recovery sample', () => {
    const trace = loadSample('retry-storm-recovery');
    const analysis = analyzeTrace(trace);
    const metrics = calculateTraceMetrics(trace, analysis);

    expect(metrics.retryCount).toBe(2);
    expect(metrics.repeatedOps).toBe(5);
    expect(metrics.recordedDurationMs).not.toBeNull();
    expect(metrics.recordedDurationMs).toBeGreaterThan(0);
  });

  it('computes healthy-multi-agent sample with zero failures or loops', () => {
    const trace = loadSample('healthy-multi-agent');
    const analysis = analyzeTrace(trace);
    const metrics = calculateTraceMetrics(trace, analysis);

    expect(metrics.failedOps).toBe(0);
    expect(metrics.repeatedOps).toBe(0);
    expect(metrics.retryCount).toBe(0);
    expect(metrics.recordedDurationMs).not.toBeNull();
    expect(metrics.insufficientDataReasons).toEqual([]);
  });

  it('returns recordedDurationMs === null and explicit insufficientDataReasons when timestamps and durations are missing', () => {
    const trace = makeTrace([
      { type: 'agent_start', name: 'start', status: 'success' },
      { type: 'tool_call', name: 'lookup', status: 'unknown' },
      { type: 'agent_end', name: 'end', status: 'success' },
    ]);
    const analysis = analyzeTrace(trace);
    const metrics = calculateTraceMetrics(trace, analysis);

    expect(metrics.recordedDurationMs).toBeNull();
    expect(metrics.unknownOps).toBe(1);
    expect(metrics.insufficientDataReasons.length).toBeGreaterThanOrEqual(3);
    expect(
      metrics.insufficientDataReasons.some((r) => r.includes('Duration unavailable'))
    ).toBe(true);
    expect(
      metrics.insufficientDataReasons.some((r) => r.includes('Timestamps missing'))
    ).toBe(true);
    expect(
      metrics.insufficientDataReasons.some((r) => r.includes('Unresolved statuses'))
    ).toBe(true);
  });
});

describe('MetricsBento', () => {
  it('renders Insufficient Source Data notice when insufficientDataReasons is non-empty', () => {
    const trace = makeTrace([
      { type: 'tool_call', name: 'search', status: 'unknown' },
      { type: 'tool_result', name: 'search', status: 'success' },
    ]);
    const analysis = analyzeTrace(trace);
    const metrics = calculateTraceMetrics(trace, analysis);

    render(React.createElement(MetricsBento, { metrics }));

    expect(screen.getByText('Insufficient Source Data')).toBeInTheDocument();
    expect(screen.getByText('Not recorded')).toBeInTheDocument();
    expect(screen.getByText('Event Distribution')).toBeInTheDocument();
  });
});

describe('ReplayControls', () => {
  const sampleEvents: NormalizedEvent[] = [
    {
      id: 'e-0',
      index: 0,
      type: 'agent_start',
      name: 'planner',
      status: 'success',
      rawIndex: 0,
    },
    {
      id: 'e-1',
      index: 1,
      type: 'tool_call',
      name: 'fetch_docs',
      status: 'success',
      rawIndex: 1,
    },
    {
      id: 'e-2',
      index: 2,
      type: 'agent_end',
      name: 'planner',
      status: 'success',
      rawIndex: 2,
    },
  ];

  it('supports Next, Previous, and Reset controls', () => {
    render(React.createElement(ReplayTestHarness, { events: sampleEvents }));

    expect(screen.getByText('Step 1 of 3')).toBeInTheDocument();
    expect(screen.getByLabelText('Previous step')).toBeDisabled();

    fireEvent.click(screen.getByLabelText('Next step'));
    expect(screen.getByText('Step 2 of 3')).toBeInTheDocument();

    fireEvent.click(screen.getByLabelText('Next step'));
    expect(screen.getByText('Step 3 of 3')).toBeInTheDocument();
    expect(screen.getByLabelText('Next step')).toBeDisabled();

    fireEvent.click(screen.getByLabelText('Previous step'));
    expect(screen.getByText('Step 2 of 3')).toBeInTheDocument();

    fireEvent.click(screen.getByLabelText('Reset replay'));
    expect(screen.getByText('Step 1 of 3')).toBeInTheDocument();
  });

  it('supports Play, Pause, and playback speed selection', () => {
    vi.useFakeTimers();
    render(React.createElement(ReplayTestHarness, { events: sampleEvents }));

    const speedSelect = screen.getByLabelText('Playback speed');
    fireEvent.change(speedSelect, { target: { value: '2' } });
    expect((speedSelect as HTMLSelectElement).value).toBe('2');

    // Play at 2x (500ms per step)
    fireEvent.click(screen.getByLabelText('Play replay'));
    expect(screen.getByLabelText('Pause replay')).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(screen.getByText('Step 2 of 3')).toBeInTheDocument();

    // Pause before reaching the end
    fireEvent.click(screen.getByLabelText('Pause replay'));
    expect(screen.getByLabelText('Play replay')).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(screen.getByText('Step 2 of 3')).toBeInTheDocument();
  });
});

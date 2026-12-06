import { describe, expect, it } from 'vitest';
import { analyzeTrace } from '@/lib/trace/analyzer';
import {
  exportMarkdownReport,
  exportNormalizedJson,
  type TraceMetrics,
} from '@/lib/trace/exporters';
import type { NormalizedEvent, NormalizedTrace } from '@/lib/trace/types';

function makeTrace(
  events: Partial<NormalizedEvent>[],
  overrides: Partial<NormalizedTrace> = {}
): NormalizedTrace {
  const normalizedEvents: NormalizedEvent[] = events.map((partial, index) => ({
    id: partial.id ?? `evt-${index}`,
    index,
    type: partial.type ?? 'tool_call',
    name: partial.name ?? `tool-${index}`,
    status: partial.status ?? 'success',
    rawIndex: index,
    ...partial,
  }));

  return {
    id: overrides.id ?? 'trace-export-test',
    sourceFormat: overrides.sourceFormat ?? 'generic-json',
    importedAt: overrides.importedAt ?? '2026-12-06T12:00:00.000Z',
    metadata: overrides.metadata ?? {
      title: 'Test Agent Run',
      agentName: 'research-agent',
      totalEvents: normalizedEvents.length,
      hasTimestamps: normalizedEvents.some((e) => e.timestampMs !== undefined),
      hasDurations: normalizedEvents.some((e) => e.durationMs !== undefined),
      hasParentLinks: normalizedEvents.some((e) => e.parentId !== undefined),
    },
    events: normalizedEvents,
  };
}

function makeMetrics(
  trace: NormalizedTrace,
  overrides: Partial<TraceMetrics> = {}
): TraceMetrics {
  const successfulOps = trace.events.filter(
    (e) => e.status === 'success'
  ).length;
  const failedOps = trace.events.filter((e) => e.status === 'error').length;
  const unknownOps = trace.events.filter(
    (e) => e.status === 'unknown' || e.status === 'pending'
  ).length;
  const toolCalls = trace.events.filter((e) => e.type === 'tool_call').length;
  const llmCalls = trace.events.filter((e) => e.type === 'llm_call').length;
  const retryCount = trace.events.filter((e) => e.type === 'retry').length;

  return {
    totalEvents: trace.events.length,
    recordedDurationMs: null,
    successfulOps,
    failedOps,
    unknownOps,
    toolCalls,
    llmCalls,
    repeatedOps: 0,
    retryCount,
    eventDistribution: [],
    insufficientDataReasons: [
      'No duration or timestamp span recorded in trace.',
      'Token counts and cost fields are not recorded in NormalizedTrace.',
    ],
    ...overrides,
  };
}

describe('exportNormalizedJson', () => {
  it('redacts sensitive keys by default while preserving trace structure', () => {
    const trace = makeTrace([
      {
        id: 'evt-secret',
        type: 'tool_call',
        name: 'fetch_user',
        status: 'success',
        input: {
          apiKey: 'sk-live-12345',
          nested: {
            authorization: 'Bearer secret-jwt',
            safeField: 'visible-value',
          },
        },
        metadata: {
          access_token: 'tok-999',
          password: 'hunter2',
        },
      },
    ]);

    const json = exportNormalizedJson(trace);
    const parsed = JSON.parse(json) as NormalizedTrace;

    expect(parsed.id).toBe('trace-export-test');
    expect(parsed.events).toHaveLength(1);
    expect(parsed.events[0].input).toEqual({
      apiKey: '[REDACTED]',
      nested: {
        authorization: '[REDACTED]',
        safeField: 'visible-value',
      },
    });
    expect(parsed.events[0].metadata).toEqual({
      access_token: '[REDACTED]',
      password: '[REDACTED]',
    });
    expect(json).not.toContain('sk-live-12345');
    expect(json).not.toContain('secret-jwt');
    expect(json).not.toContain('tok-999');
    expect(json).not.toContain('hunter2');
  });

  it('preserves sensitive keys when redactSecrets is false', () => {
    const trace = makeTrace([
      {
        id: 'evt-raw',
        input: { api_key: 'sk-raw-abc', token: 'tok-raw-xyz' },
      },
    ]);

    const json = exportNormalizedJson(trace, { redactSecrets: false });
    const parsed = JSON.parse(json) as NormalizedTrace;

    expect(parsed.events[0].input).toEqual({
      api_key: 'sk-raw-abc',
      token: 'tok-raw-xyz',
    });
  });

  it('supports compact JSON output when pretty is false', () => {
    const trace = makeTrace([{ id: 'evt-compact', name: 'ping' }]);
    const compact = exportNormalizedJson(trace, { pretty: false });
    expect(compact).not.toContain('\n');
    expect(JSON.parse(compact)).toMatchObject({ id: 'trace-export-test' });
  });
});

describe('exportMarkdownReport', () => {
  it('includes all required diagnostic sections, evidence references, and unsupported metric notes', () => {
    const trace = makeTrace([
      {
        id: 'evt-start',
        type: 'agent_start',
        name: 'agent_init',
        status: 'success',
      },
      {
        id: 'evt-loop-1',
        type: 'tool_call',
        name: 'search_docs',
        status: 'error',
        input: { query: 'timeout', apiKey: 'sk-secret-value' },
        error: {
          message: 'Upstream 504 timeout',
          code: 'ETIMEDOUT',
          details: { bearer: 'secret-bearer' },
        },
      },
      {
        id: 'evt-loop-2',
        type: 'tool_call',
        name: 'search_docs',
        status: 'error',
        input: { query: 'timeout', apiKey: 'sk-secret-value' },
        error: { message: 'Upstream 504 timeout', code: 'ETIMEDOUT' },
      },
      {
        id: 'evt-loop-3',
        type: 'tool_call',
        name: 'search_docs',
        status: 'error',
        input: { query: 'timeout', apiKey: 'sk-secret-value' },
        error: { message: 'Upstream 504 timeout', code: 'ETIMEDOUT' },
      },
    ]);

    const analysis = analyzeTrace(trace);
    const metrics = makeMetrics(trace, { repeatedOps: 3 });
    const report = exportMarkdownReport(trace, analysis, metrics);

    expect(report).toContain('# LoopLens Diagnostic Report');
    expect(report).toContain('## 1. Trace Summary');
    expect(report).toContain('## 2. Metrics');
    expect(report).toContain('Unsupported');
    expect(report).toContain('Token Usage / Cost');
    expect(report).toContain('## 3. Important / Failed Events');
    expect(report).toContain('## 4. Detected Loop & Retry Patterns');
    expect(report).toContain('## 5. Failure & Integrity Findings');
    expect(report).toContain('## 6. Supporting Evidence');
    expect(report).toContain('## 7. Suggested Investigation Steps');

    // Evidence indices and IDs
    expect(report).toContain('#1');
    expect(report).toContain('#2');
    expect(report).toContain('#3');
    expect(report).toContain('evt-loop-1');
    expect(report).toContain('evt-loop-2');
    expect(report).toContain('evt-loop-3');

    // Secret redaction enabled by default
    expect(report).toContain('[REDACTED]');
    expect(report).not.toContain('sk-secret-value');
    expect(report).not.toContain('secret-bearer');
  });

  it('safely fences untrusted event names, error messages, and payloads against HTML/Markdown injection', () => {
    const trace = makeTrace(
      [
        {
          id: 'evt-xss',
          type: 'tool_call',
          name: 'bad|tool\n# Fake Heading <script>alert(1)</script>',
          status: 'error',
          input: {
            payload: 'breakout ```\n<script>alert("xss")</script>\n``` end',
          },
          error: {
            message: '<img src=x onerror=alert(1)> | [click](javascript:alert(1))',
            details: '```markdown\n## Injected\n```',
          },
        },
      ],
      {
        id: 'trace-xss',
        sourceFormat: 'generic-json',
        importedAt: '2026-12-06T12:00:00.000Z',
        metadata: {
          title: '<script>evil()</script> | Title',
          agentName: 'agent\n## Injected',
          totalEvents: 1,
          hasTimestamps: false,
          hasDurations: false,
          hasParentLinks: false,
        },
      }
    );

    const analysis = analyzeTrace(trace);
    const metrics = makeMetrics(trace);
    const report = exportMarkdownReport(trace, analysis, metrics);

    // Raw unescaped <script> or <img tags must not appear outside escaped/fenced contexts
    expect(report).not.toContain('<img src=x onerror=alert(1)>');
    expect(report).toContain('&lt;img src=x onerror=alert(1)&gt;');
    expect(report).toContain('&lt;script&gt;evil()&lt;/script&gt;');
    // Triple backticks inside error.details should force a 4-backtick fence
    expect(report).toContain('````json');
    // Newline in agentName is collapsed so it stays on its bullet line
    expect(report).toContain('- **Agent Name:** agent ## Injected');
  });

  it('handles healthy traces with zero anomalies cleanly', () => {
    const trace = makeTrace([
      {
        id: 'evt-0',
        type: 'agent_start',
        name: 'start',
        status: 'success',
        durationMs: 12,
      },
      {
        id: 'evt-1',
        type: 'agent_end',
        name: 'end',
        status: 'success',
        durationMs: 8,
      },
    ]);

    const analysis = analyzeTrace(trace);
    const metrics = makeMetrics(trace, { recordedDurationMs: 20 });
    const report = exportMarkdownReport(trace, analysis, metrics);

    expect(report).toContain('No loop or retry patterns detected.');
    expect(report).toContain(
      'No failure or structural integrity findings detected.'
    );
    expect(report).toContain('20 ms');
  });
});

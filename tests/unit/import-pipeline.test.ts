import { describe, expect, it } from 'vitest';
import {
  MAX_JSON_DEPTH,
  MAX_TRACE_BYTES,
  checkByteSize,
  redactSensitiveKeys,
  sanitizeJsonValue,
} from '@/lib/security/sanitize';
import { detectTraceFormat } from '@/lib/trace/formats/detect';
import { importTrace } from '@/lib/trace/normalizer';
import { SAMPLE_TRACES } from '@/lib/trace/samples';

describe('Security & Sanitization', () => {
  it('enforces MAX_TRACE_BYTES on strings and Files', () => {
    const okResult = checkByteSize('{"events":[]}');
    expect(okResult.ok).toBe(true);

    const oversized = 'a'.repeat(MAX_TRACE_BYTES + 1);
    const failResult = checkByteSize(oversized);
    expect(failResult.ok).toBe(false);
    if (!failResult.ok) {
      expect(failResult.error).toContain('10 MB');
    }

    const oversizedFile = new File(['x'], 'big.json', { type: 'application/json' });
    Object.defineProperty(oversizedFile, 'size', { value: MAX_TRACE_BYTES + 10 });
    const fileFail = checkByteSize(oversizedFile);
    expect(fileFail.ok).toBe(false);
  });

  it('strips __proto__, constructor, and prototype keys recursively', () => {
    const maliciousJson =
      '{"__proto__":{"polluted":true},"constructor":{"bad":1},"prototype":{"evil":2},"nested":{"__proto__":{"x":1},"safe":"ok"}}';
    const parsed: unknown = JSON.parse(maliciousJson);
    const sanitized = sanitizeJsonValue(parsed) as Record<string, unknown>;

    expect(Object.prototype.hasOwnProperty.call(sanitized, '__proto__')).toBe(false);
    expect(Object.prototype.hasOwnProperty.call(sanitized, 'constructor')).toBe(false);
    expect(Object.prototype.hasOwnProperty.call(sanitized, 'prototype')).toBe(false);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();

    const nested = sanitized.nested as Record<string, unknown>;
    expect(Object.prototype.hasOwnProperty.call(nested, '__proto__')).toBe(false);
    expect(nested.safe).toBe('ok');
  });

  it('rejects JSON exceeding MAX_JSON_DEPTH', () => {
    let deep: Record<string, unknown> = { leaf: true };
    for (let i = 0; i < MAX_JSON_DEPTH + 2; i++) {
      deep = { child: deep };
    }

    expect(() => sanitizeJsonValue(deep, MAX_JSON_DEPTH)).toThrow(/nesting depth/i);
  });

  it('redacts sensitive keys while preserving non-secret token metrics', () => {
    const payload = {
      apiKey: 'sk-live-12345',
      api_key: 'sk-test-67890',
      authorization: 'Bearer secret-jwt',
      password: 'hunter2',
      client_secret: 'shhh',
      total_tokens: 1420,
      nested: {
        token: 'abc',
        bearer: 'xyz',
        prompt_tokens: 500,
      },
    };

    const redacted = redactSensitiveKeys(payload) as Record<string, unknown>;
    expect(redacted.apiKey).toBe('[REDACTED]');
    expect(redacted.api_key).toBe('[REDACTED]');
    expect(redacted.authorization).toBe('[REDACTED]');
    expect(redacted.password).toBe('[REDACTED]');
    expect(redacted.client_secret).toBe('[REDACTED]');
    expect(redacted.total_tokens).toBe(1420);

    const nested = redacted.nested as Record<string, unknown>;
    expect(nested.token).toBe('[REDACTED]');
    expect(nested.bearer).toBe('[REDACTED]');
    expect(nested.prompt_tokens).toBe(500);
  });
});

describe('Format Detection', () => {
  it('detects JSON object, JSON array, and JSONL streams', () => {
    expect(detectTraceFormat('{"events":[]}')).toBe('generic-json');
    expect(detectTraceFormat('[\n  {"type":"agent_start"}\n]')).toBe('generic-json');
    expect(
      detectTraceFormat('{\n  "events": [\n    {"type": "agent_start"}\n  ]\n}')
    ).toBe('generic-json');
    expect(
      detectTraceFormat('{"type":"agent_start"}\n{"type":"agent_end"}')
    ).toBe('generic-jsonl');
    expect(detectTraceFormat('   ')).toBeNull();
    expect(detectTraceFormat('not json at all')).toBeNull();
  });
});

describe('Trace Import Pipeline (importTrace)', () => {
  it('imports a valid JSON trace with { events } wrapper', () => {
    const raw = JSON.stringify({
      id: 'trace-101',
      title: 'Test Run',
      agentName: 'planner',
      events: [
        {
          id: 'e1',
          type: 'agent_start',
          name: 'planner',
          status: 'success',
          timestamp: '2026-12-06T10:00:00.000Z',
          durationMs: 15,
        },
        {
          id: 'e2',
          type: 'tool_call',
          name: 'read_docs',
          parentId: 'e1',
          status: 'success',
          timestamp: '2026-12-06T10:00:00.020Z',
          durationMs: 42,
          input: { query: 'auth' },
          output: { hits: 3 },
        },
      ],
    });

    const result = importTrace(raw);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.data.id).toBe('trace-101');
    expect(result.data.sourceFormat).toBe('generic-json');
    expect(result.data.metadata.title).toBe('Test Run');
    expect(result.data.metadata.agentName).toBe('planner');
    expect(result.data.metadata.totalEvents).toBe(2);
    expect(result.data.metadata.hasTimestamps).toBe(true);
    expect(result.data.metadata.hasDurations).toBe(true);
    expect(result.data.metadata.hasParentLinks).toBe(true);
    expect(result.data.events[1].parentId).toBe('e1');
  });

  it('imports a valid top-level JSON array trace', () => {
    const raw = JSON.stringify([
      { type: 'llm_call', model: 'gpt-4o', status: 'success' },
      { type: 'agent_end', status: 'success' },
    ]);

    const result = importTrace(raw, { title: 'Array Trace' });
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.data.sourceFormat).toBe('generic-json');
    expect(result.data.metadata.title).toBe('Array Trace');
    expect(result.data.events).toHaveLength(2);
    expect(result.data.events[0].name).toBe('gpt-4o');
  });

  it('imports a valid JSONL trace', () => {
    const raw = [
      '{"id":"1","type":"agent_start","name":"bot","status":"success"}',
      '{"id":"2","type":"tool_call","name":"fetch","parentId":"1","status":"error","error":"timeout"}',
    ].join('\n');

    const result = importTrace(raw);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.data.sourceFormat).toBe('generic-jsonl');
    expect(result.data.events).toHaveLength(2);
    expect(result.data.events[1].error).toEqual({ message: 'timeout' });
  });

  it('returns PARSE_ERROR for malformed JSON and reports exact line number on malformed JSONL', () => {
    const badJson = importTrace('{"events": [1, 2, }');
    expect(badJson.ok).toBe(false);
    if (!badJson.ok) {
      expect(badJson.error.code).toBe('PARSE_ERROR');
    }

    const badJsonl = [
      '{"type":"agent_start"}',
      '{"type":"tool_call"}',
      '{"type":"broken"',
    ].join('\n');
    const badJsonlResult = importTrace(badJsonl);
    expect(badJsonlResult.ok).toBe(false);
    if (!badJsonlResult.ok) {
      expect(badJsonlResult.error.code).toBe('PARSE_ERROR');
      expect(badJsonlResult.error.line).toBe(3);
    }
  });

  it('rejects oversized input (> 10 MB) cleanly', () => {
    const huge = '{"events":[' + '"a",'.repeat(3_000_000) + ']}';
    const result = importTrace(huge);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('SIZE_LIMIT_EXCEEDED');
    }
  });

  it('rejects deeply nested JSON (> 64 levels) cleanly', () => {
    const depth = MAX_JSON_DEPTH + 5;
    const raw = '{"events":[{"input":' + '{"a":'.repeat(depth) + '1' + '}'.repeat(depth) + '}]}';
    const result = importTrace(raw);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('DEPTH_LIMIT_EXCEEDED');
    }
  });

  it('strips prototype pollution keys during import', () => {
    const raw =
      '{"events":[{"type":"tool_call","name":"exec","input":{"__proto__":{"isAdmin":true},"constructor":{"x":1},"cmd":"ls"}}]}';
    const result = importTrace(raw);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const input = result.data.events[0].input as Record<string, unknown>;
    expect(Object.prototype.hasOwnProperty.call(input, '__proto__')).toBe(false);
    expect(Object.prototype.hasOwnProperty.call(input, 'constructor')).toBe(false);
    expect(input.cmd).toBe('ls');
    expect(({} as Record<string, unknown>).isAdmin).toBeUndefined();
  });

  it('never fabricates missing timestamps, durations, parentIds, or statuses', () => {
    const raw = JSON.stringify({
      events: [
        {
          type: 'tool_call',
          name: 'mystery_tool',
          timestamp: 'not-a-valid-date',
        },
      ],
    });

    const result = importTrace(raw);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const evt = result.data.events[0];
    expect(evt.id).toBe('evt-0');
    expect(evt.idGenerated).toBe(true);
    expect(evt.status).toBe('unknown');
    expect(evt.timestamp).toBeUndefined();
    expect(evt.timestampMs).toBeUndefined();
    expect(evt.durationMs).toBeUndefined();
    expect(evt.parentId).toBeUndefined();
    expect(result.data.metadata.hasTimestamps).toBe(false);
    expect(result.data.metadata.hasDurations).toBe(false);
    expect(result.data.metadata.hasParentLinks).toBe(false);
  });

  it('imports all 3 built-in SAMPLE_TRACES cleanly', () => {
    expect(SAMPLE_TRACES).toHaveLength(3);
    for (const sample of SAMPLE_TRACES) {
      const res = importTrace(sample.raw, { title: sample.title });
      expect(res.ok).toBe(true);
      if (res.ok) {
        expect(res.data.sourceFormat).toBe(sample.format);
        expect(res.data.events.length).toBeGreaterThan(0);
      }
    }
  });

  it('supports alternative wrapper keys (steps/spans/logs) and standalone single-event objects', () => {
    const stepsRes = importTrace(
      JSON.stringify({
        title: 'Steps Wrapper',
        steps: [
          { type: 'llm_call', name: 'gpt-4o', status: 'success' },
          { type: 'tool_call', name: 'lookup', status: 'error', error: 'Timeout' },
        ],
      })
    );
    expect(stepsRes.ok).toBe(true);
    if (stepsRes.ok) {
      expect(stepsRes.data.events).toHaveLength(2);
      expect(stepsRes.data.metadata.title).toBe('Steps Wrapper');
    }

    const singleRes = importTrace(
      JSON.stringify({
        type: 'tool_call',
        name: 'get_weather',
        status: 'error',
        error: 'Rate limit exceeded',
      })
    );
    expect(singleRes.ok).toBe(true);
    if (singleRes.ok) {
      expect(singleRes.data.events).toHaveLength(1);
      expect(singleRes.data.events[0].name).toBe('get_weather');
    }
  });

  it('imports a 1,000-event trace cleanly within limits', () => {
    const events = Array.from({ length: 1000 }, (_, i) => ({
      id: `evt-${i}`,
      type: i % 2 === 0 ? 'tool_call' : 'tool_result',
      name: 'batch_worker',
      status: 'success',
    }));
    const res = importTrace(JSON.stringify({ events }));
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.metadata.totalEvents).toBe(1000);
    }
  });
});

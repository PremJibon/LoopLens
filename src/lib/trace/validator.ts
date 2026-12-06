import { z } from 'zod';
import { MAX_EVENTS_COUNT } from '../security/sanitize';
import type { ImportResult } from './types';

export const RawEventErrorSchema = z
  .object({
    message: z.string().optional(),
    code: z.union([z.string(), z.number()]).optional(),
    details: z.unknown().optional(),
  })
  .passthrough();

export const RawTraceEventSchema = z
  .object({
    id: z.union([z.string(), z.number()]).optional(),
    type: z.string().optional(),
    kind: z.string().optional(),
    name: z.string().optional(),
    tool: z.string().optional(),
    model: z.string().optional(),
    status: z.string().optional(),
    timestamp: z.union([z.string(), z.number()]).optional(),
    ts: z.union([z.string(), z.number()]).optional(),
    createdAt: z.union([z.string(), z.number()]).optional(),
    durationMs: z.number().nonnegative().optional(),
    duration_ms: z.number().nonnegative().optional(),
    latencyMs: z.number().nonnegative().optional(),
    parentId: z.union([z.string(), z.number()]).optional(),
    parent_id: z.union([z.string(), z.number()]).optional(),
    input: z.unknown().optional(),
    args: z.unknown().optional(),
    arguments: z.unknown().optional(),
    output: z.unknown().optional(),
    result: z.unknown().optional(),
    error: z.union([z.string(), RawEventErrorSchema]).optional(),
    metadata: z.record(z.string(), z.unknown()).optional(),
  })
  .passthrough();

export type RawTraceEvent = z.infer<typeof RawTraceEventSchema>;

export const RawEventsArraySchema = z
  .array(RawTraceEventSchema)
  .min(1, 'Trace must contain at least 1 event.')
  .max(
    MAX_EVENTS_COUNT,
    `Trace exceeds the maximum limit of ${MAX_EVENTS_COUNT} events.`
  );

export const RawTraceWrapperSchema = z
  .object({
    id: z.union([z.string(), z.number()]).optional(),
    title: z.string().optional(),
    name: z.string().optional(),
    agentName: z.string().optional(),
    agent_name: z.string().optional(),
    events: RawEventsArraySchema,
  })
  .passthrough();

export type RawTraceWrapper = z.infer<typeof RawTraceWrapperSchema>;

export interface ValidatedTracePayload {
  traceId?: string;
  title?: string;
  agentName?: string;
  events: RawTraceEvent[];
}

/**
 * Validates sanitized parsed trace data against either a `{ events: [...] }`
 * wrapper object or a top-level array of event objects (including JSONL lines).
 */
export function validateTracePayload(
  data: unknown
): ImportResult<ValidatedTracePayload> {
  if (Array.isArray(data)) {
    const result = RawEventsArraySchema.safeParse(data);
    if (!result.success) {
      return {
        ok: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Trace array failed schema validation.',
          details: result.error.issues.map(
            (issue) => `${issue.path.join('.') || 'root'}: ${issue.message}`
          ),
        },
      };
    }

    return {
      ok: true,
      data: {
        events: result.data,
      },
    };
  }

  if (typeof data === 'object' && data !== null) {
    const obj = data as Record<string, unknown>;
    const candidateArray =
      obj.events ?? obj.steps ?? obj.spans ?? obj.logs ?? obj.records;

    if (candidateArray !== undefined) {
      const normalizedWrapper = {
        ...obj,
        events: candidateArray,
      };
      const result = RawTraceWrapperSchema.safeParse(normalizedWrapper);
      if (!result.success) {
        return {
          ok: false,
          error: {
            code: 'VALIDATION_ERROR',
            message:
              'Trace object must contain a non-empty "events" array of valid event records.',
            details: result.error.issues.map(
              (issue) => `${issue.path.join('.') || 'root'}: ${issue.message}`
            ),
          },
        };
      }

      const wrapper = result.data;
      return {
        ok: true,
        data: {
          traceId: wrapper.id !== undefined ? String(wrapper.id) : undefined,
          title: wrapper.title ?? wrapper.name,
          agentName: wrapper.agentName ?? wrapper.agent_name,
          events: wrapper.events,
        },
      };
    }

    // Support a single standalone event object if it identifies an event (type/kind/name/tool)
    if (
      typeof obj.type === 'string' ||
      typeof obj.kind === 'string' ||
      typeof obj.name === 'string' ||
      typeof obj.tool === 'string'
    ) {
      const singleResult = RawTraceEventSchema.safeParse(obj);
      if (singleResult.success) {
        return {
          ok: true,
          data: {
            events: [singleResult.data],
          },
        };
      }
    }

    return {
      ok: false,
      error: {
        code: 'VALIDATION_ERROR',
        message:
          'Trace object must contain a non-empty "events" (or steps/spans/logs) array of valid event records.',
      },
    };
  }

  return {
    ok: false,
    error: {
      code: 'VALIDATION_ERROR',
      message: 'Trace root must be a JSON object with "events" or an array of events.',
    },
  };
}

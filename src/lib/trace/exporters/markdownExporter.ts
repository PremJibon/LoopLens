import { redactSensitiveKeys } from '@/lib/security/sanitize';
import type {
  EventDistributionItem,
  TraceAnalysisResult,
  TraceMetrics,
} from '@/lib/trace/analyzer';
import type { NormalizedEvent, NormalizedTrace } from '../types';

export type { TraceMetrics };
export type EventTypeDistributionItem = EventDistributionItem;

export interface ExportMarkdownOptions {
  /** Whether to mask common sensitive keys (API keys, tokens, secrets). Defaults to true. */
  redactSecrets?: boolean;
}

/**
 * Escapes untrusted inline text so newlines, HTML tags, Markdown links,
 * table pipes, and backticks cannot inject HTML or break Markdown structure.
 */
function sanitizeInlineText(value: string): string {
  return value
    .replace(/\r\n|\r|\n/g, ' ')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/`/g, '\\`')
    .replace(/\|/g, '\\|')
    .replace(/\[/g, '\\[')
    .replace(/\]/g, '\\]');
}

/**
 * Wraps untrusted identifier text in an inline code span using a backtick
 * fence longer than any backtick run inside the value.
 */
function fenceInlineCode(value: string): string {
  const singleLine = value.replace(/\r\n|\r|\n/g, ' ');
  const matches = singleLine.match(/`+/g);
  const maxRun = matches ? Math.max(...matches.map((m) => m.length)) : 0;
  const fence = '`'.repeat(maxRun + 1);
  const needsPadding = singleLine.startsWith('`') || singleLine.endsWith('`');
  return needsPadding
    ? `${fence} ${singleLine} ${fence}`
    : `${fence}${singleLine}${fence}`;
}

/**
 * Wraps multi-line untrusted content in a fenced code block using a backtick
 * fence strictly longer than any backtick sequence in the content.
 */
function fenceCodeBlock(content: string, language = 'text'): string {
  const normalized = content.replace(/\r\n|\r/g, '\n');
  const matches = normalized.match(/`+/g);
  const maxRun = matches ? Math.max(...matches.map((m) => m.length)) : 0;
  const fence = '`'.repeat(Math.max(3, maxRun + 1));
  return `${fence}${language}\n${normalized}\n${fence}`;
}

function serializePayload(value: unknown): string {
  if (typeof value === 'string') {
    return value;
  }
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

function formatDuration(ms: number): string {
  if (ms < 1000) {
    return `${ms} ms`;
  }
  return `${(ms / 1000).toFixed(2)} s (${ms} ms)`;
}

function formatEvidenceRefs(indices: number[], ids: string[]): string {
  const indexRefs = indices.map((idx) => `#${idx}`).join(', ');
  const idRefs = ids.map((id) => fenceInlineCode(id)).join(', ');
  if (indexRefs && idRefs) {
    return `Indices: ${indexRefs} | IDs: ${idRefs}`;
  }
  if (indexRefs) {
    return `Indices: ${indexRefs}`;
  }
  if (idRefs) {
    return `IDs: ${idRefs}`;
  }
  return 'No event references recorded';
}

function selectImportantEvents(events: NormalizedEvent[]): NormalizedEvent[] {
  return events.filter(
    (event) =>
      event.status === 'error' ||
      event.type === 'error' ||
      event.type === 'retry' ||
      event.type === 'agent_start' ||
      event.type === 'agent_end'
  );
}

/**
 * Generates an evidence-backed Markdown diagnostic report for a NormalizedTrace,
 * including summary, metrics (with explicit unsupported-metric notes), important/failed
 * events, loop/retry patterns, failure/integrity findings, supporting evidence, and
 * suggested investigation steps.
 */
export function exportMarkdownReport(
  trace: NormalizedTrace,
  analysis: TraceAnalysisResult,
  metrics: TraceMetrics,
  options: ExportMarkdownOptions = {}
): string {
  const { redactSecrets = true } = options;
  const safeTrace = (
    redactSecrets ? redactSensitiveKeys(trace) : trace
  ) as NormalizedTrace;

  const lines: string[] = [];

  // 1. Header & Trace Summary
  lines.push('# LoopLens Diagnostic Report');
  lines.push('');
  lines.push('## 1. Trace Summary');
  lines.push('');
  lines.push(`- **Trace ID:** ${fenceInlineCode(safeTrace.id)}`);
  lines.push(
    `- **Title:** ${safeTrace.metadata.title ? sanitizeInlineText(safeTrace.metadata.title) : 'Not recorded'}`
  );
  lines.push(
    `- **Agent Name:** ${safeTrace.metadata.agentName ? sanitizeInlineText(safeTrace.metadata.agentName) : 'Not recorded'}`
  );
  lines.push(`- **Source Format:** ${fenceInlineCode(safeTrace.sourceFormat)}`);
  lines.push(`- **Imported At:** ${fenceInlineCode(safeTrace.importedAt)}`);
  lines.push(
    `- **Overall Diagnostic Status:** ${fenceInlineCode(analysis.summary.overallStatus)}`
  );
  lines.push(`- **Total Events:** ${safeTrace.metadata.totalEvents}`);
  lines.push(
    `- **Recorded Timestamps:** ${safeTrace.metadata.hasTimestamps ? 'Yes' : 'No (not recorded)'}`
  );
  lines.push(
    `- **Recorded Durations:** ${safeTrace.metadata.hasDurations ? 'Yes' : 'No (not recorded)'}`
  );
  lines.push(
    `- **Recorded Parent Links:** ${safeTrace.metadata.hasParentLinks ? 'Yes' : 'No (not recorded)'}`
  );
  lines.push('');

  // 2. Metrics (explicitly noting unsupported metrics)
  lines.push('## 2. Metrics');
  lines.push('');
  lines.push('| Metric | Value | Notes |');
  lines.push('| --- | --- | --- |');
  lines.push(`| Total Events | ${metrics.totalEvents} | Recorded |`);
  lines.push(`| Successful Ops | ${metrics.successfulOps} | Recorded |`);
  lines.push(`| Failed Ops | ${metrics.failedOps} | Recorded |`);
  lines.push(`| Unknown Status Ops | ${metrics.unknownOps} | Recorded |`);
  lines.push(`| Tool Calls | ${metrics.toolCalls} | Recorded |`);
  lines.push(`| LLM Calls | ${metrics.llmCalls} | Recorded |`);
  lines.push(`| Repeated Ops | ${metrics.repeatedOps} | Derived from recorded events |`);
  lines.push(`| Retry Events | ${metrics.retryCount} | Recorded |`);
  lines.push(
    `| Recorded Duration | ${
      metrics.recordedDurationMs !== null
        ? formatDuration(metrics.recordedDurationMs)
        : 'Unsupported'
    } | ${
      metrics.recordedDurationMs !== null
        ? 'Measured from recorded trace data'
        : 'Insufficient data (no valid duration or timestamp span recorded)'
    } |`
  );
  lines.push(
    '| Token Usage / Cost | Unsupported | Token counts and cost fields are not recorded in NormalizedTrace |'
  );
  lines.push('');

  if (metrics.eventDistribution.length > 0) {
    lines.push('### Event Distribution');
    lines.push('');
    for (const item of metrics.eventDistribution) {
      lines.push(
        `- ${fenceInlineCode(item.type)}: ${item.count} (${item.percentage}%)`
      );
    }
    lines.push('');
  }

  lines.push('### Unsupported Metrics & Insufficient Data');
  lines.push('');
  if (metrics.insufficientDataReasons.length > 0) {
    for (const reason of metrics.insufficientDataReasons) {
      lines.push(`- ${sanitizeInlineText(reason)}`);
    }
  } else if (
    !safeTrace.metadata.hasTimestamps ||
    !safeTrace.metadata.hasDurations ||
    !safeTrace.metadata.hasParentLinks ||
    metrics.recordedDurationMs === null
  ) {
    if (!safeTrace.metadata.hasTimestamps) {
      lines.push(
        '- Timestamps: Unsupported (no valid timestamps recorded in trace).'
      );
    }
    if (!safeTrace.metadata.hasDurations) {
      lines.push(
        '- Per-event durations: Unsupported (no duration values recorded in trace).'
      );
    }
    if (metrics.recordedDurationMs === null) {
      lines.push(
        '- Total recorded duration: Unsupported (insufficient timing data).'
      );
    }
    if (!safeTrace.metadata.hasParentLinks) {
      lines.push(
        '- Parent-child hierarchy: Unsupported (no parentId references recorded).'
      );
    }
  } else {
    lines.push(
      '- Token usage and monetary cost metrics are unsupported (not recorded in trace).'
    );
  }
  lines.push('');

  // 3. Important / Failed Events
  lines.push('## 3. Important / Failed Events');
  lines.push('');
  const importantEvents = selectImportantEvents(safeTrace.events);
  if (importantEvents.length === 0) {
    lines.push(
      'No failed, retry, or agent lifecycle boundary events were recorded.'
    );
    lines.push('');
  } else {
    for (const event of importantEvents) {
      const timeNote = event.timestamp
        ? fenceInlineCode(event.timestamp)
        : 'Not recorded';
      const durationNote =
        event.durationMs !== undefined
          ? formatDuration(event.durationMs)
          : 'Not recorded';

      lines.push(
        `### Event #${event.index} — ${fenceInlineCode(event.name)} (${fenceInlineCode(event.type)})`
      );
      lines.push('');
      lines.push(`- **Event ID:** ${fenceInlineCode(event.id)}`);
      lines.push(`- **Status:** ${fenceInlineCode(event.status)}`);
      lines.push(`- **Timestamp:** ${timeNote}`);
      lines.push(`- **Duration:** ${durationNote}`);

      if (event.error) {
        const codeText = event.error.code
          ? ` (${fenceInlineCode(event.error.code)})`
          : '';
        lines.push(
          `- **Error${codeText}:** ${sanitizeInlineText(event.error.message)}`
        );
        if (event.error.details !== undefined) {
          lines.push('');
          lines.push('Error Details:');
          lines.push('');
          lines.push(
            fenceCodeBlock(serializePayload(event.error.details), 'json')
          );
        }
      }

      if (event.status === 'error' && event.input !== undefined) {
        lines.push('');
        lines.push('Event Input:');
        lines.push('');
        lines.push(fenceCodeBlock(serializePayload(event.input), 'json'));
      }

      lines.push('');
    }
  }

  // 4. Detected Loop & Retry Patterns
  lines.push('## 4. Detected Loop & Retry Patterns');
  lines.push('');
  lines.push(
    `- **Summary:** ${analysis.summary.confirmedLoops} confirmed loop(s), ${analysis.summary.possibleLoops} possible loop(s), ${analysis.summary.normalRetries} normal retry pattern(s), ${analysis.summary.insufficientEvidence} insufficient-evidence finding(s).`
  );
  lines.push('');

  if (analysis.loops.length === 0) {
    lines.push('No loop or retry patterns detected.');
    lines.push('');
  } else {
    for (const loop of analysis.loops) {
      lines.push(
        `### ${sanitizeInlineText(loop.title)} (${fenceInlineCode(loop.classification)})`
      );
      lines.push('');
      lines.push(`- **Finding ID:** ${fenceInlineCode(loop.id)}`);
      if (loop.evidence.toolName) {
        lines.push(`- **Tool:** ${fenceInlineCode(loop.evidence.toolName)}`);
      }
      lines.push(`- **Occurrences:** ${loop.evidence.count}`);
      lines.push(`- **Explanation:** ${sanitizeInlineText(loop.explanation)}`);
      lines.push(
        `- **Supporting Evidence:** ${formatEvidenceRefs(loop.evidence.eventIndices, loop.evidence.eventIds)}`
      );
      lines.push(
        `- **Suggested Step:** ${sanitizeInlineText(loop.suggestedStep)}`
      );
      lines.push('');
    }
  }

  // 5. Failure & Integrity Findings
  lines.push('## 5. Failure & Integrity Findings');
  lines.push('');
  lines.push(
    `- **Summary:** ${analysis.summary.errorCount} error(s), ${analysis.summary.warningCount} warning(s).`
  );
  lines.push('');

  if (analysis.failures.length === 0) {
    lines.push('No failure or structural integrity findings detected.');
    lines.push('');
  } else {
    for (const failure of analysis.failures) {
      lines.push(
        `### ${sanitizeInlineText(failure.title)} (${fenceInlineCode(failure.severity)} / ${fenceInlineCode(failure.category)})`
      );
      lines.push('');
      lines.push(`- **Finding ID:** ${fenceInlineCode(failure.id)}`);
      lines.push(
        `- **Explanation:** ${sanitizeInlineText(failure.explanation)}`
      );
      lines.push(
        `- **Supporting Evidence:** ${formatEvidenceRefs(failure.evidence.eventIndices, failure.evidence.eventIds)}`
      );
      lines.push(
        `- **Suggested Step:** ${sanitizeInlineText(failure.suggestedStep)}`
      );
      lines.push('');
    }
  }

  // 6. Supporting Evidence (Event Indices & IDs)
  lines.push('## 6. Supporting Evidence');
  lines.push('');
  if (analysis.loops.length === 0 && analysis.failures.length === 0) {
    lines.push('No diagnostic findings require supporting event evidence.');
    lines.push('');
  } else {
    lines.push('| Finding | Type / Severity | Event Indices | Event IDs |');
    lines.push('| --- | --- | --- | --- |');
    for (const loop of analysis.loops) {
      const indices = loop.evidence.eventIndices.map((i) => `#${i}`).join(', ');
      const ids = loop.evidence.eventIds
        .map((id) => fenceInlineCode(id))
        .join(', ');
      lines.push(
        `| ${sanitizeInlineText(loop.title)} | ${fenceInlineCode(loop.classification)} | ${indices || 'None'} | ${ids || 'None'} |`
      );
    }
    for (const failure of analysis.failures) {
      const indices = failure.evidence.eventIndices
        .map((i) => `#${i}`)
        .join(', ');
      const ids = failure.evidence.eventIds
        .map((id) => fenceInlineCode(id))
        .join(', ');
      lines.push(
        `| ${sanitizeInlineText(failure.title)} | ${fenceInlineCode(failure.severity)} | ${indices || 'None'} | ${ids || 'None'} |`
      );
    }
    lines.push('');
  }

  // 7. Suggested Investigation Steps
  lines.push('## 7. Suggested Investigation Steps');
  lines.push('');
  const steps = new Set<string>();
  for (const loop of analysis.loops) {
    if (loop.suggestedStep.trim().length > 0) {
      steps.add(sanitizeInlineText(loop.suggestedStep));
    }
  }
  for (const failure of analysis.failures) {
    if (failure.suggestedStep.trim().length > 0) {
      steps.add(sanitizeInlineText(failure.suggestedStep));
    }
  }

  if (steps.size === 0) {
    lines.push(
      '1. No anomalies detected; review the execution timeline if you want to verify expected tool inputs and outputs.'
    );
  } else {
    let stepNum = 1;
    for (const step of steps) {
      lines.push(`${stepNum}. ${step}`);
      stepNum += 1;
    }
  }
  lines.push('');

  return lines.join('\n');
}

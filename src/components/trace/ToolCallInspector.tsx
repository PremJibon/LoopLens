'use client';

import React, { useMemo } from 'react';
import {
  AlertOctagon,
  ArrowUpRight,
  Clock,
  GitBranch,
  Layers,
  MousePointerClick,
  Timer,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CodeBlock,
  EmptyState,
} from '@/components/ui';
import { cn } from '@/components/ui/cn';
import type { NormalizedEvent } from '@/lib/trace/types';
import {
  EVENT_STATUS_CONFIG,
  EVENT_TYPE_CONFIG,
  formatDurationMs,
  formatTimestampIso,
} from './eventDisplay';

export interface ToolCallInspectorProps {
  event: NormalizedEvent | null;
  events: NormalizedEvent[];
  onSelectEvent: (event: NormalizedEvent) => void;
  className?: string;
}

/**
 * Forensic detail inspector for a single NormalizedEvent.
 * Displays timing, parent/child/sibling links, error details, and
 * large-payload-safe CodeBlock viewers without fabricating missing fields.
 */
export function ToolCallInspector({
  event,
  events,
  onSelectEvent,
  className,
}: ToolCallInspectorProps) {
  const { parentEvent, childEvents, siblingEvents } = useMemo(() => {
    if (!event) {
      return {
        parentEvent: null as NormalizedEvent | null,
        childEvents: [] as NormalizedEvent[],
        siblingEvents: [] as NormalizedEvent[],
      };
    }

    const parent = event.parentId
      ? events.find((candidate) => candidate.id === event.parentId) ?? null
      : null;

    const children = events.filter(
      (candidate) => candidate.parentId === event.id
    );

    const siblings = event.parentId
      ? events.filter(
          (candidate) =>
            candidate.parentId === event.parentId && candidate.id !== event.id
        )
      : [];

    return {
      parentEvent: parent,
      childEvents: children,
      siblingEvents: siblings,
    };
  }, [event, events]);

  if (!event) {
    return (
      <Card className={cn('min-w-0', className)}>
        <CardHeader>
          <CardTitle>Event Inspector</CardTitle>
        </CardHeader>
        <CardContent>
          <EmptyState
            icon={
              <MousePointerClick
                className="h-6 w-6 text-muted-foreground"
                aria-hidden="true"
              />
            }
            title="No event selected"
            description="Select an event from the execution timeline to inspect its inputs, outputs, timing, and parent/child relationships."
          />
        </CardContent>
      </Card>
    );
  }

  const statusCfg = EVENT_STATUS_CONFIG[event.status];
  const typeCfg = EVENT_TYPE_CONFIG[event.type];

  return (
    <Card className={cn('flex flex-col min-w-0', className)}>
      <CardHeader className="gap-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <span className="text-xs font-mono text-muted-foreground tabular-nums">
              #{event.index}
            </span>
            <Badge variant={typeCfg.variant} icon={typeCfg.icon}>
              {typeCfg.label}
            </Badge>
            <Badge variant={statusCfg.variant} icon={statusCfg.icon}>
              {statusCfg.label}
            </Badge>
          </div>
          <span className="text-xs font-mono text-muted-foreground break-all">
            id: {event.id}
          </span>
        </div>

        <CardTitle className="text-base sm:text-lg break-words">
          {event.name}
        </CardTitle>
      </CardHeader>

      <CardContent className="flex flex-col gap-5 min-w-0">
        {/* Timing & Parent Metadata */}
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-md border border-border bg-muted/40 p-3 text-xs min-w-0">
          <div className="flex flex-col gap-1 min-w-0">
            <dt className="flex items-center gap-1.5 text-muted-foreground font-medium">
              <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Timestamp
            </dt>
            <dd className="font-mono text-foreground tabular-nums break-words">
              {event.timestamp !== undefined
                ? formatTimestampIso(event.timestamp)
                : 'Not recorded'}
            </dd>
          </div>

          <div className="flex flex-col gap-1 min-w-0">
            <dt className="flex items-center gap-1.5 text-muted-foreground font-medium">
              <Timer className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Duration
            </dt>
            <dd className="font-mono text-foreground tabular-nums">
              {event.durationMs !== undefined
                ? formatDurationMs(event.durationMs)
                : 'Not recorded'}
            </dd>
          </div>

          <div className="flex flex-col gap-1 sm:col-span-2 min-w-0">
            <dt className="flex items-center gap-1.5 text-muted-foreground font-medium">
              <GitBranch className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Parent Event
            </dt>
            <dd className="min-w-0">
              {parentEvent ? (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onSelectEvent(parentEvent)}
                  rightIcon={
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  }
                  className="h-auto min-h-8 px-2 py-1 text-xs font-mono text-info justify-start max-w-full"
                >
                  <span className="truncate">
                    #{parentEvent.index} {parentEvent.name} ({parentEvent.id})
                  </span>
                </Button>
              ) : event.parentId !== undefined ? (
                <span className="font-mono text-muted-foreground break-all">
                  {event.parentId} (not in trace)
                </span>
              ) : (
                <span className="text-muted-foreground">Not recorded</span>
              )}
            </dd>
          </div>
        </dl>

        {/* Error Details */}
        {event.error ? (
          <section aria-label="Error details" className="flex flex-col gap-2 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <AlertOctagon
                className="h-4 w-4 text-destructive shrink-0"
                aria-hidden="true"
              />
              <h4 className="text-sm font-semibold text-destructive">
                Error Details
              </h4>
              {event.error.code ? (
                <Badge variant="error" className="font-mono">
                  {event.error.code}
                </Badge>
              ) : null}
            </div>
            <div className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2.5 text-sm text-foreground break-words">
              {event.error.message}
            </div>
            {event.error.details !== undefined ? (
              <CodeBlock
                code={event.error.details}
                label="Error Details Payload"
                language="json"
              />
            ) : null}
          </section>
        ) : null}

        {/* Input Payload */}
        <section aria-label="Event input" className="flex flex-col gap-2 min-w-0">
          <h4 className="text-sm font-semibold text-foreground">Input</h4>
          {event.input !== undefined ? (
            <CodeBlock code={event.input} label="input" language="json" />
          ) : (
            <p className="text-xs text-muted-foreground rounded-md border border-border bg-muted/30 px-3 py-2">
              No input recorded
            </p>
          )}
        </section>

        {/* Output Payload */}
        <section aria-label="Event output" className="flex flex-col gap-2 min-w-0">
          <h4 className="text-sm font-semibold text-foreground">Output</h4>
          {event.output !== undefined ? (
            <CodeBlock code={event.output} label="output" language="json" />
          ) : (
            <p className="text-xs text-muted-foreground rounded-md border border-border bg-muted/30 px-3 py-2">
              No output recorded
            </p>
          )}
        </section>

        {/* Additional Metadata */}
        {event.metadata !== undefined ? (
          <section aria-label="Event metadata" className="flex flex-col gap-2 min-w-0">
            <h4 className="text-sm font-semibold text-foreground">Metadata</h4>
            <CodeBlock code={event.metadata} label="metadata" language="json" />
          </section>
        ) : null}

        {/* Related Events (Children & Siblings) */}
        {(childEvents.length > 0 || siblingEvents.length > 0) ? (
          <section
            aria-label="Related events"
            className="flex flex-col gap-3 border-t border-border/60 pt-4 min-w-0"
          >
            <div className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
              <Layers className="h-4 w-4 text-info shrink-0" aria-hidden="true" />
              <h4>Related Events</h4>
            </div>

            {childEvents.length > 0 ? (
              <div className="flex flex-col gap-1.5 min-w-0">
                <span className="text-xs font-medium text-muted-foreground">
                  Children ({childEvents.length})
                </span>
                <div className="flex flex-wrap gap-1.5 min-w-0">
                  {childEvents.map((child) => (
                    <Button
                      key={child.id}
                      variant="secondary"
                      size="sm"
                      onClick={() => onSelectEvent(child)}
                      className="text-xs font-mono max-w-full"
                    >
                      <span className="truncate">
                        #{child.index} {child.name}
                      </span>
                    </Button>
                  ))}
                </div>
              </div>
            ) : null}

            {siblingEvents.length > 0 ? (
              <div className="flex flex-col gap-1.5 min-w-0">
                <span className="text-xs font-medium text-muted-foreground">
                  Siblings ({siblingEvents.length})
                </span>
                <div className="flex flex-wrap gap-1.5 min-w-0">
                  {siblingEvents.map((sibling) => (
                    <Button
                      key={sibling.id}
                      variant="ghost"
                      size="sm"
                      onClick={() => onSelectEvent(sibling)}
                      className="text-xs font-mono border border-border max-w-full"
                    >
                      <span className="truncate">
                        #{sibling.index} {sibling.name}
                      </span>
                    </Button>
                  ))}
                </div>
              </div>
            ) : null}
          </section>
        ) : null}
      </CardContent>
    </Card>
  );
}

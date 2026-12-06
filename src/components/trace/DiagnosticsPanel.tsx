'use client';

import React from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Gauge,
  HelpCircle,
  Link2Off,
  RefreshCw,
  Repeat,
  ShieldAlert,
  Unlink,
} from 'lucide-react';
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  type BadgeVariant,
} from '@/components/ui';
import { cn } from '@/components/ui/cn';
import type {
  FailureCategory,
  FailureFinding,
  LoopClassification,
  LoopFinding,
  TraceAnalysisResult,
} from '@/lib/trace/analyzer';

export interface DiagnosticsPanelProps {
  analysis: TraceAnalysisResult;
  selectedEventId?: string | null;
  onSelectEvent: (eventId: string) => void;
  className?: string;
}

const LOOP_BADGE_META: Record<
  LoopClassification,
  { label: string; variant: BadgeVariant; icon: React.ReactNode }
> = {
  confirmed_loop: {
    label: 'Confirmed Loop',
    variant: 'error',
    icon: <Repeat className="h-3.5 w-3.5" aria-hidden="true" />,
  },
  possible_loop: {
    label: 'Possible Loop',
    variant: 'warning',
    icon: <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />,
  },
  normal_retry: {
    label: 'Normal Retry',
    variant: 'info',
    icon: <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />,
  },
  insufficient_evidence: {
    label: 'Insufficient Evidence',
    variant: 'neutral',
    icon: <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />,
  },
};

const FAILURE_CATEGORY_META: Record<
  FailureCategory,
  { label: string; icon: React.ReactNode }
> = {
  failed_operation: {
    label: 'Failed Operation',
    icon: <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />,
  },
  missing_parent: {
    label: 'Missing Parent',
    icon: <Unlink className="h-3.5 w-3.5" aria-hidden="true" />,
  },
  timestamp_order: {
    label: 'Timestamp Anomaly',
    icon: <Clock className="h-3.5 w-3.5" aria-hidden="true" />,
  },
  incomplete_sequence: {
    label: 'Incomplete Sequence',
    icon: <Link2Off className="h-3.5 w-3.5" aria-hidden="true" />,
  },
  bottleneck: {
    label: 'Bottleneck',
    icon: <Gauge className="h-3.5 w-3.5" aria-hidden="true" />,
  },
};

interface EventIndexPillsProps {
  eventIds: string[];
  eventIndices: number[];
  selectedEventId?: string | null;
  onSelectEvent: (eventId: string) => void;
}

function EventIndexPills({
  eventIds,
  eventIndices,
  selectedEventId,
  onSelectEvent,
}: EventIndexPillsProps) {
  return (
    <div
      className="flex flex-wrap items-center gap-1.5"
      role="group"
      aria-label="Evidence event references"
    >
      <span className="text-xs font-medium text-muted-foreground mr-1">
        Events:
      </span>
      {eventIds.map((eventId, idx) => {
        const eventIndex = eventIndices[idx];
        const isSelected = selectedEventId === eventId;
        return (
          <button
            key={`${eventId}-${eventIndex}`}
            type="button"
            onClick={() => onSelectEvent(eventId)}
            aria-pressed={isSelected}
            aria-label={`Jump to event #${eventIndex}`}
            className={cn(
              'inline-flex items-center gap-1 rounded-sm border px-2 py-0.5 font-mono text-xs tabular-nums transition-colors duration-150 ease-out cursor-pointer',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
              isSelected
                ? 'bg-secondary text-on-secondary border-ring'
                : 'bg-muted text-foreground border-border hover:bg-secondary/80 hover:border-muted-foreground'
            )}
          >
            <span>#{eventIndex}</span>
            <ArrowUpRight className="h-3 w-3 text-muted-foreground" aria-hidden="true" />
          </button>
        );
      })}
    </div>
  );
}

function LoopFindingItem({
  finding,
  selectedEventId,
  onSelectEvent,
}: {
  finding: LoopFinding;
  selectedEventId?: string | null;
  onSelectEvent: (eventId: string) => void;
}) {
  const meta = LOOP_BADGE_META[finding.classification];

  return (
    <div className="rounded-md border border-border bg-muted/40 p-3.5 sm:p-4 space-y-2.5 min-w-0">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <Badge variant={meta.variant} icon={meta.icon}>
            {meta.label}
          </Badge>
          {finding.evidence.toolName ? (
            <Badge variant="neutral">
              <span className="font-mono">{finding.evidence.toolName}</span>
            </Badge>
          ) : null}
        </div>
        <span className="font-mono text-xs text-muted-foreground tabular-nums">
          {finding.evidence.count}x
        </span>
      </div>

      <h4 className="text-sm font-semibold text-foreground break-words">
        {finding.title}
      </h4>

      <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed break-words">
        {finding.explanation}
      </p>

      <EventIndexPills
        eventIds={finding.evidence.eventIds}
        eventIndices={finding.evidence.eventIndices}
        selectedEventId={selectedEventId}
        onSelectEvent={onSelectEvent}
      />

      <p className="text-xs text-foreground/90 border-t border-border/60 pt-2 break-words">
        <span className="font-semibold text-muted-foreground">Next step: </span>
        {finding.suggestedStep}
      </p>
    </div>
  );
}

function FailureFindingItem({
  finding,
  selectedEventId,
  onSelectEvent,
}: {
  finding: FailureFinding;
  selectedEventId?: string | null;
  onSelectEvent: (eventId: string) => void;
}) {
  const categoryMeta = FAILURE_CATEGORY_META[finding.category];
  const severityVariant: BadgeVariant =
    finding.severity === 'error' ? 'error' : 'warning';
  const severityIcon =
    finding.severity === 'error' ? (
      <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
    ) : (
      <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
    );

  return (
    <div className="rounded-md border border-border bg-muted/40 p-3.5 sm:p-4 space-y-2.5 min-w-0">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={severityVariant} icon={severityIcon}>
          {finding.severity === 'error' ? 'Error' : 'Warning'}
        </Badge>
        <Badge variant="neutral" icon={categoryMeta.icon}>
          {categoryMeta.label}
        </Badge>
      </div>

      <h4 className="text-sm font-semibold text-foreground break-words">
        {finding.title}
      </h4>

      <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed break-words">
        {finding.explanation}
      </p>

      <EventIndexPills
        eventIds={finding.evidence.eventIds}
        eventIndices={finding.evidence.eventIndices}
        selectedEventId={selectedEventId}
        onSelectEvent={onSelectEvent}
      />

      <p className="text-xs text-foreground/90 border-t border-border/60 pt-2 break-words">
        <span className="font-semibold text-muted-foreground">Next step: </span>
        {finding.suggestedStep}
      </p>
    </div>
  );
}

/**
 * Displays Loop Detection and Failure Analysis findings with clickable
 * event index pills to jump directly to evidence events in the timeline.
 */
export function DiagnosticsPanel({
  analysis,
  selectedEventId,
  onSelectEvent,
  className,
}: DiagnosticsPanelProps) {
  const { loops, failures, summary } = analysis;
  const hasAnyFindings = loops.length > 0 || failures.length > 0;

  if (!hasAnyFindings) {
    return (
      <EmptyState
        variant="empty"
        icon={<CheckCircle2 className="h-6 w-6 text-accent" aria-hidden="true" />}
        title="No loops or failures detected"
        description="All operations completed cleanly with valid parent links, monotonic timestamps, and no repeated loop patterns."
        className={className}
      />
    );
  }

  return (
    <div className={cn('grid grid-cols-1 gap-4 lg:grid-cols-2 min-w-0', className)}>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2">
              <Repeat className="h-4 w-4 text-info" aria-hidden="true" />
              <span>Loop &amp; Retry Detection</span>
            </CardTitle>
            <Badge
              variant={
                summary.confirmedLoops > 0
                  ? 'error'
                  : summary.possibleLoops > 0
                  ? 'warning'
                  : summary.normalRetries > 0
                  ? 'info'
                  : 'success'
              }
            >
              {loops.length} {loops.length === 1 ? 'finding' : 'findings'}
            </Badge>
          </div>
          <CardDescription>
            Identifies repeated tool calls, failure loops, and recovered retry sequences.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {loops.length === 0 ? (
            <EmptyState
              variant="empty"
              icon={
                <CheckCircle2 className="h-5 w-5 text-accent" aria-hidden="true" />
              }
              title="No loop patterns detected"
              description="No repeated identical/similar tool calls or unresolved retry storms were found."
              className="py-6 sm:py-8"
            />
          ) : (
            loops.map((finding) => (
              <LoopFindingItem
                key={finding.id}
                finding={finding}
                selectedEventId={selectedEventId}
                onSelectEvent={onSelectEvent}
              />
            ))
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-destructive" aria-hidden="true" />
              <span>Failure &amp; Integrity Analysis</span>
            </CardTitle>
            <Badge
              variant={
                summary.errorCount > 0
                  ? 'error'
                  : summary.warningCount > 0
                  ? 'warning'
                  : 'success'
              }
            >
              {failures.length} {failures.length === 1 ? 'finding' : 'findings'}
            </Badge>
          </div>
          <CardDescription>
            Surfaces failed operations, broken parent links, timestamp anomalies, incomplete runs, and bottlenecks.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {failures.length === 0 ? (
            <EmptyState
              variant="empty"
              icon={
                <CheckCircle2 className="h-5 w-5 text-accent" aria-hidden="true" />
              }
              title="No failures or anomalies"
              description="Zero errors, missing parents, out-of-order timestamps, incomplete sequences, or bottlenecks."
              className="py-6 sm:py-8"
            />
          ) : (
            failures.map((finding) => (
              <FailureFindingItem
                key={finding.id}
                finding={finding}
                selectedEventId={selectedEventId}
                onSelectEvent={onSelectEvent}
              />
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}

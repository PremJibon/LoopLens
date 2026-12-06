'use client';

import React from 'react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Clock,
  HelpCircle,
  Repeat,
  RotateCw,
  Sparkles,
  Wrench,
  XCircle,
} from 'lucide-react';
import {
  Badge,
  type BadgeVariant,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui';
import { cn } from '@/components/ui/cn';
import type { TraceMetrics } from '@/lib/trace/analyzer/metricsCalculator';
import { EVENT_TYPE_CONFIG, formatDurationMs } from './eventDisplay';

export interface MetricsBentoProps {
  metrics: TraceMetrics;
  className?: string;
}

const BAR_FILL_CLASSES: Record<BadgeVariant, string> = {
  success: 'bg-accent',
  error: 'bg-destructive',
  warning: 'bg-warning',
  info: 'bg-info',
  neutral: 'bg-muted-foreground',
};

interface MetricTileProps {
  label: string;
  value: string | number;
  icon: React.ReactNode;
  badgeVariant?: BadgeVariant;
  badgeLabel?: string;
  helperText?: string;
}

function MetricTile({
  label,
  value,
  icon,
  badgeVariant = 'neutral',
  badgeLabel,
  helperText,
}: MetricTileProps) {
  return (
    <Card variant="default" className="min-w-0">
      <CardContent className="p-4 flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-muted-foreground truncate">
            {label}
          </span>
          <span className="text-muted-foreground shrink-0" aria-hidden="true">
            {icon}
          </span>
        </div>
        <div className="flex items-baseline justify-between gap-2 flex-wrap">
          <span className="font-mono text-xl sm:text-2xl font-semibold text-card-foreground tabular-nums">
            {value}
          </span>
          {badgeLabel ? (
            <Badge variant={badgeVariant} icon={icon}>
              {badgeLabel}
            </Badge>
          ) : null}
        </div>
        {helperText ? (
          <p className="text-xs text-muted-foreground">{helperText}</p>
        ) : null}
      </CardContent>
    </Card>
  );
}

/**
 * Evidence-backed Bento Grid displaying only metrics supported by recorded trace data.
 * Never fabricates token counts, API costs, or missing timestamps/durations.
 */
export function MetricsBento({ metrics, className }: MetricsBentoProps) {
  const durationDisplay =
    metrics.recordedDurationMs !== null
      ? formatDurationMs(metrics.recordedDurationMs)
      : 'Not recorded';

  return (
    <section
      aria-label="Trace metrics summary"
      className={cn('flex flex-col gap-4 min-w-0', className)}
    >
      {metrics.insufficientDataReasons.length > 0 ? (
        <Card
          variant="default"
          className="border-warning/60 bg-warning/10"
          role="status"
          aria-live="polite"
        >
          <CardHeader className="border-warning/30 py-3">
            <div className="flex items-center gap-2">
              <AlertTriangle
                className="h-4 w-4 text-warning shrink-0"
                aria-hidden="true"
              />
              <CardTitle className="text-sm font-semibold text-foreground">
                Insufficient Source Data
              </CardTitle>
              <Badge
                variant="warning"
                icon={<AlertTriangle className="h-3 w-3" aria-hidden="true" />}
              >
                Partial Evidence
              </Badge>
            </div>
            <CardDescription className="text-xs text-foreground/90">
              LoopLens only reports metrics directly supported by recorded trace
              fields and never estimates missing times, tokens, or costs.
            </CardDescription>
          </CardHeader>
          <CardContent className="py-3">
            <ul className="list-disc pl-5 space-y-1 text-xs text-foreground">
              {metrics.insufficientDataReasons.map((reason) => (
                <li key={reason}>{reason}</li>
              ))}
            </ul>
          </CardContent>
        </Card>
      ) : null}

      {/* Primary KPI Bento Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <MetricTile
          label="Total Events"
          value={metrics.totalEvents}
          icon={<Activity className="h-4 w-4" aria-hidden="true" />}
          helperText={`${metrics.toolCalls} tool · ${metrics.llmCalls} LLM`}
        />

        <MetricTile
          label="Recorded Duration"
          value={durationDisplay}
          icon={<Clock className="h-4 w-4" aria-hidden="true" />}
          badgeVariant={metrics.recordedDurationMs !== null ? 'info' : 'neutral'}
          badgeLabel={
            metrics.recordedDurationMs !== null ? 'Measured' : 'Unavailable'
          }
        />

        <MetricTile
          label="Successful Ops"
          value={metrics.successfulOps}
          icon={<CheckCircle2 className="h-4 w-4" aria-hidden="true" />}
          badgeVariant="success"
          badgeLabel="Success"
          helperText={`${metrics.unknownOps} unknown`}
        />

        <MetricTile
          label="Failed Ops"
          value={metrics.failedOps}
          icon={<XCircle className="h-4 w-4" aria-hidden="true" />}
          badgeVariant={metrics.failedOps > 0 ? 'error' : 'neutral'}
          badgeLabel={metrics.failedOps > 0 ? 'Errors' : 'None'}
        />
      </div>

      {/* Secondary Counts & Event Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 sm:gap-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 gap-3 sm:gap-4 min-w-0">
          <MetricTile
            label="Tool Calls"
            value={metrics.toolCalls}
            icon={<Wrench className="h-4 w-4" aria-hidden="true" />}
          />
          <MetricTile
            label="LLM Calls"
            value={metrics.llmCalls}
            icon={<Sparkles className="h-4 w-4" aria-hidden="true" />}
          />
          <MetricTile
            label="Repeated Ops"
            value={metrics.repeatedOps}
            icon={<Repeat className="h-4 w-4" aria-hidden="true" />}
            badgeVariant={metrics.repeatedOps > 0 ? 'warning' : 'neutral'}
            badgeLabel={metrics.repeatedOps > 0 ? 'Detected' : 'None'}
          />
          <MetricTile
            label="Retry Events"
            value={metrics.retryCount}
            icon={<RotateCw className="h-4 w-4" aria-hidden="true" />}
            badgeVariant={metrics.retryCount > 0 ? 'warning' : 'neutral'}
            badgeLabel={metrics.retryCount > 0 ? 'Recorded' : 'None'}
          />
        </div>

        <Card variant="default" className="lg:col-span-2 min-w-0">
          <CardHeader>
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <BarChart3
                  className="h-4 w-4 text-info shrink-0"
                  aria-hidden="true"
                />
                <CardTitle>Event Distribution</CardTitle>
              </div>
              <Badge
                variant="neutral"
                icon={<HelpCircle className="h-3 w-3" aria-hidden="true" />}
              >
                {metrics.eventDistribution.length} type
                {metrics.eventDistribution.length === 1 ? '' : 's'}
              </Badge>
            </div>
            <CardDescription>
              Breakdown of recorded event types across {metrics.totalEvents}{' '}
              total event{metrics.totalEvents === 1 ? '' : 's'}.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {metrics.eventDistribution.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                No events recorded in this trace.
              </p>
            ) : (
              <ul className="space-y-3" aria-label="Event type distribution">
                {metrics.eventDistribution.map((item) => {
                  const cfg = EVENT_TYPE_CONFIG[item.type];
                  const fillClass = BAR_FILL_CLASSES[cfg.variant];

                  return (
                    <li key={item.type} className="flex flex-col gap-1.5 min-w-0">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <Badge variant={cfg.variant} icon={cfg.icon}>
                          {cfg.label}
                        </Badge>
                        <span className="font-mono text-muted-foreground tabular-nums shrink-0">
                          {item.count} ({item.percentage}%)
                        </span>
                      </div>
                      <div
                        className="h-2 w-full rounded-sm bg-muted overflow-hidden"
                        role="progressbar"
                        aria-label={`${cfg.label} share`}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={item.percentage}
                      >
                        <div
                          className={cn(
                            'h-full rounded-sm transition-[width] duration-150 ease-out',
                            fillClass
                          )}
                          style={{ width: `${item.percentage}%` }}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </section>
  );
}

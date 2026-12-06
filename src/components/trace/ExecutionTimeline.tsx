'use client';

import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Clock,
  FilterX,
  GitBranch,
  Search,
  Timer,
} from 'lucide-react';
import {
  Badge,
  type BadgeVariant,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
} from '@/components/ui';
import { cn } from '@/components/ui/cn';
import type { EventStatus, EventType, NormalizedEvent } from '@/lib/trace/types';
import {
  ALL_EVENT_STATUSES,
  ALL_EVENT_TYPES,
  EVENT_STATUS_CONFIG,
  EVENT_TYPE_CONFIG,
  formatDurationMs,
  formatTimestampIso,
} from './eventDisplay';

export interface DiagnosticHighlightBadge {
  label: string;
  variant?: BadgeVariant;
}

export interface ExecutionTimelineProps {
  events: NormalizedEvent[];
  selectedEventId: string | null;
  onSelectEvent: (event: NormalizedEvent) => void;
  diagnosticBadges?: Record<string, DiagnosticHighlightBadge>;
  className?: string;
}

const DEFAULT_VISIBLE_LIMIT = 200;

function matchesSearch(event: NormalizedEvent, query: string): boolean {
  if (!query) return true;
  const q = query.toLowerCase();
  if (event.name.toLowerCase().includes(q)) return true;
  if (event.id.toLowerCase().includes(q)) return true;
  if (event.type.toLowerCase().includes(q)) return true;
  if (event.error?.message.toLowerCase().includes(q)) return true;
  if (event.error?.code?.toLowerCase().includes(q)) return true;
  return false;
}

/**
 * Filterable, keyboard-navigable execution timeline for normalized trace events.
 * Never fabricates missing timestamps, durations, parent links, or statuses.
 */
export function ExecutionTimeline({
  events,
  selectedEventId,
  onSelectEvent,
  diagnosticBadges,
  className,
}: ExecutionTimelineProps) {
  const searchId = useId();
  const statusFilterId = useId();
  const typeFilterId = useId();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | EventStatus>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | EventType>('all');
  const [focusedIndex, setFocusedIndex] = useState<number>(0);
  const [visibleLimit, setVisibleLimit] = useState<number>(DEFAULT_VISIBLE_LIMIT);

  const rowRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const filteredEvents = useMemo(() => {
    const trimmed = searchQuery.trim();
    return events.filter((event) => {
      if (statusFilter !== 'all' && event.status !== statusFilter) {
        return false;
      }
      if (typeFilter !== 'all' && event.type !== typeFilter) {
        return false;
      }
      return matchesSearch(event, trimmed);
    });
  }, [events, searchQuery, statusFilter, typeFilter]);

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    statusFilter !== 'all' ||
    typeFilter !== 'all';

  const clearFilters = () => {
    setSearchQuery('');
    setStatusFilter('all');
    setTypeFilter('all');
    setFocusedIndex(0);
  };

  const activeFocusIndex = useMemo(() => {
    if (filteredEvents.length === 0) return 0;
    if (selectedEventId) {
      const selectedIdx = filteredEvents.findIndex(
        (e) => e.id === selectedEventId
      );
      if (selectedIdx >= 0) return selectedIdx;
    }
    return Math.min(focusedIndex, filteredEvents.length - 1);
  }, [filteredEvents, selectedEventId, focusedIndex]);

  const effectiveVisibleLimit = Math.max(visibleLimit, activeFocusIndex + 1);
  const visibleEvents = useMemo(
    () => filteredEvents.slice(0, effectiveVisibleLimit),
    [filteredEvents, effectiveVisibleLimit]
  );

  useEffect(() => {
    if (!selectedEventId) return;
    const row = rowRefs.current[activeFocusIndex];
    if (row && typeof row.scrollIntoView === 'function') {
      row.scrollIntoView({ block: 'nearest' });
    }
  }, [selectedEventId, activeFocusIndex]);

  const handleRowKeyDown = (
    e: React.KeyboardEvent<HTMLButtonElement>,
    idx: number,
    event: NormalizedEvent
  ) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      const next = Math.min(idx + 1, filteredEvents.length - 1);
      setFocusedIndex(next);
      rowRefs.current[next]?.focus();
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      const prev = Math.max(idx - 1, 0);
      setFocusedIndex(prev);
      rowRefs.current[prev]?.focus();
      return;
    }
    if (e.key === 'Home') {
      e.preventDefault();
      setFocusedIndex(0);
      rowRefs.current[0]?.focus();
      return;
    }
    if (e.key === 'End') {
      e.preventDefault();
      const last = filteredEvents.length - 1;
      setFocusedIndex(last);
      rowRefs.current[last]?.focus();
      return;
    }
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setFocusedIndex(idx);
      onSelectEvent(event);
    }
  };

  return (
    <Card className={cn('flex flex-col min-w-0', className)}>
      <CardHeader className="gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
          <CardTitle>Execution Timeline</CardTitle>
          <span className="text-xs font-mono text-muted-foreground tabular-nums">
            {filteredEvents.length} / {events.length} events
          </span>
        </div>

        {/* Filter Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1fr_auto_auto] gap-2.5 min-w-0">
          <div className="relative min-w-0 sm:col-span-2 lg:col-span-1">
            <label htmlFor={searchId} className="sr-only">
              Search timeline events
            </label>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              id={searchId}
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setFocusedIndex(0);
              }}
              placeholder="Filter by name, tool, or error..."
              className="w-full min-w-0 min-h-11 sm:min-h-10 rounded-md border border-border bg-muted pl-9 pr-3 py-1.5 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            />
          </div>

          <div className="min-w-0">
            <label htmlFor={statusFilterId} className="sr-only">
              Filter by status
            </label>
            <select
              id={statusFilterId}
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as 'all' | EventStatus);
                setFocusedIndex(0);
              }}
              aria-label="Filter by status"
              className="w-full min-w-0 min-h-11 sm:min-h-10 rounded-md border border-border bg-muted px-3 py-1.5 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <option value="all">All statuses</option>
              {ALL_EVENT_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {EVENT_STATUS_CONFIG[status].label}
                </option>
              ))}
            </select>
          </div>

          <div className="min-w-0">
            <label htmlFor={typeFilterId} className="sr-only">
              Filter by event type
            </label>
            <select
              id={typeFilterId}
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value as 'all' | EventType);
                setFocusedIndex(0);
              }}
              aria-label="Filter by event type"
              className="w-full min-w-0 min-h-11 sm:min-h-10 rounded-md border border-border bg-muted px-3 py-1.5 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <option value="all">All types</option>
              {ALL_EVENT_TYPES.map((eventType) => (
                <option key={eventType} value={eventType}>
                  {EVENT_TYPE_CONFIG[eventType].label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-3 sm:p-4 min-w-0">
        {events.length === 0 ? (
          <EmptyState
            title="No events in trace"
            description="This trace contains zero recorded events."
          />
        ) : filteredEvents.length === 0 ? (
          <EmptyState
            title="No matching events"
            description="Adjust your search query or status/type filters to see recorded events."
            action={
              hasActiveFilters ? (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={clearFilters}
                  leftIcon={<FilterX className="h-4 w-4" aria-hidden="true" />}
                >
                  Clear filters
                </Button>
              ) : null
            }
          />
        ) : (
          <div
            role="listbox"
            aria-label="Execution timeline events"
            className="flex flex-col gap-2 min-w-0"
          >
            {visibleEvents.map((event, idx) => {
              const isSelected = event.id === selectedEventId;
              const statusCfg = EVENT_STATUS_CONFIG[event.status];
              const typeCfg = EVENT_TYPE_CONFIG[event.type];
              const diagnostic = diagnosticBadges?.[event.id];

              return (
                <button
                  key={event.id}
                  ref={(el) => {
                    rowRefs.current[idx] = el;
                  }}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  tabIndex={idx === activeFocusIndex ? 0 : -1}
                  onClick={() => {
                    setFocusedIndex(idx);
                    onSelectEvent(event);
                  }}
                  onKeyDown={(e) => handleRowKeyDown(e, idx, event)}
                  className={cn(
                    'w-full min-w-0 text-left rounded-md border px-3 py-2.5 transition-colors duration-150 ease-out cursor-pointer',
                    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
                    isSelected
                      ? 'border-accent bg-accent/10'
                      : 'border-border bg-muted/40 hover:bg-muted/80 hover:border-muted-foreground/70'
                  )}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 min-w-0">
                      <span className="text-xs font-mono text-muted-foreground tabular-nums shrink-0">
                        #{event.index}
                      </span>
                      <Badge variant={typeCfg.variant} icon={typeCfg.icon}>
                        {typeCfg.label}
                      </Badge>
                      <span className="text-sm font-medium text-foreground break-words min-w-0">
                        {event.name}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      {diagnostic ? (
                        <Badge
                          variant={diagnostic.variant ?? 'warning'}
                          icon={
                            <AlertTriangle
                              className="h-3 w-3"
                              aria-hidden="true"
                            />
                          }
                        >
                          {diagnostic.label}
                        </Badge>
                      ) : null}
                      <Badge variant={statusCfg.variant} icon={statusCfg.icon}>
                        {statusCfg.label}
                      </Badge>
                    </div>
                  </div>

                  {/* Evidence-only metadata row: only render fields actually present */}
                  {(event.timestamp !== undefined ||
                    event.durationMs !== undefined ||
                    event.parentId !== undefined) ? (
                    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground min-w-0">
                      {event.timestamp !== undefined ? (
                        <span className="inline-flex items-center gap-1 font-mono tabular-nums break-all">
                          <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
                          {formatTimestampIso(event.timestamp)}
                        </span>
                      ) : null}
                      {event.durationMs !== undefined ? (
                        <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                          <Timer className="h-3 w-3 shrink-0" aria-hidden="true" />
                          {formatDurationMs(event.durationMs)}
                        </span>
                      ) : null}
                      {event.parentId !== undefined ? (
                        <span className="inline-flex items-center gap-1 font-mono break-all">
                          <GitBranch
                            className="h-3 w-3 shrink-0"
                            aria-hidden="true"
                          />
                          Parent: {event.parentId}
                        </span>
                      ) : null}
                    </div>
                  ) : null}

                  {event.error ? (
                    <p className="mt-1.5 text-xs text-destructive break-words">
                      {event.error.code ? `[${event.error.code}] ` : ''}
                      {event.error.message}
                    </p>
                  ) : null}
                </button>
              );
            })}
            {filteredEvents.length > visibleEvents.length ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border-2 border-border bg-muted px-3 py-2 text-xs">
                <span className="font-medium text-foreground">
                  Showing {visibleEvents.length} of {filteredEvents.length} matching events
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      setVisibleLimit((prev) =>
                        Math.max(prev, effectiveVisibleLimit) + DEFAULT_VISIBLE_LIMIT
                      )
                    }
                  >
                    Load {Math.min(DEFAULT_VISIBLE_LIMIT, filteredEvents.length - visibleEvents.length)} more
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setVisibleLimit(filteredEvents.length)}
                  >
                    Show all
                  </Button>
                </div>
              </div>
            ) : null}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

'use client';

import React, { useCallback, useEffect, useId, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  BookOpen,
  Download,
  FileUp,
  History,
  Repeat,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Dialog,
  TabPanel,
  Tabs,
} from '@/components/ui';
import {
  clearActiveTrace,
  clearAllStoredTraces,
  listRecentTraces,
  loadActiveTrace,
  loadTraceById,
  saveActiveTrace,
  type StoredTraceSummary,
} from '@/lib/storage/traceStorage';
import {
  analyzeTrace,
  calculateTraceMetrics,
  type TraceAnalysisResult,
  type TraceMetrics,
} from '@/lib/trace/analyzer';
import type { NormalizedEvent, NormalizedTrace } from '@/lib/trace/types';
import { DiagnosticsPanel } from './DiagnosticsPanel';
import {
  ExecutionTimeline,
  type DiagnosticHighlightBadge,
} from './ExecutionTimeline';
import { ExportDialog } from './ExportDialog';
import { MetricsBento } from './MetricsBento';
import { ReplayControls } from './ReplayControls';
import { ToolCallInspector } from './ToolCallInspector';
import { TraceImporter } from './TraceImporter';
import { UserGuideDialog } from './UserGuideDialog';

function buildDiagnosticBadges(
  analysis: TraceAnalysisResult | null,
): Record<string, DiagnosticHighlightBadge> {
  if (!analysis) return {};
  const map: Record<string, DiagnosticHighlightBadge> = {};

  for (const loop of analysis.loops) {
    const variant =
      loop.classification === 'confirmed_loop'
        ? 'error'
        : loop.classification === 'possible_loop'
          ? 'warning'
          : loop.classification === 'normal_retry'
            ? 'info'
            : 'neutral';
    const label =
      loop.classification === 'confirmed_loop'
        ? 'Confirmed Loop'
        : loop.classification === 'possible_loop'
          ? 'Possible Loop'
          : loop.classification === 'normal_retry'
            ? 'Normal Retry'
            : 'Check Pattern';

    for (const eventId of loop.evidence.eventIds) {
      if (!map[eventId] || variant === 'error') {
        map[eventId] = { label, variant };
      }
    }
  }

  for (const failure of analysis.failures) {
    const variant =
      failure.severity === 'error'
        ? 'error'
        : failure.severity === 'warning'
          ? 'warning'
          : 'info';
    for (const eventId of failure.evidence.eventIds) {
      if (!map[eventId]) {
        map[eventId] = { label: failure.category, variant };
      }
    }
  }

  return map;
}

export type WorkspaceTab = 'timeline' | 'diagnostics' | 'metrics';

/**
 * Interactive forensic debugging workspace wiring Phases 1-6:
 * TraceImporter, ExecutionTimeline, ToolCallInspector, DiagnosticsPanel,
 * ReplayControls, MetricsBento, and ExportDialog.
 */
export function LoopLensWorkspace() {
  const tabsIdPrefix = useId();
  const [trace, setTrace] = useState<NormalizedTrace | null>(null);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('timeline');
  const [mobileInspectorOpen, setMobileInspectorOpen] = useState(false);
  const [recentTraces, setRecentTraces] = useState<StoredTraceSummary[]>([]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const [saved, recent] = await Promise.all([
        loadActiveTrace(),
        listRecentTraces(),
      ]);
      if (cancelled) return;
      setRecentTraces(recent);
      if (saved) {
        setTrace(saved);
        setSelectedEventId(saved.events[0]?.id ?? null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const analysis = useMemo<TraceAnalysisResult | null>(() => {
    if (!trace) return null;
    return analyzeTrace(trace);
  }, [trace]);

  const metrics = useMemo<TraceMetrics | null>(() => {
    if (!trace || !analysis) return null;
    return calculateTraceMetrics(trace, analysis);
  }, [trace, analysis]);

  const diagnosticBadges = useMemo(
    () => buildDiagnosticBadges(analysis),
    [analysis],
  );

  const selectedEvent = useMemo(() => {
    if (!trace || !selectedEventId) return null;
    return trace.events.find((e) => e.id === selectedEventId) ?? null;
  }, [trace, selectedEventId]);

  const currentEventIndex = useMemo(() => {
    if (!trace || !selectedEventId) return -1;
    return trace.events.findIndex((e) => e.id === selectedEventId);
  }, [trace, selectedEventId]);

  const handleImportSuccess = (nextTrace: NormalizedTrace) => {
    setTrace(nextTrace);
    setSelectedEventId(nextTrace.events[0]?.id ?? null);
    setImportOpen(false);
    setExportOpen(false);
    setActiveTab('timeline');
    setMobileInspectorOpen(false);
    void saveActiveTrace(nextTrace).then(async () => {
      const recent = await listRecentTraces();
      setRecentTraces(recent);
    });
  };

  const handleSelectEventId = (eventId: string) => {
    setSelectedEventId(eventId);
    setActiveTab('timeline');
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(max-width: 1023px)').matches
    ) {
      setMobileInspectorOpen(true);
    }
  };

  const handleSelectEvent = (event: NormalizedEvent) => {
    handleSelectEventId(event.id);
  };

  const handleReplayStepChange = useCallback(
    (index: number) => {
      if (!trace) return;
      const target = trace.events[index];
      if (target) {
        setSelectedEventId(target.id);
      }
    },
    [trace],
  );

  const handleClear = () => {
    setTrace(null);
    setSelectedEventId(null);
    setExportOpen(false);
    setMobileInspectorOpen(false);
    void clearActiveTrace();
  };

  const handleLoadRecent = (id: string) => {
    void loadTraceById(id).then((loaded) => {
      if (loaded) {
        setTrace(loaded);
        setSelectedEventId(loaded.events[0]?.id ?? null);
        setActiveTab('timeline');
      }
    });
  };

  const handleClearHistory = () => {
    setRecentTraces([]);
    void clearAllStoredTraces();
  };

  return (
    <AppShell
      statusBadge={
        trace ? (
          <Badge variant="info" icon={<Activity className="h-3 w-3" aria-hidden="true" />}>
            {trace.metadata.totalEvents} events
          </Badge>
        ) : (
          <Badge variant="neutral" icon={<ShieldCheck className="h-3 w-3" aria-hidden="true" />}>
            Local-first
          </Badge>
        )
      }
      headerActions={
        <>
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<BookOpen className="h-4 w-4" />}
            onClick={() => setGuideOpen(true)}
          >
            How to Use
          </Button>
          <Button
            variant="primary"
            size="sm"
            leftIcon={<FileUp className="h-4 w-4" />}
            onClick={() => setImportOpen(true)}
          >
            {trace ? 'Import Trace' : 'Load Trace'}
          </Button>
          {trace ? (
            <>
              <Button
                variant="secondary"
                size="sm"
                leftIcon={<Download className="h-4 w-4" />}
                onClick={() => setExportOpen(true)}
              >
                Export Report
              </Button>
              <Button
                variant="ghost"
                size="sm"
                leftIcon={<Trash2 className="h-4 w-4" />}
                onClick={handleClear}
              >
                Clear
              </Button>
            </>
          ) : null}
        </>
      }
    >
      {!trace ? (
        <section aria-label="Import execution trace" className="mx-auto w-full max-w-4xl py-2 sm:py-6 min-w-0">
          <div className="mb-6 space-y-2">
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
              AI Agent Run Forensics
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground">
              Inspect recorded JSON or JSONL agent traces locally in your browser. Detect loops,
              trace tool-call failures, and verify evidence without executing imported code.
            </p>
          </div>
          <TraceImporter onImportSuccess={handleImportSuccess} />
          {recentTraces.length > 0 ? (
            <Card className="mt-6">
              <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <History className="h-4 w-4 text-info" aria-hidden="true" />
                    Recent Local Traces
                  </CardTitle>
                  <CardDescription>
                    Saved locally in your browser&apos;s IndexedDB. Never uploaded.
                  </CardDescription>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                  onClick={handleClearHistory}
                >
                  Clear History
                </Button>
              </CardHeader>
              <CardContent className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {recentTraces.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleLoadRecent(item.id)}
                    className="flex items-center justify-between gap-3 rounded-md border border-border bg-muted/40 px-3 py-2.5 text-left transition-colors hover:border-accent/50 hover:bg-muted min-w-0 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-foreground">
                        {item.title}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {item.totalEvents} events · {item.sourceFormat}
                      </p>
                    </div>
                    <Badge variant="neutral">Resume</Badge>
                  </button>
                ))}
              </CardContent>
            </Card>
          ) : null}
        </section>
      ) : (
        <div className="space-y-4 min-w-0">
          {/* Top Trace Summary Bento Strip */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 min-w-0">
            <Card className="min-w-0">
              <CardContent className="flex items-center justify-between gap-3 py-3 min-w-0">
                <div className="min-w-0">
                  <p className="text-xs text-muted-foreground">Trace</p>
                  <p className="truncate text-sm font-semibold text-foreground">
                    {trace.metadata.title || trace.id}
                  </p>
                </div>
                <Badge variant="neutral" className="shrink-0">
                  {trace.sourceFormat}
                </Badge>
              </CardContent>
            </Card>
            <Card className="min-w-0">
              <CardContent className="flex items-center justify-between gap-3 py-3 min-w-0">
                <div className="min-w-0">
                  <p className="text-xs text-muted-foreground">Recorded Events</p>
                  <p className="font-mono text-lg font-semibold text-foreground tabular-nums">
                    {trace.metadata.totalEvents}
                  </p>
                </div>
                <Activity className="h-5 w-5 text-info shrink-0" aria-hidden="true" />
              </CardContent>
            </Card>
            <Card className="min-w-0">
              <CardContent className="flex items-center justify-between gap-3 py-3 min-w-0">
                <div className="min-w-0">
                  <p className="text-xs text-muted-foreground">Loop Findings</p>
                  <p className="font-mono text-lg font-semibold text-foreground tabular-nums">
                    {analysis?.loops.length ?? 0}
                  </p>
                </div>
                <Repeat
                  className={
                    (analysis?.summary.confirmedLoops ?? 0) > 0
                      ? 'h-5 w-5 text-destructive shrink-0'
                      : 'h-5 w-5 text-muted-foreground shrink-0'
                  }
                  aria-hidden="true"
                />
              </CardContent>
            </Card>
            <Card className="min-w-0">
              <CardContent className="flex items-center justify-between gap-3 py-3 min-w-0">
                <div className="min-w-0">
                  <p className="text-xs text-muted-foreground">Failure &amp; Integrity</p>
                  <p className="font-mono text-lg font-semibold text-foreground tabular-nums">
                    {analysis?.failures.length ?? 0}
                  </p>
                </div>
                <AlertTriangle
                  className={
                    (analysis?.summary.errorCount ?? 0) > 0
                      ? 'h-5 w-5 text-destructive shrink-0'
                      : 'h-5 w-5 text-accent shrink-0'
                  }
                  aria-hidden="true"
                />
              </CardContent>
            </Card>
          </div>

          {/* Workspace Tabs */}
          <Tabs
            idPrefix={tabsIdPrefix}
            items={[
              {
                id: 'timeline',
                label: 'Timeline & Inspector',
                icon: <Activity className="h-4 w-4" aria-hidden="true" />,
                badge: trace.events.length,
              },
              {
                id: 'diagnostics',
                label: 'Loop & Failure Diagnostics',
                icon: <AlertTriangle className="h-4 w-4" aria-hidden="true" />,
                badge: (analysis?.loops.length ?? 0) + (analysis?.failures.length ?? 0),
              },
              {
                id: 'metrics',
                label: 'Metrics',
                icon: <BarChart3 className="h-4 w-4" aria-hidden="true" />,
                badge: metrics ? metrics.totalEvents : undefined,
              },
            ]}
            value={activeTab}
            onValueChange={(id) => {
              if (id === 'timeline' || id === 'diagnostics' || id === 'metrics') {
                setActiveTab(id);
              }
            }}
            variant="pill"
          />

          <TabPanel
            id="timeline"
            activeValue={activeTab}
            idPrefix={tabsIdPrefix}
            className="space-y-4 min-w-0"
          >
            <ReplayControls
              key={`${trace.id}-${trace.importedAt}`}
              events={trace.events}
              currentIndex={currentEventIndex}
              onStepChange={handleReplayStepChange}
            />
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 min-w-0">
              <div className="lg:col-span-7 min-w-0">
                <ExecutionTimeline
                  events={trace.events}
                  selectedEventId={selectedEventId}
                  onSelectEvent={handleSelectEvent}
                  diagnosticBadges={diagnosticBadges}
                />
              </div>
              <div className="hidden lg:block lg:col-span-5 min-w-0">
                <div className="sticky top-20">
                  <ToolCallInspector
                    event={selectedEvent}
                    events={trace.events}
                    onSelectEvent={handleSelectEvent}
                  />
                </div>
              </div>
            </div>
          </TabPanel>

          <TabPanel
            id="diagnostics"
            activeValue={activeTab}
            idPrefix={tabsIdPrefix}
            className="min-w-0"
          >
            {analysis ? (
              <DiagnosticsPanel
                analysis={analysis}
                selectedEventId={selectedEventId}
                onSelectEvent={handleSelectEventId}
              />
            ) : null}
          </TabPanel>

          <TabPanel
            id="metrics"
            activeValue={activeTab}
            idPrefix={tabsIdPrefix}
            className="min-w-0"
          >
            {metrics ? <MetricsBento metrics={metrics} /> : null}
          </TabPanel>
        </div>
      )}

      {/* User Manual / How to Use Modal */}
      <UserGuideDialog
        open={guideOpen}
        onClose={() => setGuideOpen(false)}
      />

      {/* Import Modal (preserves active trace if invalid) */}
      <Dialog
        open={importOpen}
        onClose={() => setImportOpen(false)}
        title="Import Agent Execution Trace"
        description="Upload a JSON/JSONL file, paste trace data, or load a sample trace. Invalid imports will not overwrite your current trace."
        size="lg"
      >
        <TraceImporter onImportSuccess={handleImportSuccess} />
      </Dialog>

      {/* Export Diagnostic Report Modal */}
      {trace && analysis && metrics ? (
        <ExportDialog
          open={exportOpen}
          onClose={() => setExportOpen(false)}
          trace={trace}
          analysis={analysis}
          metrics={metrics}
        />
      ) : null}

      {/* Mobile Inspector Modal */}
      <Dialog
        open={mobileInspectorOpen && Boolean(selectedEvent)}
        onClose={() => setMobileInspectorOpen(false)}
        title={selectedEvent ? `Event #${selectedEvent.index}: ${selectedEvent.name}` : 'Event Inspector'}
        size="lg"
        className="lg:hidden"
      >
        <ToolCallInspector
          event={selectedEvent}
          events={trace?.events ?? []}
          onSelectEvent={handleSelectEvent}
        />
      </Dialog>
    </AppShell>
  );
}

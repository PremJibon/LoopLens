'use client';

import React, { useId, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileCode2,
  FileText,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import {
  Badge,
  Button,
  CodeBlock,
  Dialog,
  TabPanel,
  Tabs,
  type TabItem,
} from '@/components/ui';
import type { TraceAnalysisResult } from '@/lib/trace/analyzer';
import {
  exportMarkdownReport,
  exportNormalizedJson,
  type TraceMetrics,
} from '@/lib/trace/exporters';
import type { NormalizedTrace } from '@/lib/trace/types';

export type ExportFormat = 'markdown' | 'json';

export interface ExportDialogProps {
  open: boolean;
  onClose: () => void;
  trace: NormalizedTrace;
  analysis: TraceAnalysisResult;
  metrics: TraceMetrics;
}

const FORMAT_TABS: TabItem[] = [
  {
    id: 'markdown',
    label: 'Markdown Report',
    icon: <FileText className="h-4 w-4" aria-hidden="true" />,
  },
  {
    id: 'json',
    label: 'Normalized JSON',
    icon: <FileCode2 className="h-4 w-4" aria-hidden="true" />,
  },
];

function sanitizeFilenameSegment(value: string): string {
  const cleaned = value.replace(/[^a-zA-Z0-9_-]/g, '-').replace(/-+/g, '-');
  const trimmed = cleaned.replace(/^-|-$/g, '').slice(0, 48);
  return trimmed || 'trace';
}

/**
 * Accessible export modal for previewing, copying, and downloading
 * evidence-backed Markdown diagnostic reports or Normalized JSON traces
 * with optional sensitive-key redaction.
 */
export function ExportDialog({
  open,
  onClose,
  trace,
  analysis,
  metrics,
}: ExportDialogProps) {
  const tabsIdPrefix = useId();
  const redactCheckboxId = useId();
  const [format, setFormat] = useState<ExportFormat>('markdown');
  const [redactSecrets, setRedactSecrets] = useState<boolean>(true);
  const [copied, setCopied] = useState<boolean>(false);

  const exportedContent = useMemo(() => {
    if (format === 'markdown') {
      return exportMarkdownReport(trace, analysis, metrics, { redactSecrets });
    }
    return exportNormalizedJson(trace, { redactSecrets, pretty: true });
  }, [format, trace, analysis, metrics, redactSecrets]);

  const filename = useMemo(() => {
    const safeId = sanitizeFilenameSegment(trace.id);
    return format === 'markdown'
      ? `looplens-report-${safeId}.md`
      : `looplens-trace-${safeId}.json`;
  }, [format, trace.id]);

  const handleFormatChange = (next: string) => {
    if (next === 'markdown' || next === 'json') {
      setFormat(next);
      setCopied(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(exportedContent);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable (e.g., insecure context); fail silently
    }
  };

  const handleDownload = () => {
    const mimeType =
      format === 'markdown'
        ? 'text/markdown;charset=utf-8'
        : 'application/json;charset=utf-8';
    const blob = new Blob([exportedContent], { type: mimeType });
    const url = URL.createObjectURL(blob);
    try {
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = filename;
      anchor.rel = 'noopener';
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
    } finally {
      URL.revokeObjectURL(url);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="lg"
      title="Export Diagnostic Report"
      description="Preview, copy, or download a local-first diagnostic report or normalized trace."
      footer={
        <div className="flex flex-wrap items-center justify-between gap-3 w-full">
          <span className="text-xs font-mono text-muted-foreground truncate">
            {filename}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="md"
              onClick={handleCopy}
              leftIcon={
                copied ? (
                  <Check className="h-4 w-4 text-accent" aria-hidden="true" />
                ) : (
                  <Copy className="h-4 w-4" aria-hidden="true" />
                )
              }
            >
              {copied ? 'Copied' : 'Copy to Clipboard'}
            </Button>
            <Button
              variant="primary"
              size="md"
              onClick={handleDownload}
              leftIcon={<Download className="h-4 w-4" aria-hidden="true" />}
            >
              {format === 'markdown' ? 'Download .md' : 'Download .json'}
            </Button>
          </div>
        </div>
      }
    >
      <div className="flex flex-col gap-4 min-w-0">
        {/* Format Selector Tabs */}
        <Tabs
          items={FORMAT_TABS}
          value={format}
          onValueChange={handleFormatChange}
          variant="pill"
          ariaLabel="Export format"
          idPrefix={tabsIdPrefix}
        />

        {/* Sensitive Key Redaction Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-muted/60 px-3 py-2.5">
          <label
            htmlFor={redactCheckboxId}
            className="flex items-center gap-3 min-h-11 sm:min-h-0 cursor-pointer select-none text-sm text-foreground"
          >
            <input
              id={redactCheckboxId}
              type="checkbox"
              checked={redactSecrets}
              onChange={(e) => {
                setRedactSecrets(e.target.checked);
                setCopied(false);
              }}
              className="h-4 w-4 rounded-sm border border-border bg-background accent-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring cursor-pointer"
            />
            <span>Redact sensitive keys (API keys, tokens)</span>
          </label>

          <Badge
            variant={redactSecrets ? 'success' : 'warning'}
            icon={
              redactSecrets ? (
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
              )
            }
          >
            {redactSecrets ? 'Redacted' : 'Unredacted'}
          </Badge>
        </div>

        {/* Live Preview */}
        <TabPanel
          idPrefix={tabsIdPrefix}
          id={format}
          activeValue={format}
          className="min-w-0"
        >
          <CodeBlock
            code={exportedContent}
            language={format === 'markdown' ? 'markdown' : 'json'}
            label={filename}
            maxLines={20}
            maxChars={4000}
          />
        </TabPanel>
      </div>
    </Dialog>
  );
}

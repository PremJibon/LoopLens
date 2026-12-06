'use client';

import React, { useId, useRef, useState } from 'react';
import {
  AlertTriangle,
  FileCode2,
  FileUp,
  Play,
  Upload,
  X,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui';
import { cn } from '@/components/ui/cn';
import { MAX_TRACE_BYTES, checkByteSize } from '@/lib/security/sanitize';
import { importTrace } from '@/lib/trace/normalizer';
import { SAMPLE_TRACES, type SampleTrace } from '@/lib/trace/samples';
import type { NormalizedTrace, TraceImportError } from '@/lib/trace/types';

export interface TraceImporterProps {
  onImportSuccess: (trace: NormalizedTrace) => void;
  hasActiveTrace?: boolean;
  className?: string;
}

const ACCEPTED_EXTENSIONS = new Set(['.json', '.jsonl', '.txt']);
const MAX_MB = Math.round(MAX_TRACE_BYTES / (1024 * 1024));

function hasAcceptedExtension(fileName: string): boolean {
  const lower = fileName.toLowerCase();
  for (const ext of ACCEPTED_EXTENSIONS) {
    if (lower.endsWith(ext)) {
      return true;
    }
  }
  return false;
}

/**
 * Local-first TraceImporter supporting file drag-and-drop / file picker,
 * raw JSON/JSONL paste import, and curated sample trace quick-loads.
 * Failed imports surface an inline error banner without disturbing any active trace.
 */
export function TraceImporter({
  onImportSuccess,
  hasActiveTrace = false,
  className,
}: TraceImporterProps) {
  const fileInputId = useId();
  const textareaId = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [pasteValue, setPasteValue] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [isReadingFile, setIsReadingFile] = useState(false);
  const [importError, setImportError] = useState<TraceImportError | null>(null);

  const runImport = (raw: string, title?: string) => {
    const result = importTrace(raw, title ? { title } : undefined);
    if (!result.ok) {
      setImportError(result.error);
      return;
    }
    setImportError(null);
    onImportSuccess(result.data);
  };

  const handleFile = async (file: File) => {
    if (file.name && !hasAcceptedExtension(file.name)) {
      setImportError({
        code: 'UNSUPPORTED_FORMAT',
        message: `Unsupported file type "${file.name}". Please upload a .json, .jsonl, or .txt trace file.`,
      });
      return;
    }

    const sizeCheck = checkByteSize(file);
    if (!sizeCheck.ok) {
      setImportError({
        code: 'SIZE_LIMIT_EXCEEDED',
        message: sizeCheck.error,
      });
      return;
    }

    setIsReadingFile(true);
    try {
      const content = await file.text();
      runImport(content);
    } catch {
      setImportError({
        code: 'PARSE_ERROR',
        message: `Failed to read file "${file.name}".`,
      });
    } finally {
      setIsReadingFile(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void handleFile(file);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void handleFile(file);
    }
  };

  const handlePasteSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    runImport(pasteValue);
  };

  const handleSampleLoad = (sample: SampleTrace) => {
    runImport(sample.raw, sample.title);
  };

  return (
    <div className={cn('flex flex-col gap-4 min-w-0', className)}>
      {importError ? (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 rounded-lg border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-foreground min-w-0"
        >
          <div className="flex items-start gap-2.5 min-w-0">
            <AlertTriangle
              className="h-4 w-4 text-destructive shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div className="flex flex-col gap-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-destructive">
                  Import failed
                </span>
                <Badge variant="error">{importError.code}</Badge>
                {importError.line !== undefined ? (
                  <span className="text-xs font-mono text-muted-foreground tabular-nums">
                    Line {importError.line}
                  </span>
                ) : null}
              </div>
              <p className="text-sm text-foreground break-words">
                {importError.message}
              </p>
              {importError.details && importError.details.length > 0 ? (
                <ul className="mt-1 list-disc pl-4 text-xs text-muted-foreground space-y-0.5">
                  {importError.details.slice(0, 5).map((detail, idx) => (
                    <li key={idx} className="break-words">
                      {detail}
                    </li>
                  ))}
                </ul>
              ) : null}
              {hasActiveTrace ? (
                <p className="text-xs text-muted-foreground mt-0.5">
                  Your current active trace was preserved.
                </p>
              ) : null}
            </div>
          </div>

          <Button
            variant="ghost"
            size="icon"
            onClick={() => setImportError(null)}
            aria-label="Dismiss import error"
            className="shrink-0"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      ) : null}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 min-w-0">
        {/* File Upload Dropzone */}
        <Card className="min-w-0">
          <CardHeader>
            <CardTitle>Upload Trace File</CardTitle>
            <CardDescription>
              Drop a JSON or JSONL execution log (max {MAX_MB} MB). Processed
              100% locally in your browser.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={cn(
                'flex flex-col items-center justify-center text-center rounded-lg border-2 border-dashed px-4 py-8 transition-colors duration-150 ease-out min-w-0',
                isDragging
                  ? 'border-accent bg-accent/10'
                  : 'border-border bg-muted/40 hover:border-muted-foreground'
              )}
            >
              <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-lg border border-border bg-card">
                <FileUp
                  className="h-5 w-5 text-info"
                  aria-hidden="true"
                />
              </div>
              <p className="text-sm font-medium text-foreground">
                Drag and drop a trace file here
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Supports <span className="font-mono">.json</span>,{' '}
                <span className="font-mono">.jsonl</span>, and{' '}
                <span className="font-mono">.txt</span>
              </p>

              <input
                ref={fileInputRef}
                id={fileInputId}
                type="file"
                accept=".json,.jsonl,.txt,application/json,text/plain"
                onChange={handleFileInputChange}
                className="sr-only"
                aria-label="Choose trace file"
              />

              <div className="mt-4">
                <Button
                  variant="secondary"
                  size="md"
                  loading={isReadingFile}
                  leftIcon={<Upload className="h-4 w-4" aria-hidden="true" />}
                  onClick={() => fileInputRef.current?.click()}
                >
                  Choose file
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Paste-to-Import */}
        <Card className="min-w-0">
          <CardHeader>
            <CardTitle>Paste Raw Trace</CardTitle>
            <CardDescription>
              Paste a JSON object, JSON event array, or newline-delimited JSONL
              stream.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handlePasteSubmit} className="flex flex-col gap-3 min-w-0">
              <label htmlFor={textareaId} className="sr-only">
                Paste JSON or JSONL trace payload
              </label>
              <textarea
                id={textareaId}
                value={pasteValue}
                onChange={(e) => setPasteValue(e.target.value)}
                rows={5}
                placeholder={'{\n  "events": [\n    { "type": "tool_call", "name": "search_database", "status": "success" }\n  ]\n}'}
                className="w-full min-w-0 rounded-md border border-border bg-muted px-3 py-2 font-mono text-xs sm:text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring resize-y"
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-muted-foreground">
                  Untrusted input is sanitized &amp; validated locally.
                </span>
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  leftIcon={<FileCode2 className="h-4 w-4" aria-hidden="true" />}
                >
                  Import Trace
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>

      {/* Quick-Load Sample Traces */}
      <Card className="min-w-0">
        <CardHeader>
          <CardTitle>Sample Forensic Traces</CardTitle>
          <CardDescription>
            Load a built-in trace to explore loop detection, retry storms, and
            healthy multi-step runs.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 min-w-0">
            {SAMPLE_TRACES.map((sample) => (
              <div
                key={sample.id}
                className="flex flex-col justify-between gap-3 rounded-md border border-border bg-muted/40 p-3.5 min-w-0"
              >
                <div className="flex flex-col gap-1.5 min-w-0">
                  <div className="flex items-start justify-between gap-2 min-w-0">
                    <h4 className="text-sm font-semibold text-foreground break-words min-w-0">
                      {sample.title}
                    </h4>
                    <Badge variant="info" className="shrink-0 font-mono">
                      {sample.format === 'generic-jsonl' ? 'JSONL' : 'JSON'}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground break-words">
                    {sample.description}
                  </p>
                </div>

                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => handleSampleLoad(sample)}
                  leftIcon={<Play className="h-3.5 w-3.5" aria-hidden="true" />}
                  className="w-full justify-center"
                >
                  Load {sample.id}
                </Button>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

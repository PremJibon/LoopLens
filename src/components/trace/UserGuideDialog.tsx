'use client';

import React from 'react';
import {
  Activity,
  AlertTriangle,
  BookOpen,
  Download,
  FileUp,
  Play,
  Repeat,
  ShieldCheck,
} from 'lucide-react';
import { Badge, Card, CardContent, Dialog } from '@/components/ui';

export interface UserGuideDialogProps {
  open: boolean;
  onClose: () => void;
}

const STEPS = [
  {
    step: '1. Import a Trace',
    icon: <FileUp className="h-4 w-4" aria-hidden="true" />,
    description:
      'Upload a .json or .jsonl execution trace (up to 10 MB), paste raw trace data, or click one of the 3 built-in sample traces to explore immediately.',
  },
  {
    step: '2. Inspect Timeline & Tool Calls',
    icon: <Activity className="h-4 w-4" aria-hidden="true" />,
    description:
      'Filter events by search text, status, or event type. Click any row (or use Arrow keys) to inspect its inputs, outputs, errors, timestamps, and parent/child links.',
  },
  {
    step: '3. Review Loops & Failures',
    icon: <Repeat className="h-4 w-4" aria-hidden="true" />,
    description:
      'Open the Loop & Failure Diagnostics tab to see confirmed infinite loops vs. normal transient retries, dangling parent IDs, out-of-order timestamps, and bottlenecks. Click any #index pill to jump straight to that event.',
  },
  {
    step: '4. Replay & Check Metrics',
    icon: <Play className="h-4 w-4" aria-hidden="true" />,
    description:
      'Use Play, Pause, Next, Previous, Reset, and Speed (0.5x–4x) to step through recorded events visually, and review data-supported counts in the Metrics tab.',
  },
  {
    step: '5. Export Diagnostic Report',
    icon: <Download className="h-4 w-4" aria-hidden="true" />,
    description:
      'Click Export Report to copy or download a Markdown diagnostic report or Normalized JSON with automatic secret-key redaction.',
  },
];

/**
 * Accessible "How to Use" manual modal explaining the problem LoopLens solves
 * and step-by-step instructions for debugging AI agent traces.
 */
export function UserGuideDialog({ open, onClose }: UserGuideDialogProps) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="LoopLens User Manual"
      description="What problem LoopLens solves and how to debug AI agent runs step by step."
      size="lg"
    >
      <div className="space-y-4">
        <Card>
          <CardContent className="space-y-2 py-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="warning" icon={<AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />}>
                The Problem
              </Badge>
              <Badge variant="success" icon={<ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />}>
                100% Local-First
              </Badge>
            </div>
            <p className="text-sm text-foreground leading-relaxed">
              When an AI agent fails, it rarely throws a simple stack trace. Instead, it gets stuck
              calling the same tool repeatedly, burns through retry storms, or fails silently across
              nested steps. <strong>LoopLens</strong> turns raw JSON/JSONL agent logs into a visual,
              evidence-based forensic workspace directly in your browser—never executing imported code
              and never uploading your traces.
            </p>
          </CardContent>
        </Card>

        <div className="space-y-2">
          <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-foreground">
            <BookOpen className="h-4 w-4" aria-hidden="true" />
            Step-by-Step Guide
          </h3>
          <ol className="space-y-2.5">
            {STEPS.map((item) => (
              <li
                key={item.step}
                className="rounded-md border-2 border-border bg-card p-3 shadow-[var(--shadow-brutal-sm)]"
              >
                <div className="flex items-center gap-2 font-bold text-sm text-foreground">
                  {item.icon}
                  <span>{item.step}</span>
                </div>
                <p className="mt-1 text-xs sm:text-sm text-muted-foreground leading-relaxed">
                  {item.description}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </Dialog>
  );
}

import React from 'react';
import {
  AlertOctagon,
  Brain,
  CheckCircle2,
  CircleDot,
  Clock,
  HelpCircle,
  PackageCheck,
  Play,
  RotateCw,
  Sparkles,
  Square,
  Wrench,
  XCircle,
} from 'lucide-react';
import type { BadgeVariant } from '@/components/ui';
import type { EventStatus, EventType } from '@/lib/trace/types';

export interface StatusDisplayConfig {
  label: string;
  variant: BadgeVariant;
  icon: React.ReactNode;
}

export interface EventTypeDisplayConfig {
  label: string;
  variant: BadgeVariant;
  icon: React.ReactNode;
}

export const EVENT_STATUS_CONFIG: Record<EventStatus, StatusDisplayConfig> = {
  success: {
    label: 'Success',
    variant: 'success',
    icon: <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />,
  },
  error: {
    label: 'Error',
    variant: 'error',
    icon: <XCircle className="h-3.5 w-3.5" aria-hidden="true" />,
  },
  pending: {
    label: 'Pending',
    variant: 'warning',
    icon: <Clock className="h-3.5 w-3.5" aria-hidden="true" />,
  },
  unknown: {
    label: 'Unknown',
    variant: 'neutral',
    icon: <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />,
  },
};

export const EVENT_TYPE_CONFIG: Record<EventType, EventTypeDisplayConfig> = {
  agent_start: {
    label: 'Agent Start',
    variant: 'info',
    icon: <Play className="h-3 w-3" aria-hidden="true" />,
  },
  agent_end: {
    label: 'Agent End',
    variant: 'neutral',
    icon: <Square className="h-3 w-3" aria-hidden="true" />,
  },
  llm_call: {
    label: 'LLM Call',
    variant: 'info',
    icon: <Sparkles className="h-3 w-3" aria-hidden="true" />,
  },
  tool_call: {
    label: 'Tool Call',
    variant: 'info',
    icon: <Wrench className="h-3 w-3" aria-hidden="true" />,
  },
  tool_result: {
    label: 'Tool Result',
    variant: 'neutral',
    icon: <PackageCheck className="h-3 w-3" aria-hidden="true" />,
  },
  error: {
    label: 'Error',
    variant: 'error',
    icon: <AlertOctagon className="h-3 w-3" aria-hidden="true" />,
  },
  retry: {
    label: 'Retry',
    variant: 'warning',
    icon: <RotateCw className="h-3 w-3" aria-hidden="true" />,
  },
  thought: {
    label: 'Thought',
    variant: 'neutral',
    icon: <Brain className="h-3 w-3" aria-hidden="true" />,
  },
  other: {
    label: 'Other',
    variant: 'neutral',
    icon: <CircleDot className="h-3 w-3" aria-hidden="true" />,
  },
};

export const ALL_EVENT_TYPES: readonly EventType[] = [
  'agent_start',
  'agent_end',
  'llm_call',
  'tool_call',
  'tool_result',
  'error',
  'retry',
  'thought',
  'other',
];

export const ALL_EVENT_STATUSES: readonly EventStatus[] = [
  'success',
  'error',
  'pending',
  'unknown',
];

/**
 * Formats a recorded duration in milliseconds.
 * Never fabricates a duration when undefined.
 */
export function formatDurationMs(durationMs: number): string {
  if (durationMs < 1000) {
    return `${Math.round(durationMs)} ms`;
  }
  return `${(durationMs / 1000).toFixed(2)} s`;
}

/**
 * Formats a recorded ISO timestamp into a compact UTC time string with ms.
 * Never fabricates a timestamp when undefined.
 */
export function formatTimestampIso(timestamp: string): string {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) {
    return timestamp;
  }
  return date.toISOString().replace('T', ' ').replace('Z', ' UTC');
}

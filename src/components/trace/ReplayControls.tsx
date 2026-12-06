'use client';

import React, { useEffect, useId, useState } from 'react';
import {
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
} from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui';
import { cn } from '@/components/ui/cn';
import type { NormalizedEvent } from '@/lib/trace/types';
import { EVENT_STATUS_CONFIG, EVENT_TYPE_CONFIG } from './eventDisplay';

export type ReplaySpeed = 0.5 | 1 | 2 | 4;

const REPLAY_SPEEDS: readonly ReplaySpeed[] = [0.5, 1, 2, 4];
const BASE_STEP_INTERVAL_MS = 1000;

export interface ReplayControlsProps {
  events: NormalizedEvent[];
  currentIndex: number;
  onStepChange: (index: number) => void;
  className?: string;
}

/**
 * Visual replay bar that steps strictly through recorded trace events.
 * Never executes agent code or external tools.
 */
export function ReplayControls({
  events,
  currentIndex,
  onStepChange,
  className,
}: ReplayControlsProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState<ReplaySpeed>(1);
  const speedSelectId = useId();
  const scrubberId = useId();

  const total = events.length;
  const hasEvents = total > 0;
  const activeIndex =
    hasEvents && currentIndex >= 0 && currentIndex < total ? currentIndex : -1;
  const displayStep = activeIndex >= 0 ? activeIndex + 1 : 0;
  const activeEvent = activeIndex >= 0 ? events[activeIndex] : null;
  const progressPercent =
    hasEvents && activeIndex >= 0
      ? Math.round(((activeIndex + 1) / total) * 100)
      : 0;

  useEffect(() => {
    if (!isPlaying || !hasEvents) {
      return;
    }

    const current = activeIndex < 0 ? 0 : activeIndex;
    if (current >= total - 1) {
      return;
    }

    const intervalMs = Math.max(125, Math.round(BASE_STEP_INTERVAL_MS / speed));
    const timer = window.setInterval(() => {
      const next = current + 1;
      onStepChange(next);
      if (next >= total - 1) {
        setIsPlaying(false);
      }
    }, intervalMs);

    return () => {
      window.clearInterval(timer);
    };
  }, [isPlaying, hasEvents, activeIndex, total, speed, onStepChange]);

  const handleTogglePlay = () => {
    if (!hasEvents) return;
    if (isPlaying) {
      setIsPlaying(false);
      return;
    }
    if (activeIndex < 0 || activeIndex >= total - 1) {
      onStepChange(0);
    }
    setIsPlaying(true);
  };

  const handlePrevious = () => {
    if (!hasEvents) return;
    setIsPlaying(false);
    const target = activeIndex <= 0 ? 0 : activeIndex - 1;
    onStepChange(target);
  };

  const handleNext = () => {
    if (!hasEvents) return;
    setIsPlaying(false);
    const target = activeIndex < 0 ? 0 : Math.min(total - 1, activeIndex + 1);
    onStepChange(target);
  };

  const handleReset = () => {
    if (!hasEvents) return;
    setIsPlaying(false);
    onStepChange(0);
  };

  const handleScrubberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!hasEvents) return;
    setIsPlaying(false);
    const next = Number(e.target.value);
    if (Number.isFinite(next) && next >= 0 && next < total) {
      onStepChange(next);
    }
  };

  const handleSpeedChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const parsed = Number(e.target.value) as ReplaySpeed;
    if (REPLAY_SPEEDS.includes(parsed)) {
      setSpeed(parsed);
    }
  };

  const canGoPrev = hasEvents && activeIndex > 0;
  const canGoNext = hasEvents && activeIndex < total - 1;
  const canReset = hasEvents && (activeIndex > 0 || isPlaying);

  return (
    <Card
      variant="default"
      className={cn('px-3 py-3 sm:px-4 sm:py-3', className)}
      role="region"
      aria-label="Trace replay controls"
    >
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Transport Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="icon"
              onClick={handleReset}
              disabled={!canReset}
              aria-label="Reset replay"
              title="Reset to first step"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
            </Button>

            <Button
              variant="secondary"
              size="icon"
              onClick={handlePrevious}
              disabled={!canGoPrev}
              aria-label="Previous step"
              title="Previous step"
            >
              <SkipBack className="h-4 w-4" aria-hidden="true" />
            </Button>

            <Button
              variant="primary"
              size="icon"
              onClick={handleTogglePlay}
              disabled={!hasEvents}
              aria-label={isPlaying ? 'Pause replay' : 'Play replay'}
              title={isPlaying ? 'Pause replay' : 'Play replay'}
            >
              {isPlaying ? (
                <Pause className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Play className="h-4 w-4" aria-hidden="true" />
              )}
            </Button>

            <Button
              variant="secondary"
              size="icon"
              onClick={handleNext}
              disabled={!canGoNext}
              aria-label="Next step"
              title="Next step"
            >
              <SkipForward className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>

          {/* Step Counter & Speed Selector */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <span
              className="font-mono text-xs sm:text-sm font-medium text-foreground tabular-nums"
              aria-live="polite"
            >
              Step {displayStep} of {total}
            </span>

            <div className="flex items-center gap-1.5">
              <label
                htmlFor={speedSelectId}
                className="text-xs text-muted-foreground sr-only"
              >
                Playback speed
              </label>
              <select
                id={speedSelectId}
                value={speed}
                onChange={handleSpeedChange}
                disabled={!hasEvents}
                aria-label="Playback speed"
                className={cn(
                  'min-h-11 sm:min-h-9 rounded-md border border-border bg-secondary px-2.5 py-1.5',
                  'font-mono text-xs font-medium text-on-secondary tabular-nums',
                  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
                  'disabled:opacity-50 disabled:pointer-events-none cursor-pointer'
                )}
              >
                {REPLAY_SPEEDS.map((s) => (
                  <option key={s} value={s}>
                    {s}x
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Scrubber & Progress Bar */}
        <div className="flex flex-col gap-1.5 min-w-0">
          <div className="relative flex items-center gap-3 min-w-0">
            <label htmlFor={scrubberId} className="sr-only">
              Replay step scrubber
            </label>
            <input
              id={scrubberId}
              type="range"
              min={0}
              max={Math.max(0, total - 1)}
              value={activeIndex >= 0 ? activeIndex : 0}
              onChange={handleScrubberChange}
              disabled={!hasEvents}
              aria-label="Replay step scrubber"
              aria-valuemin={hasEvents ? 1 : 0}
              aria-valuemax={total}
              aria-valuenow={displayStep}
              className={cn(
                'w-full h-2 rounded-sm appearance-none bg-muted accent-accent cursor-pointer',
                'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
                'disabled:opacity-50 disabled:cursor-not-allowed'
              )}
            />
          </div>

          <div
            className="h-1 w-full rounded-sm bg-muted overflow-hidden"
            aria-hidden="true"
          >
            <div
              className="h-full bg-accent transition-[width] duration-150 ease-out"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          {activeEvent ? (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 min-w-0">
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-mono text-xs text-muted-foreground tabular-nums shrink-0">
                  #{activeEvent.index}
                </span>
                <span className="text-xs font-medium text-foreground truncate">
                  {activeEvent.name}
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <Badge
                  variant={EVENT_TYPE_CONFIG[activeEvent.type].variant}
                  icon={EVENT_TYPE_CONFIG[activeEvent.type].icon}
                >
                  {EVENT_TYPE_CONFIG[activeEvent.type].label}
                </Badge>
                <Badge
                  variant={EVENT_STATUS_CONFIG[activeEvent.status].variant}
                  icon={EVENT_STATUS_CONFIG[activeEvent.status].icon}
                >
                  {EVENT_STATUS_CONFIG[activeEvent.status].label}
                </Badge>
              </div>
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">
              {hasEvents
                ? 'Press Play or Next to step through recorded events.'
                : 'No events recorded in this trace.'}
            </p>
          )}
        </div>
      </div>
    </Card>
  );
}

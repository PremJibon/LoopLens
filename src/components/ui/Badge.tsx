import React from 'react';
import { cn } from './cn';

export type BadgeVariant = 'success' | 'error' | 'warning' | 'info' | 'neutral';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  icon?: React.ReactNode;
  children: React.ReactNode;
}

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  success: 'bg-accent text-on-accent border-border',
  error: 'bg-destructive text-on-destructive border-border',
  warning: 'bg-warning text-on-warning border-border',
  info: 'bg-info text-on-info border-border',
  neutral: 'bg-muted text-foreground border-border',
};

/**
 * Status and event-type Badge primitive.
 * Always pairs semantic color with explicit text (and optional Lucide icon)
 * so status is never communicated by color alone.
 */
export function Badge({
  variant = 'neutral',
  icon,
  children,
  className,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-sm border-2 px-2 py-0.5 text-xs font-bold leading-tight whitespace-nowrap shadow-[var(--shadow-brutal-sm)]',
        VARIANT_CLASSES[variant],
        className
      )}
      {...props}
    >
      {icon ? (
        <span className="inline-flex shrink-0 items-center" aria-hidden="true">
          {icon}
        </span>
      ) : null}
      <span>{children}</span>
    </span>
  );
}

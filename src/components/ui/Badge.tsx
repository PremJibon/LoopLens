import React from 'react';
import { cn } from './cn';

export type BadgeVariant = 'success' | 'error' | 'warning' | 'info' | 'neutral';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  icon?: React.ReactNode;
  children: React.ReactNode;
}

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  success: 'bg-accent/15 text-accent border-accent/40',
  error: 'bg-destructive/15 text-destructive border-destructive/40',
  warning: 'bg-warning/15 text-warning border-warning/40',
  info: 'bg-info/15 text-info border-info/40',
  neutral: 'bg-muted text-muted-foreground border-border',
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
        'inline-flex items-center gap-1.5 rounded-sm border px-2 py-0.5 text-xs font-medium leading-tight whitespace-nowrap',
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

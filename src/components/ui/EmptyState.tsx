import React from 'react';
import { AlertTriangle, Inbox } from 'lucide-react';
import { cn } from './cn';

export type EmptyStateVariant = 'empty' | 'error';

export interface EmptyStateProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: EmptyStateVariant;
  title: string;
  description: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
}

/**
 * Explicit Empty / Error state container with optional actionable CTA slot.
 */
export function EmptyState({
  variant = 'empty',
  title,
  description,
  icon,
  action,
  className,
  ...props
}: EmptyStateProps) {
  const isError = variant === 'error';
  const defaultIcon = isError ? (
    <AlertTriangle className="h-6 w-6 text-destructive" aria-hidden="true" />
  ) : (
    <Inbox className="h-6 w-6 text-muted-foreground" aria-hidden="true" />
  );

  return (
    <div
      role={isError ? 'alert' : 'status'}
      className={cn(
        'flex flex-col items-center justify-center text-center rounded-lg border px-6 py-10 sm:py-12 min-w-0',
        isError
          ? 'bg-destructive/5 border-destructive/40'
          : 'bg-card border-border',
        className
      )}
      {...props}
    >
      <div
        className={cn(
          'mb-4 flex h-12 w-12 items-center justify-center rounded-lg border',
          isError
            ? 'bg-destructive/15 border-destructive/30'
            : 'bg-muted border-border'
        )}
        aria-hidden="true"
      >
        {icon ?? defaultIcon}
      </div>
      <h2 className="text-base sm:text-lg font-semibold text-foreground">{title}</h2>
      <p className="mt-1.5 max-w-md text-sm text-muted-foreground break-words">
        {description}
      </p>
      {action ? (
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {action}
        </div>
      ) : null}
    </div>
  );
}

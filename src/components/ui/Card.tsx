import React from 'react';
import { cn } from './cn';

export type CardVariant = 'default' | 'elevated' | 'interactive';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: CardVariant;
}

const VARIANT_CLASSES: Record<CardVariant, string> = {
  default: 'bg-card text-card-foreground border border-border rounded-lg',
  elevated: 'bg-primary text-on-primary border border-border rounded-lg shadow-sm',
  interactive:
    'bg-card text-card-foreground border border-border rounded-lg transition-colors duration-150 ease-out hover:border-muted-foreground/80',
};

/**
 * Bento grid container Card primitive.
 */
export function Card({ variant = 'default', className, children, ...props }: CardProps) {
  return (
    <div className={cn('min-w-0', VARIANT_CLASSES[variant], className)} {...props}>
      {children}
    </div>
  );
}

export function CardHeader({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('flex flex-col gap-1 px-4 py-3 sm:px-5 sm:py-4 border-b border-border/60', className)}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardTitle({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3
      className={cn('text-sm sm:text-base font-semibold text-card-foreground tracking-tight', className)}
      {...props}
    >
      {children}
    </h3>
  );
}

export function CardDescription({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p className={cn('text-xs sm:text-sm text-muted-foreground', className)} {...props}>
      {children}
    </p>
  );
}

export function CardContent({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn('p-4 sm:p-5 min-w-0', className)} {...props}>
      {children}
    </div>
  );
}

export function CardFooter({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('flex items-center gap-2 px-4 py-3 sm:px-5 border-t border-border/60', className)}
      {...props}
    >
      {children}
    </div>
  );
}

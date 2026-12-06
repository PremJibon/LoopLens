'use client';

import React, { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';
import { cn } from './cn';
import { Button } from './Button';

export type DialogSize = 'sm' | 'md' | 'lg';

export interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  size?: DialogSize;
  children: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
}

const SIZE_CLASSES: Record<DialogSize, string> = {
  sm: 'max-w-md',
  md: 'max-w-xl',
  lg: 'max-w-3xl',
};

/**
 * Accessible modal Dialog with Escape key handling, backdrop click-to-close,
 * focus management, and subtle glassmorphism surface reserved for overlays.
 */
export function Dialog({
  open,
  onClose,
  title,
  description,
  size = 'md',
  children,
  footer,
  className,
}: DialogProps) {
  const titleId = useId();
  const descriptionId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;

    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onClose();
      }
    };

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', handleKeyDown);

    // Move focus into the dialog panel on open
    panelRef.current?.focus();

    return () => {
      document.body.style.overflow = originalOverflow;
      document.removeEventListener('keydown', handleKeyDown);
      previousFocusRef.current?.focus();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="presentation"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-[var(--surface-backdrop)] transition-opacity duration-150"
        aria-hidden="true"
        onClick={onClose}
      />

      {/* Dialog Panel */}
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        tabIndex={-1}
        className={cn(
          'relative z-10 w-full flex flex-col max-h-[90dvh] sm:max-h-[85dvh]',
          'glass-surface border border-border rounded-t-lg sm:rounded-lg shadow-lg',
          'text-foreground outline-none',
          SIZE_CLASSES[size],
          className
        )}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-4 py-3.5 sm:px-6 sm:py-4 border-b border-border/70">
          <div className="min-w-0">
            <h2
              id={titleId}
              className="text-base sm:text-lg font-semibold text-foreground break-words"
            >
              {title}
            </h2>
            {description ? (
              <p
                id={descriptionId}
                className="mt-1 text-xs sm:text-sm text-muted-foreground break-words"
              >
                {description}
              </p>
            ) : null}
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            aria-label="Close dialog"
            className="-mr-1 shrink-0 text-muted-foreground hover:text-foreground"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-6 min-w-0">
          {children}
        </div>

        {/* Footer */}
        {footer ? (
          <div className="flex flex-wrap items-center justify-end gap-2 px-4 py-3 sm:px-6 border-t border-border/70">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
}

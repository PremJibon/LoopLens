'use client';

import React, { useId, useRef } from 'react';
import { cn } from './cn';

export type TabsVariant = 'underline' | 'pill';

export interface TabItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
  badge?: React.ReactNode;
  disabled?: boolean;
}

export interface TabsProps {
  items: TabItem[];
  value: string;
  onValueChange: (value: string) => void;
  variant?: TabsVariant;
  ariaLabel?: string;
  idPrefix?: string;
  className?: string;
}

/**
 * Accessible Tabs navigation with underline and pill variants.
 * Supports Left/Right/Home/End arrow keys and Enter/Space selection.
 */
export function Tabs({
  items,
  value,
  onValueChange,
  variant = 'underline',
  ariaLabel = 'View navigation',
  idPrefix,
  className,
}: TabsProps) {
  const generatedId = useId();
  const prefix = idPrefix ?? generatedId;
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    const enabledIndices = items
      .map((item, idx) => (item.disabled ? -1 : idx))
      .filter((idx) => idx !== -1);

    if (enabledIndices.length === 0) return;

    const currentPos = enabledIndices.indexOf(index);
    let nextIndex: number | undefined;

    if (event.key === 'ArrowRight') {
      nextIndex = enabledIndices[(currentPos + 1) % enabledIndices.length];
    } else if (event.key === 'ArrowLeft') {
      nextIndex =
        enabledIndices[(currentPos - 1 + enabledIndices.length) % enabledIndices.length];
    } else if (event.key === 'Home') {
      nextIndex = enabledIndices[0];
    } else if (event.key === 'End') {
      nextIndex = enabledIndices[enabledIndices.length - 1];
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      const targetItem = items[index];
      if (targetItem && !targetItem.disabled) {
        onValueChange(targetItem.id);
      }
      return;
    }

    if (nextIndex !== undefined) {
      event.preventDefault();
      tabRefs.current[nextIndex]?.focus();
      const nextItem = items[nextIndex];
      if (nextItem) {
        onValueChange(nextItem.id);
      }
    }
  };

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        'flex items-center max-w-full',
        variant === 'underline'
          ? 'gap-1 overflow-x-auto border-b-2 border-border'
          : 'flex-wrap gap-1.5 rounded-md bg-muted p-1.5 border-2 border-border shadow-[var(--shadow-brutal-sm)]',
        className
      )}
    >
      {items.map((item, index) => {
        const isActive = item.id === value;
        const tabId = `${prefix}-tab-${item.id}`;
        const panelId = `${prefix}-panel-${item.id}`;

        return (
          <button
            key={item.id}
            ref={(el) => {
              tabRefs.current[index] = el;
            }}
            id={tabId}
            role="tab"
            type="button"
            aria-selected={isActive}
            aria-controls={panelId}
            tabIndex={isActive ? 0 : -1}
            disabled={item.disabled}
            onClick={() => {
              if (!item.disabled) onValueChange(item.id);
            }}
            onKeyDown={(e) => handleKeyDown(e, index)}
            className={cn(
              'inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-medium shrink-0',
              'min-h-11 sm:min-h-9 px-3 py-1.5 cursor-pointer select-none',
              'transition-[color,background-color,border-color] duration-150 ease-out',
              'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
              'disabled:opacity-50 disabled:pointer-events-none',
              variant === 'underline' && 'border-b-2 -mb-px rounded-t-sm',
              variant === 'underline' &&
                (isActive
                  ? 'border-accent text-foreground'
                  : 'border-transparent text-muted-foreground hover:text-foreground hover:border-border'),
              variant === 'pill' && 'rounded-sm border-2 font-bold',
              variant === 'pill' &&
                (isActive
                  ? 'bg-primary text-on-primary border-border shadow-[var(--shadow-brutal-sm)]'
                  : 'border-transparent text-muted-foreground hover:text-foreground hover:bg-card')
            )}
          >
            {item.icon ? (
              <span className="inline-flex shrink-0 items-center" aria-hidden="true">
                {item.icon}
              </span>
            ) : null}
            <span>{item.label}</span>
            {item.badge ? <span className="inline-flex shrink-0">{item.badge}</span> : null}
          </button>
        );
      })}
    </div>
  );
}

export interface TabPanelProps extends React.HTMLAttributes<HTMLDivElement> {
  id: string;
  activeValue: string;
  idPrefix: string;
  children: React.ReactNode;
}

export function TabPanel({
  id,
  activeValue,
  idPrefix,
  className,
  children,
  ...props
}: TabPanelProps) {
  const isActive = id === activeValue;
  if (!isActive) return null;

  return (
    <div
      id={`${idPrefix}-panel-${id}`}
      role="tabpanel"
      aria-labelledby={`${idPrefix}-tab-${id}`}
      tabIndex={0}
      className={cn('min-w-0 focus-visible:outline-2 focus-visible:outline-ring', className)}
      {...props}
    >
      {children}
    </div>
  );
}

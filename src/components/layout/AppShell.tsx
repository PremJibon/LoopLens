import React from 'react';
import { ScanSearch } from 'lucide-react';
import { cn } from '@/components/ui/cn';

export interface AppShellProps {
  headerActions?: React.ReactNode;
  statusBadge?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

/**
 * Responsive application shell for LoopLens.
 * Guarantees zero horizontal overflow from 320px to 1920px via min-w-0
 * flex/grid constraints and responsive header wrapping.
 */
export function AppShell({
  headerActions,
  statusBadge,
  children,
  className,
}: AppShellProps) {
  return (
    <div className={cn('min-h-dvh flex flex-col bg-background text-foreground min-w-0', className)}>
      <a
        href="#main-workspace"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-on-primary focus:outline-2 focus:outline-ring"
      >
        Skip to workspace
      </a>

      <header className="sticky top-0 z-30 border-b-2 border-border bg-primary">
        <div className="mx-auto flex w-full max-w-[1600px] flex-wrap items-center justify-between gap-3 px-3 py-3 sm:px-6 lg:px-8">
          {/* Brand & Tagline */}
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border-2 border-border bg-card text-foreground shadow-[var(--shadow-brutal-sm)]"
              aria-hidden="true"
            >
              <ScanSearch className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-base sm:text-lg font-extrabold tracking-tight uppercase text-on-primary truncate">
                  LoopLens
                </span>
                {statusBadge}
              </div>
              <p className="hidden sm:block text-xs font-medium text-on-primary/80 truncate">
                Find out where your AI agent went wrong
              </p>
            </div>
          </div>

          {/* Action Slots (Import Trace / Sample / Clear) */}
          {headerActions ? (
            <nav
              aria-label="Trace actions"
              className="flex flex-wrap items-center gap-2 min-w-0"
            >
              {headerActions}
            </nav>
          ) : null}
        </div>
      </header>

      <main
        id="main-workspace"
        tabIndex={-1}
        className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col min-w-0 px-3 py-4 sm:px-6 sm:py-6 lg:px-8 outline-none"
      >
        {children}
      </main>
    </div>
  );
}

'use client';

import React, { useMemo, useState } from 'react';
import { Check, ChevronDown, ChevronUp, Copy } from 'lucide-react';
import { cn } from './cn';
import { Button } from './Button';

export type CodeBlockVariant = 'compact' | 'expanded';

export interface CodeBlockProps {
  code: unknown;
  language?: string;
  label?: string;
  variant?: CodeBlockVariant;
  maxLines?: number;
  maxChars?: number;
  className?: string;
}

function serializeCode(value: unknown): string {
  if (typeof value === 'string') return value;
  if (value === undefined) return 'undefined';
  if (value === null) return 'null';
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

/**
 * Token-styled CodeBlock viewer for JSON/text payloads.
 * Enforces line and character truncation with a "Show more" toggle
 * and a one-click Copy button for large payload safety.
 */
export function CodeBlock({
  code,
  language = 'json',
  label,
  variant = 'compact',
  maxLines = 16,
  maxChars = 2000,
  className,
}: CodeBlockProps) {
  const [expanded, setExpanded] = useState(variant === 'expanded');
  const [copied, setCopied] = useState(false);

  const formatted = useMemo(() => serializeCode(code), [code]);

  const { displayText, isTruncated, totalLines } = useMemo(() => {
    const lines = formatted.split('\n');
    const exceedsLines = lines.length > maxLines;
    const exceedsChars = formatted.length > maxChars;
    const truncated = !expanded && (exceedsLines || exceedsChars);

    if (!truncated) {
      return {
        displayText: formatted,
        isTruncated: exceedsLines || exceedsChars,
        totalLines: lines.length,
      };
    }

    let sliced = exceedsLines ? lines.slice(0, maxLines).join('\n') : formatted;
    if (sliced.length > maxChars) {
      sliced = `${sliced.slice(0, maxChars)}\n…`;
    }

    return {
      displayText: sliced,
      isTruncated: true,
      totalLines: lines.length,
    };
  }, [formatted, expanded, maxLines, maxChars]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(formatted);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable (e.g., insecure context); fail silently without throwing
    }
  };

  return (
    <div
      className={cn(
        'min-w-0 rounded-md border border-border bg-muted text-foreground overflow-hidden',
        className
      )}
    >
      {/* Toolbar */}
      <div className="flex items-center justify-between gap-2 px-3 py-1.5 border-b border-border/70 bg-primary/60">
        <div className="flex items-center gap-2 min-w-0">
          {label ? (
            <span className="text-xs font-medium text-foreground truncate">{label}</span>
          ) : null}
          <span className="text-xs font-mono text-muted-foreground uppercase">
            {language}
          </span>
          <span className="text-xs font-mono text-muted-foreground tabular-nums">
            {totalLines} {totalLines === 1 ? 'line' : 'lines'}
          </span>
        </div>

        <Button
          variant="ghost"
          size="sm"
          onClick={handleCopy}
          aria-label={copied ? 'Copied to clipboard' : 'Copy payload to clipboard'}
          leftIcon={
            copied ? (
              <Check className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
            ) : (
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            )
          }
          className="h-7 min-h-7 px-2 text-xs"
        >
          {copied ? 'Copied' : 'Copy'}
        </Button>
      </div>

      {/* Code Content */}
      <pre className="p-3 overflow-x-auto text-xs sm:text-sm font-mono leading-relaxed text-foreground whitespace-pre-wrap break-words">
        <code>{displayText}</code>
      </pre>

      {/* Truncation Toggle */}
      {isTruncated ? (
        <div className="flex items-center justify-center border-t border-border/70 bg-primary/40 px-3 py-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setExpanded((prev) => !prev)}
            rightIcon={
              expanded ? (
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              )
            }
            className="h-8 min-h-8 text-xs text-muted-foreground hover:text-foreground"
          >
            {expanded ? 'Show less' : `Show more (${totalLines} lines)`}
          </Button>
        </div>
      ) : null}
    </div>
  );
}

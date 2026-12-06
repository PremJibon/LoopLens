/**
 * Lightweight class-name concatenation utility for LoopLens UI primitives.
 */
export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}

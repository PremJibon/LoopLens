import { describe, expect, it } from 'vitest';
import {
  clearActiveTrace,
  clearAllStoredTraces,
  listRecentTraces,
  loadActiveTrace,
  loadTraceById,
  saveActiveTrace,
} from '@/lib/storage/traceStorage';
import { importTrace } from '@/lib/trace/normalizer';
import { SAMPLE_TRACES } from '@/lib/trace/samples';

describe('traceStorage (IndexedDB local persistence)', () => {
  it('gracefully handles environments where IndexedDB is unavailable without throwing', async () => {
    const sample = SAMPLE_TRACES[0];
    const parsed = importTrace(sample.raw, { title: sample.title });
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    await expect(saveActiveTrace(parsed.data)).resolves.toBeUndefined();
    await expect(loadActiveTrace()).resolves.toBeNull();
    await expect(listRecentTraces()).resolves.toEqual([]);
    await expect(loadTraceById(parsed.data.id)).resolves.toBeNull();
    await expect(clearActiveTrace()).resolves.toBeUndefined();
    await expect(clearAllStoredTraces()).resolves.toBeUndefined();
  });
});

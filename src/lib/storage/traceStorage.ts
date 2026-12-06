import type { NormalizedTrace } from '@/lib/trace/types';

const DB_NAME = 'looplens-forensics-db';
const DB_VERSION = 1;
const STORE_TRACES = 'traces';
const STORE_META = 'meta';
const ACTIVE_TRACE_KEY = 'active_trace_id';
const MAX_RECENT_TRACES = 5;

export interface StoredTraceSummary {
  id: string;
  title: string;
  sourceFormat: NormalizedTrace['sourceFormat'];
  totalEvents: number;
  importedAt: string;
}

function hasIndexedDb(): boolean {
  return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined';
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!hasIndexedDb()) {
      reject(new Error('IndexedDB is unavailable'));
      return;
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_TRACES)) {
        db.createObjectStore(STORE_TRACES, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META, { keyPath: 'key' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB'));
  });
}

function runTx<T>(
  db: IDBDatabase,
  storeNames: string[],
  mode: IDBTransactionMode,
  fn: (tx: IDBTransaction) => IDBRequest<T>
): Promise<T> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeNames, mode);
    const req = fn(tx);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('IndexedDB transaction error'));
  });
}

/**
 * Persists a normalized trace in IndexedDB, marks it as active,
 * and prunes stored traces beyond MAX_RECENT_TRACES.
 */
export async function saveActiveTrace(trace: NormalizedTrace): Promise<void> {
  if (!hasIndexedDb()) return;
  try {
    const db = await openDatabase();
    await runTx(db, [STORE_TRACES], 'readwrite', (tx) =>
      tx.objectStore(STORE_TRACES).put(trace)
    );
    await runTx(db, [STORE_META], 'readwrite', (tx) =>
      tx.objectStore(STORE_META).put({ key: ACTIVE_TRACE_KEY, value: trace.id })
    );

    const allTraces = await runTx<NormalizedTrace[]>(db, [STORE_TRACES], 'readonly', (tx) =>
      tx.objectStore(STORE_TRACES).getAll()
    );
    if (allTraces.length > MAX_RECENT_TRACES) {
      const sorted = [...allTraces].sort((a, b) =>
        b.importedAt.localeCompare(a.importedAt)
      );
      const toDelete = sorted.slice(MAX_RECENT_TRACES);
      for (const old of toDelete) {
        await runTx(db, [STORE_TRACES], 'readwrite', (tx) =>
          tx.objectStore(STORE_TRACES).delete(old.id)
        );
      }
    }
    db.close();
  } catch {
    // Gracefully ignore storage quota/privacy-mode errors
  }
}

/**
 * Loads the last active trace from IndexedDB, or null if none is active.
 */
export async function loadActiveTrace(): Promise<NormalizedTrace | null> {
  if (!hasIndexedDb()) return null;
  try {
    const db = await openDatabase();
    const meta = await runTx<{ key: string; value: string } | undefined>(
      db,
      [STORE_META],
      'readonly',
      (tx) => tx.objectStore(STORE_META).get(ACTIVE_TRACE_KEY)
    );
    if (!meta?.value) {
      db.close();
      return null;
    }
    const trace = await runTx<NormalizedTrace | undefined>(
      db,
      [STORE_TRACES],
      'readonly',
      (tx) => tx.objectStore(STORE_TRACES).get(meta.value)
    );
    db.close();
    return trace ?? null;
  } catch {
    return null;
  }
}

/**
 * Clears the active trace pointer without deleting recent trace history.
 */
export async function clearActiveTrace(): Promise<void> {
  if (!hasIndexedDb()) return;
  try {
    const db = await openDatabase();
    await runTx(db, [STORE_META], 'readwrite', (tx) =>
      tx.objectStore(STORE_META).delete(ACTIVE_TRACE_KEY)
    );
    db.close();
  } catch {
    // Ignore
  }
}

/**
 * Lists recent traces stored locally in IndexedDB, newest first.
 */
export async function listRecentTraces(): Promise<StoredTraceSummary[]> {
  if (!hasIndexedDb()) return [];
  try {
    const db = await openDatabase();
    const allTraces = await runTx<NormalizedTrace[]>(db, [STORE_TRACES], 'readonly', (tx) =>
      tx.objectStore(STORE_TRACES).getAll()
    );
    db.close();
    return [...allTraces]
      .sort((a, b) => b.importedAt.localeCompare(a.importedAt))
      .slice(0, MAX_RECENT_TRACES)
      .map((t) => ({
        id: t.id,
        title: t.metadata.title || t.id,
        sourceFormat: t.sourceFormat,
        totalEvents: t.metadata.totalEvents,
        importedAt: t.importedAt,
      }));
  } catch {
    return [];
  }
}

/**
 * Loads a specific trace by ID from IndexedDB and marks it active.
 */
export async function loadTraceById(id: string): Promise<NormalizedTrace | null> {
  if (!hasIndexedDb()) return null;
  try {
    const db = await openDatabase();
    const trace = await runTx<NormalizedTrace | undefined>(
      db,
      [STORE_TRACES],
      'readonly',
      (tx) => tx.objectStore(STORE_TRACES).get(id)
    );
    if (trace) {
      await runTx(db, [STORE_META], 'readwrite', (tx) =>
        tx.objectStore(STORE_META).put({ key: ACTIVE_TRACE_KEY, value: trace.id })
      );
    }
    db.close();
    return trace ?? null;
  } catch {
    return null;
  }
}

/**
 * Deletes all locally stored traces and active pointer from IndexedDB.
 */
export async function clearAllStoredTraces(): Promise<void> {
  if (!hasIndexedDb()) return;
  try {
    const db = await openDatabase();
    await runTx(db, [STORE_TRACES], 'readwrite', (tx) =>
      tx.objectStore(STORE_TRACES).clear()
    );
    await runTx(db, [STORE_META], 'readwrite', (tx) =>
      tx.objectStore(STORE_META).clear()
    );
    db.close();
  } catch {
    // Ignore
  }
}

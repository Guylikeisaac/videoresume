import type { Clip, Edit, FinishedVideo } from './types';

/** Drafts and the finished video live in this browser only (IndexedDB). */
export interface Draft {
  clips: Clip[];
  edit: Edit;
}

const open = () =>
  new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open('syncup-video-resume', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('kv');
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });

async function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest): Promise<T> {
  const db = await open();
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction('kv', mode);
    const req = fn(tx.objectStore('kv'));
    tx.oncomplete = () => { db.close(); resolve(req.result as T); };
    tx.onerror = tx.onabort = () => { db.close(); reject(tx.error); };
  });
}

/** Each profile keeps its own video. The first one has no prefix, so videos saved earlier are still found. */
let owner = '';
export const setOwner = (slug: string) => { owner = slug === 'kushagra' ? '' : slug + ':'; };

export const loadDraft = () => run<Draft | undefined>('readonly', (s) => s.get(owner + 'draft'));
export const saveDraft = (d: Draft) => run<void>('readwrite', (s) => s.put(d, owner + 'draft'));
export const loadFinished = () => run<FinishedVideo | undefined>('readonly', (s) => s.get(owner + 'finished'));
export const saveFinished = (v: FinishedVideo) => run<void>('readwrite', (s) => s.put(v, owner + 'finished'));
export const clearAll = () => run<void>('readwrite', (s) => { s.delete(owner + 'finished'); return s.delete(owner + 'draft'); });

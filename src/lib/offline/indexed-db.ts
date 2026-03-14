import { openDB, type IDBPDatabase } from 'idb';

const DB_NAME = 'estudoia-offline';
const DB_VERSION = 1;
const STORES = {
  flashcards: 'flashcards',
  resumos: 'resumos',
  sessions: 'sessions',
} as const;

export type OfflineFlashcard = {
  id: string;
  contentItemId: string;
  materialId: string;
  title: string;
  cards: Array<{ front: string; back: string }>;
  cachedAt: number;
};

export type OfflineResumo = {
  id: string;
  contentItemId: string;
  materialId: string;
  title: string;
  body: string;
  cachedAt: number;
};

export type OfflineSession = {
  id?: number; // autoIncrement do IndexedDB
  contentItemId: string;
  cardIndex: number;
  confidence: 'facil' | 'medio' | 'dificil';
  correct: boolean;
  durationSeconds: number;
  synced: boolean;
  createdAt: number;
};

async function getDB(): Promise<IDBPDatabase> {
  return openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(STORES.flashcards)) {
        db.createObjectStore(STORES.flashcards, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.resumos)) {
        db.createObjectStore(STORES.resumos, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.sessions)) {
        const sess = db.createObjectStore(STORES.sessions, { keyPath: 'id', autoIncrement: true });
        sess.createIndex('synced', 'synced', { unique: false });
      }
    },
  });
}

export async function cacheFlashcards(data: OfflineFlashcard): Promise<void> {
  const db = await getDB();
  await db.put(STORES.flashcards, { ...data, cachedAt: Date.now() });
}

export async function getCachedFlashcards(contentItemId: string): Promise<OfflineFlashcard | undefined> {
  const db = await getDB();
  const all = await db.getAll(STORES.flashcards);
  return all.find((f) => f.contentItemId === contentItemId);
}

export async function cacheResumo(data: OfflineResumo): Promise<void> {
  const db = await getDB();
  await db.put(STORES.resumos, { ...data, cachedAt: Date.now() });
}

export async function getCachedResumo(contentItemId: string): Promise<OfflineResumo | undefined> {
  const db = await getDB();
  const all = await db.getAll(STORES.resumos);
  return all.find((r) => r.contentItemId === contentItemId);
}

export async function saveOfflineSession(data: Omit<OfflineSession, 'id' | 'synced' | 'createdAt'>): Promise<void> {
  const db = await getDB();
  await db.add(STORES.sessions, {
    ...data,
    synced: false,
    createdAt: Date.now(),
  });
}

export async function getUnsyncedSessions(): Promise<OfflineSession[]> {
  const db = await getDB();
  return db.getAllFromIndex(STORES.sessions, 'synced', false);
}

export async function markSessionsSynced(ids: (string | number)[]): Promise<void> {
  const db = await getDB();
  const tx = db.transaction(STORES.sessions, 'readwrite');
  const store = tx.objectStore(STORES.sessions);
  for (const id of ids) {
    const item = await store.get(id);
    if (item) {
      await store.put({ ...item, synced: true });
    }
  }
  await tx.done;
}

export async function clearExpiredCache(maxAgeMs: number = 7 * 24 * 60 * 60 * 1000): Promise<void> {
  const db = await getDB();
  const cutoff = Date.now() - maxAgeMs;

  for (const store of [STORES.flashcards, STORES.resumos]) {
    const all = await db.getAll(store);
    for (const item of all) {
      if (item.cachedAt < cutoff) {
        await db.delete(store, item.id);
      }
    }
  }
}

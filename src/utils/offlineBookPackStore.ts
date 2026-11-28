import type { PracticeMcq } from '../types/bcs';

export interface OfflineBookQuestionPack {
  pdfId: string;
  quizQuestions: PracticeMcq[];
  mockQuestions: PracticeMcq[];
  updatedAt: string;
}

const DB_NAME = 'bcs-man-offline-study';
const STORE_NAME = 'book-packs';
const DB_VERSION = 1;

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('Offline storage is not available in this browser.'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'pdfId' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Could not open offline study storage.'));
  });
}

export async function readOfflineBookPack(pdfId: string): Promise<OfflineBookQuestionPack | null> {
  const db = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const request = db.transaction(STORE_NAME, 'readonly').objectStore(STORE_NAME).get(pdfId);
      request.onsuccess = () => resolve((request.result as OfflineBookQuestionPack | undefined) ?? null);
      request.onerror = () => reject(request.error || new Error('Could not load saved questions.'));
    });
  } finally {
    db.close();
  }
}

export async function saveOfflineBookPack(pack: OfflineBookQuestionPack): Promise<void> {
  const db = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, 'readwrite');
      transaction.objectStore(STORE_NAME).put(pack);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error || new Error('Could not save questions for offline use.'));
      transaction.onabort = () => reject(transaction.error || new Error('Offline save was interrupted.'));
    });
  } finally {
    db.close();
  }
}

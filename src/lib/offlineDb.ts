/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { QuestionDb } from '../types';

const DB_NAME = 'iti_quiz_db';
const DB_VERSION = 1;
const STORE_NAME = 'questions';

// Helper to open IndexedDB
function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = (e) => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'questionId' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

// Fallback using localStorage
function saveToLocalStorage(questions: QuestionDb[]) {
  try {
    localStorage.setItem('iti_local_questions_fallback', JSON.stringify(questions));
  } catch (e) {
    console.error('Failed to save to localStorage fallback:', e);
  }
}

function getFromLocalStorage(): QuestionDb[] {
  try {
    const data = localStorage.getItem('iti_local_questions_fallback');
    return data ? JSON.parse(data) : [];
  } catch (e) {
    console.error('Failed to read from localStorage fallback:', e);
    return [];
  }
}

export async function saveLocalQuestions(questions: QuestionDb[]): Promise<void> {
  // Always save to localStorage as a quick fallback and synchronous backup
  saveToLocalStorage(questions);

  try {
    const db = await openDB();
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    
    // Clear old items and write new ones
    await new Promise<void>((resolve, reject) => {
      const clearRequest = store.clear();
      clearRequest.onsuccess = () => resolve();
      clearRequest.onerror = () => reject(clearRequest.error);
    });

    for (const q of questions) {
      store.put(q);
    }

    return new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    console.warn('IndexedDB write failed, using localStorage fallback only:', err);
  }
}

export async function getLocalQuestions(): Promise<QuestionDb[]> {
  try {
    const db = await openDB();
    return new Promise<QuestionDb[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const request = store.getAll();
      request.onsuccess = () => {
        const list = request.result as QuestionDb[];
        if (list && list.length > 0) {
          resolve(list);
        } else {
          resolve(getFromLocalStorage());
        }
      };
      request.onerror = () => reject(request.error);
    });
  } catch (err) {
    console.warn('IndexedDB read failed, falling back to localStorage:', err);
    return getFromLocalStorage();
  }
}

export async function saveSingleLocalQuestion(q: QuestionDb): Promise<void> {
  // Update localStorage first
  const current = getFromLocalStorage();
  const index = current.findIndex(item => item.questionId === q.questionId);
  if (index !== -1) {
    current[index] = q;
  } else {
    current.push(q);
  }
  saveToLocalStorage(current);

  try {
    const db = await openDB();
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.put(q);
    return new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    console.warn('IndexedDB put failed:', err);
  }
}

export async function deleteSingleLocalQuestion(qId: string): Promise<void> {
  // Update localStorage first
  const current = getFromLocalStorage().filter(item => item.questionId !== qId);
  saveToLocalStorage(current);

  try {
    const db = await openDB();
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.delete(qId);
    return new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    console.warn('IndexedDB delete failed:', err);
  }
}

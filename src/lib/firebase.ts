/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { initializeApp } from 'firebase/app';
import { 
  getFirestore, 
  doc, 
  setDoc, 
  getDoc, 
  collection, 
  query, 
  where, 
  getDocs, 
  addDoc,
  orderBy,
  serverTimestamp
} from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import firebaseConfig from '../../firebase-applet-config.json';

// Initialize Firebase
const app = initializeApp(firebaseConfig);
// Pass the specific custom database ID from the config to avoid offline/not-found errors
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId || undefined);
const storage = getStorage(app);

// Simple mock user type compatible with App.tsx
export interface MockUser {
  uid: string;
}

export type AuthStateChangeCallback = (user: MockUser | null) => void;

// Session management
let currentUser: MockUser | null = null;
const listeners: AuthStateChangeCallback[] = [];

// Initialize session from localStorage on boot
const savedUid = localStorage.getItem('iti_quiz_session_uid');
if (savedUid) {
  currentUser = { uid: savedUid };
}

// Helper to notify listeners
function notifyListeners() {
  listeners.forEach((cb) => {
    try {
      cb(currentUser);
    } catch (e) {
      console.error('Error in auth state listener:', e);
    }
  });
}

// Mock auth object matching what the application expects
const auth = {
  get currentUser() {
    return currentUser;
  }
};

/**
 * Mock function for signInAnonymously to bypass Firebase Auth restrictions on Starter Tier.
 */
export async function signInAnonymously(authInstance: any): Promise<{ user: MockUser }> {
  let sessionUid = localStorage.getItem('iti_quiz_session_uid');
  if (!sessionUid) {
    sessionUid = 'session_' + Math.random().toString(36).substring(2, 11) + '_' + Date.now();
    localStorage.setItem('iti_quiz_session_uid', sessionUid);
  }
  
  currentUser = { uid: sessionUid };
  
  // Trigger listeners asynchronously to allow callers to receive response first,
  // mimicking authentic Firebase behavior.
  setTimeout(() => {
    notifyListeners();
  }, 0);

  return { user: currentUser };
}

/**
 * Listens for authentication state changes and handles persistent sessions.
 */
export function subscribeToAuth(callback: AuthStateChangeCallback) {
  listeners.push(callback);
  
  // Call immediately with current state
  try {
    callback(currentUser);
  } catch (e) {
    console.error('Error in initial auth subscriber execution:', e);
  }

  // Return unsubscribe function
  return () => {
    const idx = listeners.indexOf(callback);
    if (idx !== -1) {
      listeners.splice(idx, 1);
    }
  };
}

/**
 * Logs out the current mock session.
 */
export async function logoutUser() {
  currentUser = null;
  localStorage.removeItem('iti_quiz_session_uid');
  notifyListeners();
}

/**
 * Executes a Firestore/Firebase operation with automated retries and a timeout.
 * This ensures the application can recover from transient network drops or
 * initialization latency.
 */
export async function runWithRetry<T>(
  operation: () => Promise<T>,
  retries = 3,
  delayMs = 1000
): Promise<T> {
  let lastError: any = null;
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      // Add a simple timeout race to prevent infinite hanging
      const timeoutPromise = new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('નેટવર્ક ઓપરેશન સમયસીમા સમાપ્ત થઈ ગઈ. (Network operation timed out)')), 8000)
      );
      return await Promise.race([operation(), timeoutPromise]);
    } catch (error: any) {
      lastError = error;
      console.warn(`Firestore operation failed (attempt ${attempt}/${retries}):`, error);
      if (attempt < retries) {
        await new Promise((resolve) => setTimeout(resolve, delayMs * attempt));
      }
    }
  }
  throw lastError || new Error('ઓપરેશન નિષ્ફળ ગયું. (Operation failed after retries)');
}

export { app, auth, db, storage };

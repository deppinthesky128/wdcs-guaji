import { FirebaseApp, getApps, initializeApp } from 'firebase/app';
import { Auth, getAuth } from 'firebase/auth';
import { Firestore, getFirestore } from 'firebase/firestore';

function getEnvVar(key: string): string | undefined {
  try {
    const meta = import.meta as unknown as { env?: Record<string, string | undefined> };
    const val = meta?.env?.[key];
    return typeof val === 'string' && val.trim() ? val.trim() : undefined;
  } catch {
    return undefined;
  }
}

export const firebaseConfig = {
  apiKey: getEnvVar('VITE_FIREBASE_API_KEY') ?? 'AIzaSyBD8Tdi0kJzmIX6TrpoHBKhLA4G5a9v1R0',
  authDomain: getEnvVar('VITE_FIREBASE_AUTH_DOMAIN') ?? 'wdcs-guaji-rank.firebaseapp.com',
  projectId: getEnvVar('VITE_FIREBASE_PROJECT_ID') ?? 'wdcs-guaji-rank',
  storageBucket:
    getEnvVar('VITE_FIREBASE_STORAGE_BUCKET') ?? 'wdcs-guaji-rank.firebasestorage.app',
  messagingSenderId: getEnvVar('VITE_FIREBASE_MESSAGING_SENDER_ID') ?? '395068779725',
  appId: getEnvVar('VITE_FIREBASE_APP_ID') ?? '1:395068779725:web:9f2b1434e32274ff42cd84',
  measurementId: getEnvVar('VITE_FIREBASE_MEASUREMENT_ID') ?? 'G-GQE33R28SK',
};

let cachedApp: FirebaseApp | null = null;
let cachedAuth: Auth | null = null;
let cachedDb: Firestore | null = null;

export function getFirebaseServices(): { app: FirebaseApp; auth: Auth; db: Firestore } {
  if (!cachedApp) {
    cachedApp = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
  }
  if (!cachedAuth) {
    cachedAuth = getAuth(cachedApp);
  }
  if (!cachedDb) {
    cachedDb = getFirestore(cachedApp);
  }
  return { app: cachedApp, auth: cachedAuth, db: cachedDb };
}

export const firebaseApp = getFirebaseServices().app;
export const firebaseAuth = getFirebaseServices().auth;
export const firestoreDb = getFirebaseServices().db;

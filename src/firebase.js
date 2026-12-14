import { getApps, initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { initializeFirestore, getFirestore } from 'firebase/firestore';
import { FIREBASE_CONFIG, isFirebaseConfigured } from './config';

let cachedApp = null;
let cachedAuth = null;
let cachedDb = null;

export function getFirebase() {
  if (!isFirebaseConfigured()) return { app: null, auth: null, db: null };
  if (!cachedApp) {
    cachedApp = getApps().length ? getApps()[0] : initializeApp(FIREBASE_CONFIG);
    cachedAuth = getAuth(cachedApp);
    try {
      cachedDb = initializeFirestore(cachedApp, { experimentalAutoDetectLongPolling: true });
    } catch (e) {
      cachedDb = getFirestore(cachedApp);
    }
  }
  return { app: cachedApp, auth: cachedAuth, db: cachedDb };
}

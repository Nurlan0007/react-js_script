/**
 * Firebase initialization (Auth + Firestore).
 *
 * BACKEND_MODE
 *   'firebase'     real Firebase project (keys in .env.local / hosting env vars) — used in production
 *   'local'        no keys + VITE_USE_LOCAL_BACKEND=true — auth and user data in localStorage (dev only)
 *   'unconfigured' no keys and no local flag — catalog works, sign-in shows a configuration error
 */
import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import {
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
} from 'firebase/firestore';

export const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '',
};

const hasFirebaseConfig = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);

export const BACKEND_MODE = hasFirebaseConfig
  ? 'firebase'
  : import.meta.env.VITE_USE_LOCAL_BACKEND === 'true'
    ? 'local'
    : 'unconfigured';

let app = null;
let auth = null;
let db = null;
let googleProvider = null;

if (BACKEND_MODE === 'firebase') {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  googleProvider = new GoogleAuthProvider();
  googleProvider.setCustomParameters({ prompt: 'select_account' });

  // Firestore keeps a copy of the user's documents in IndexedDB, so the cart, favorites,
  // setups and orders stay readable offline and queued writes sync on reconnect.
  db = initializeFirestore(app, {
    localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
  });
}

export { app, auth, db, googleProvider };

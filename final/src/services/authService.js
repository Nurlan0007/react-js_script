/**
 * Authentication service. Components never call Firebase directly: they use AuthContext,
 * which calls these functions.
 *
 * In 'firebase' mode everything goes to Firebase Authentication (session kept with
 * browserLocalPersistence). In 'local' development mode accounts are stored in
 * localStorage with SHA-256 password hashes, so the app can be tried without a project.
 */
import {
  browserLocalPersistence,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { auth, BACKEND_MODE, firebaseConfig, googleProvider } from './firebase.js';
import { validateEmail, validatePassword } from '../utils/validation.js';

/** Plain, serializable user object used everywhere in the app. */
function toAppUser(firebaseUser) {
  if (!firebaseUser) return null;
  return {
    uid: firebaseUser.uid,
    email: firebaseUser.email,
    displayName: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'TechVault user',
    photoURL: firebaseUser.photoURL || null,
    providerId: firebaseUser.providerData?.[0]?.providerId || firebaseUser.providerId || 'password',
    createdAt: firebaseUser.metadata?.creationTime
      ? new Date(firebaseUser.metadata.creationTime).toISOString()
      : firebaseUser.createdAt || null,
    lastLoginAt: firebaseUser.metadata?.lastSignInTime
      ? new Date(firebaseUser.metadata.lastSignInTime).toISOString()
      : firebaseUser.lastLoginAt || new Date().toISOString(),
  };
}

function authError(code, message) {
  const err = new Error(message);
  err.code = code;
  return err;
}

function assertConfigured() {
  if (BACKEND_MODE === 'unconfigured') {
    throw authError(
      'app/not-configured',
      'Firebase is not configured for this build. Add the VITE_FIREBASE_* variables.'
    );
  }
}

/** Maps Firebase error codes to messages a user understands. */
export function formatAuthError(error) {
  switch (error?.code) {
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/user-disabled':
      return 'This account has been disabled.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Incorrect email or password.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try logging in.';
    case 'auth/weak-password':
      return 'This password is too weak.';
    case 'auth/popup-closed-by-user':
      return 'The Google sign-in window was closed.';
    case 'auth/network-request-failed':
      return 'Network error. Check your connection and try again.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a minute and try again.';
    case 'auth/unauthorized-domain':
      return 'This domain is not authorized in Firebase Console → Authentication → Settings.';
    default:
      return error?.message || 'Authentication failed. Please try again.';
  }
}

/* ------------------------- Local development adapter ------------------------ */

const LOCAL_USERS_KEY = 'techvault_local_users_v1';
const LOCAL_SESSION_KEY = 'techvault_local_session_v1';
const localListeners = new Set();

const readJson = (key, fallback) => {
  try {
    return JSON.parse(window.localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
};
const writeJson = (key, value) => {
  if (value === null) window.localStorage.removeItem(key);
  else window.localStorage.setItem(key, JSON.stringify(value));
};

async function sha256(text) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function setLocalSession(user) {
  writeJson(LOCAL_SESSION_KEY, user);
  localListeners.forEach((listener) => listener(user));
}

const localAuth = {
  subscribe(callback) {
    localListeners.add(callback);
    const timer = setTimeout(() => callback(readJson(LOCAL_SESSION_KEY, null)), 150);
    return () => {
      clearTimeout(timer);
      localListeners.delete(callback);
    };
  },
  async signup(email, password, displayName) {
    const users = readJson(LOCAL_USERS_KEY, []);
    if (users.some((u) => u.email === email)) {
      throw authError('auth/email-already-in-use', 'Email already in use.');
    }
    const now = new Date().toISOString();
    const record = {
      uid: `local_${crypto.randomUUID()}`,
      email,
      displayName: displayName || email.split('@')[0],
      passwordHash: await sha256(password),
      createdAt: now,
    };
    writeJson(LOCAL_USERS_KEY, [...users, record]);
    const user = toAppUser({ ...record, lastLoginAt: now });
    setLocalSession(user);
    return user;
  },
  async login(email, password) {
    const record = readJson(LOCAL_USERS_KEY, []).find((u) => u.email === email);
    if (!record || record.passwordHash !== (await sha256(password))) {
      throw authError('auth/invalid-credential', 'Invalid credentials.');
    }
    const user = toAppUser({ ...record, lastLoginAt: new Date().toISOString() });
    setLocalSession(user);
    return user;
  },
  async logout() {
    setLocalSession(null);
  },
};

/* ---------------------------------- API ------------------------------------ */

/** Calls `callback(user | null)` now and on every sign-in / sign-out. Returns unsubscribe. */
export function subscribeToAuthChanges(callback) {
  if (BACKEND_MODE === 'firebase') {
    return onAuthStateChanged(auth, (firebaseUser) => callback(toAppUser(firebaseUser)));
  }
  if (BACKEND_MODE === 'local') return localAuth.subscribe(callback);
  const timer = setTimeout(() => callback(null), 0);
  return () => clearTimeout(timer);
}

export async function registerWithEmailPassword(email, password, displayName = '') {
  assertConfigured();
  const cleanEmail = String(email).trim().toLowerCase();
  const cleanName = String(displayName).trim();
  const problem = validateEmail(cleanEmail) || validatePassword(password);
  if (problem) throw authError('auth/validation', problem);

  if (BACKEND_MODE === 'local') return localAuth.signup(cleanEmail, password, cleanName);

  await setPersistence(auth, browserLocalPersistence);
  const credential = await createUserWithEmailAndPassword(auth, cleanEmail, password);
  if (cleanName) await updateProfile(credential.user, { displayName: cleanName });
  return toAppUser({ ...credential.user, displayName: cleanName || credential.user.displayName });
}

export async function loginWithEmailPassword(email, password) {
  assertConfigured();
  const cleanEmail = String(email).trim().toLowerCase();
  const problem = validateEmail(cleanEmail) || (!password ? 'Password is required.' : null);
  if (problem) throw authError('auth/validation', problem);

  if (BACKEND_MODE === 'local') return localAuth.login(cleanEmail, password);

  await setPersistence(auth, browserLocalPersistence);
  const credential = await signInWithEmailAndPassword(auth, cleanEmail, password);
  return toAppUser(credential.user);
}

export async function signInWithGoogle() {
  assertConfigured();
  if (BACKEND_MODE === 'local') {
    throw authError('app/google-unavailable', 'Google sign-in needs a real Firebase project.');
  }
  await setPersistence(auth, browserLocalPersistence);
  const result = await signInWithPopup(auth, googleProvider);
  return toAppUser(result.user);
}

export async function logoutCurrentUser() {
  if (BACKEND_MODE === 'firebase') await signOut(auth);
  else if (BACKEND_MODE === 'local') await localAuth.logout();
}

export const supportsGoogleSignIn = BACKEND_MODE === 'firebase';

/** Shown on the profile page. */
export function getBackendInfo() {
  return {
    mode: BACKEND_MODE,
    label:
      BACKEND_MODE === 'firebase'
        ? 'Firebase Authentication + Cloud Firestore'
        : BACKEND_MODE === 'local'
          ? 'Local development backend (localStorage)'
          : 'Not configured',
    projectId: firebaseConfig.projectId || '—',
  };
}

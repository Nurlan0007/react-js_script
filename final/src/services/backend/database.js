/**
 * Document database used by every user-data service (cart, favorites, setups, orders,
 * inventory). Services talk only to this small API, so they do not care whether the data
 * lives in Firestore or (in local development) in localStorage.
 *
 * Paths follow Firestore: "users/{uid}/setups" is a collection, "users/{uid}/setups/{id}"
 * a document. Dates are stored as ISO strings so Redux state stays serializable.
 */
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  runTransaction,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { BACKEND_MODE, db } from '../firebase.js';

export class BackendError extends Error {
  constructor(message, code = 'BACKEND_ERROR') {
    super(message);
    this.code = code;
  }
}

const isOnline = () => typeof navigator === 'undefined' || navigator.onLine;

/* -------------------------------- Firestore -------------------------------- */

const fromSnapshot = (snap) => (snap.exists() ? { id: snap.id, ...snap.data() } : null);

/**
 * Firestore applies a write to its local cache immediately, but the promise resolves only
 * when the server confirms it. Offline we do not wait, so the UI does not hang; the SDK
 * sends the queued write when the connection returns.
 */
function commit(writePromise) {
  if (isOnline()) return writePromise;
  writePromise.catch((err) => console.warn('[Firestore] queued write failed:', err));
  return Promise.resolve();
}

const firestoreDatabase = {
  async list(path, { orderByField, direction = 'desc' } = {}) {
    const ref = collection(db, path);
    const snap = await getDocs(orderByField ? query(ref, orderBy(orderByField, direction)) : ref);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  },
  async get(path) {
    return fromSnapshot(await getDoc(doc(db, path)));
  },
  newId(collectionPath) {
    return doc(collection(db, collectionPath)).id;
  },
  set(path, data) {
    return commit(setDoc(doc(db, path), data));
  },
  update(path, data) {
    return commit(updateDoc(doc(db, path), data));
  },
  remove(path) {
    return commit(deleteDoc(doc(db, path)));
  },
  /** All reads and writes inside `work` succeed together or not at all. */
  transaction(work) {
    if (!isOnline()) {
      throw new BackendError('This action needs an internet connection.', 'OFFLINE');
    }
    return runTransaction(db, (tx) =>
      work({
        get: async (path) => fromSnapshot(await tx.get(doc(db, path))),
        set: (path, data) => tx.set(doc(db, path), data),
        update: (path, data) => tx.update(doc(db, path), data),
      })
    );
  },
};

/* ------------------------ localStorage (development) ----------------------- */

const LOCAL_DB_KEY = 'techvault_local_db_v1';
const LOCAL_LATENCY_MS = 180;

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function readLocalDb() {
  try {
    return JSON.parse(window.localStorage.getItem(LOCAL_DB_KEY)) || {};
  } catch {
    return {};
  }
}

function writeLocalDb(data) {
  window.localStorage.setItem(LOCAL_DB_KEY, JSON.stringify(data));
}

const isDirectChild = (collectionPath, docPath) =>
  docPath.startsWith(`${collectionPath}/`) &&
  !docPath.slice(collectionPath.length + 1).includes('/');

const lastSegment = (path) => path.slice(path.lastIndexOf('/') + 1);

const localDatabase = {
  async list(path, { orderByField, direction = 'desc' } = {}) {
    await wait(LOCAL_LATENCY_MS);
    const data = readLocalDb();
    const docs = Object.entries(data)
      .filter(([docPath]) => isDirectChild(path, docPath))
      .map(([docPath, value]) => ({ id: lastSegment(docPath), ...value }));
    if (orderByField) {
      const factor = direction === 'asc' ? 1 : -1;
      docs.sort((a, b) => (a[orderByField] > b[orderByField] ? factor : -factor));
    }
    return docs;
  },
  async get(path) {
    await wait(LOCAL_LATENCY_MS);
    const value = readLocalDb()[path];
    return value ? { id: lastSegment(path), ...value } : null;
  },
  newId() {
    return Math.random().toString(36).slice(2, 12) + Date.now().toString(36).slice(-4);
  },
  async set(path, data) {
    await wait(LOCAL_LATENCY_MS);
    writeLocalDb({ ...readLocalDb(), [path]: data });
  },
  async update(path, data) {
    await wait(LOCAL_LATENCY_MS);
    const all = readLocalDb();
    if (!all[path]) throw new BackendError('Document not found.', 'NOT_FOUND');
    writeLocalDb({ ...all, [path]: { ...all[path], ...data } });
  },
  async remove(path) {
    await wait(LOCAL_LATENCY_MS);
    const all = readLocalDb();
    delete all[path];
    writeLocalDb(all);
  },
  async transaction(work) {
    await wait(LOCAL_LATENCY_MS);
    // Work on a copy and save it only if everything succeeded (all-or-nothing).
    const draft = readLocalDb();
    const result = await work({
      get: async (path) => (draft[path] ? { id: lastSegment(path), ...draft[path] } : null),
      set: (path, data) => {
        draft[path] = data;
      },
      update: (path, data) => {
        if (!draft[path]) throw new BackendError('Document not found.', 'NOT_FOUND');
        draft[path] = { ...draft[path], ...data };
      },
    });
    writeLocalDb(draft);
    return result;
  },
};

/* ------------------------------ Not configured ----------------------------- */

const notConfigured = () => {
  throw new BackendError(
    'Firebase is not configured. Add the VITE_FIREBASE_* variables (see README).',
    'NOT_CONFIGURED'
  );
};

const unconfiguredDatabase = {
  list: async () => [],
  get: async () => null,
  newId: notConfigured,
  set: notConfigured,
  update: notConfigured,
  remove: notConfigured,
  transaction: notConfigured,
};

export const database =
  BACKEND_MODE === 'firebase'
    ? firestoreDatabase
    : BACKEND_MODE === 'local'
      ? localDatabase
      : unconfiguredDatabase;

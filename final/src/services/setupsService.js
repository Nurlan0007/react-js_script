/**
 * Setups — the secondary entity (full CRUD), stored per user in Firestore:
 *
 *   users/{uid}/setups/{setupId} = Setup (see src/domain/setupRules.js)
 *
 * Each Setup references products of the primary entity by productId.
 */
import { database, BackendError } from './backend/database.js';
import { validateSetup } from '../domain/setupRules.js';

const setupsPath = (uid) => `users/${uid}/setups`;
const setupPath = (uid, id) => `${setupsPath(uid)}/${id}`;

function requireUser(uid) {
  if (!uid) throw new BackendError('Sign in to manage setups.', 'UNAUTHENTICATED');
}

function cleanValues(values) {
  const errors = validateSetup(values);
  if (Object.keys(errors).length > 0) {
    throw Object.assign(new BackendError(Object.values(errors)[0], 'VALIDATION'), { fields: errors });
  }
  return {
    name: values.name.trim(),
    purpose: values.purpose,
    budget: Math.round(Number(values.budget)),
    notes: String(values.notes || '').trim(),
  };
}

export async function listSetups(uid) {
  requireUser(uid);
  return database.list(setupsPath(uid), { orderByField: 'updatedAt' });
}

export async function createSetup(uid, values) {
  requireUser(uid);
  const id = database.newId(setupsPath(uid));
  const timestamp = new Date().toISOString();
  const setup = { ...cleanValues(values), items: values.items ?? [], createdAt: timestamp, updatedAt: timestamp };
  await database.set(setupPath(uid, id), setup);
  return { id, ...setup };
}

/** `changes` may contain form fields and/or a new `items` array. */
export async function updateSetup(uid, setup, changes) {
  requireUser(uid);
  const merged = { ...setup, ...changes };
  const next = {
    ...cleanValues(merged),
    items: merged.items ?? [],
    createdAt: setup.createdAt,
    updatedAt: new Date().toISOString(),
  };
  await database.set(setupPath(uid, setup.id), next);
  return { id: setup.id, ...next };
}

export async function deleteSetup(uid, id) {
  requireUser(uid);
  await database.remove(setupPath(uid, id));
  return id;
}

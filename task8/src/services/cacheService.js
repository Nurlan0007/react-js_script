/**
 * src/services/cacheService.js
 * Centralized Server-Data Caching & Request Deduplication Service.
 *
 * Implements:
 * 1. Deterministic Query Keys (e.g. ["products", "list", { category, page, q, ... }])
 * 2. Time-To-Live (TTL) Expiration & Revalidation Strategy (default 60s staleTime, 5m gcTime)
 * 3. Prefix & Exact Query Key Invalidation after Create / Update / Delete mutations
 * 4. In-flight Request Deduplication & Monotonic Sequence Guards to prevent stale overwrites
 * 5. Observable Telemetry so hooks/UI can inspect live cache hits, misses, and invalidations
 */

const DEFAULT_STALE_TIME_MS = Number(import.meta.env.VITE_CACHE_TTL_MS) || 60 * 1000; // 60 seconds
const DEFAULT_GC_TIME_MS = 5 * 60 * 1000; // 5 minutes

/**
 * Deterministically serializes an arbitrary query key array/object into a stable string key.
 * Sorts object keys recursively so `{ page: 1, q: "oled" }` and `{ q: "oled", page: 1 }`
 * resolve to the exact same cache key.
 */
export function serializeQueryKey(queryKey) {
  const normalizedKey = Array.isArray(queryKey) ? queryKey : [queryKey];
  return JSON.stringify(normalizedKey, (_, value) => {
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      return Object.keys(value)
        .sort()
        .reduce((acc, k) => {
          if (value[k] !== undefined) {
            acc[k] = value[k];
          }
          return acc;
        }, {});
    }
    return value;
  });
}

function createAbortError() {
  return new DOMException('The operation was aborted.', 'AbortError');
}

/** Waits for a shared promise, but rejects early when this caller's signal is aborted. */
function waitWithSignal(promise, signal) {
  if (!signal) return promise;
  return new Promise((resolve, reject) => {
    const onAbort = () => reject(createAbortError());
    signal.addEventListener('abort', onAbort, { once: true });
    promise
      .then(resolve, reject)
      .finally(() => signal.removeEventListener('abort', onAbort));
  });
}

class QueryCacheService {
  constructor() {
    this.cache = new Map();
    this.inFlight = new Map();
    this.requestSequence = new Map();
    this.listeners = new Set();
    this.stats = {
      hits: 0,
      misses: 0,
      invalidations: 0,
      staleRevalidations: 0,
      lastEvent: 'Cache initialized (TTL: 60s)',
      lastUpdatedAt: new Date().toISOString(),
    };
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  notify(eventDescription) {
    if (eventDescription) {
      this.stats.lastEvent = eventDescription;
      this.stats.lastUpdatedAt = new Date().toISOString();
    }
    const snapshot = this.getSnapshot();
    this.listeners.forEach((listener) => {
      try {
        listener(snapshot);
      } catch (err) {
        console.error('[QueryCacheService] Listener error:', err);
      }
    });
  }

  /**
   * Returns a cached entry if it exists and has not exceeded its GC window.
   */
  getEntry(queryKey) {
    const keyStr = serializeQueryKey(queryKey);
    const entry = this.cache.get(keyStr);
    if (!entry) return null;

    const now = Date.now();
    if (now > entry.gcExpiresAt) {
      this.cache.delete(keyStr);
      return null;
    }

    const isStale = entry.invalidated || now > entry.expiresAt;
    return {
      ...entry,
      isStale,
      ageMs: Math.max(0, now - entry.updatedAt),
      remainingTtlMs: Math.max(0, entry.expiresAt - now),
    };
  }

  /**
   * Writes fresh server data into the cache under the structured queryKey.
   */
  setQueryData(queryKey, data, options = {}) {
    const keyStr = serializeQueryKey(queryKey);
    const staleTime = options.staleTime ?? DEFAULT_STALE_TIME_MS;
    const gcTime = options.gcTime ?? DEFAULT_GC_TIME_MS;
    const now = Date.now();

    const entry = {
      keyStr,
      queryKey: Array.isArray(queryKey) ? queryKey : [queryKey],
      data,
      updatedAt: now,
      expiresAt: now + staleTime,
      gcExpiresAt: now + gcTime,
      staleTime,
      invalidated: false,
      hitCount: 0,
    };

    this.cache.set(keyStr, entry);
    this.notify(`Cached ${keyStr.slice(0, 64)}`);
    return entry;
  }

  /**
   * Core query executor: cache lookup, TTL check, sharing of identical in-flight
   * requests, and protection against outdated responses.
   *
   * `signal` only cancels the caller's wait. The request itself is shared between
   * callers, so one caller leaving the page must not break it for the others.
   * `staleTime` can be a number or a function of the loaded data.
   */
  async fetchQuery({
    queryKey,
    queryFn,
    staleTime = DEFAULT_STALE_TIME_MS,
    gcTime = DEFAULT_GC_TIME_MS,
    forceRefresh = false,
    signal,
  }) {
    if (signal?.aborted) throw createAbortError();

    const keyStr = serializeQueryKey(queryKey);
    const existing = this.getEntry(queryKey);

    // 1. Return fresh cached data immediately (CACHE HIT)
    if (!forceRefresh && existing && !existing.isStale) {
      const rawEntry = this.cache.get(keyStr);
      if (rawEntry) rawEntry.hitCount += 1;
      this.stats.hits += 1;
      this.notify(`CACHE HIT: ${this.formatReadableKey(queryKey)}`);
      return this.toResult(existing, 'cache-hit');
    }

    // 2. Join an identical request that is already running
    const running = this.inFlight.get(keyStr);
    if (running && !forceRefresh) {
      return waitWithSignal(running.promise, signal);
    }

    // 3. Track cache miss or stale revalidation
    if (existing && existing.isStale) {
      this.stats.staleRevalidations += 1;
    } else {
      this.stats.misses += 1;
    }

    // 4. Each request gets a sequence number; a newer request or an invalidation changes it
    const requestSeq = this.bumpSequence(keyStr);

    this.notify(
      forceRefresh
        ? `REVALIDATING: ${this.formatReadableKey(queryKey)}`
        : `CACHE MISS (Fetching): ${this.formatReadableKey(queryKey)}`
    );

    const promise = this.runQuery({
      keyStr,
      queryKey,
      queryFn,
      staleTime,
      gcTime,
      requestSeq,
      source: existing?.isStale ? 'revalidated' : 'network',
    });
    const record = { queryKey, promise };
    this.inFlight.set(keyStr, record);

    const cleanUp = () => {
      if (this.inFlight.get(keyStr) === record) this.inFlight.delete(keyStr);
    };
    promise.then(cleanUp, cleanUp);

    return waitWithSignal(promise, signal);
  }

  async runQuery({ keyStr, queryKey, queryFn, staleTime, gcTime, requestSeq, source }) {
    const data = await queryFn({ queryKey });

    // Outdated response: a newer request started or the key was invalidated meanwhile.
    // It must never be written to the cache.
    if (this.requestSequence.get(keyStr) !== requestSeq) {
      const newerEntry = this.getEntry(queryKey);
      if (newerEntry) return this.toResult(newerEntry, 'cache-hit');
      const now = Date.now();
      return this.toResult({ keyStr, queryKey, data, updatedAt: now, expiresAt: now }, source);
    }

    const resolvedStaleTime = typeof staleTime === 'function' ? staleTime(data) : staleTime;
    const saved = this.setQueryData(queryKey, data, { staleTime: resolvedStaleTime, gcTime });
    return this.toResult(saved, source);
  }

  toResult(entry, source) {
    const now = Date.now();
    return {
      data: entry.data,
      source,
      updatedAt: entry.updatedAt,
      expiresAt: entry.expiresAt,
      ageMs: Math.max(0, now - entry.updatedAt),
      remainingTtlMs: Math.max(0, entry.expiresAt - now),
      queryKey: entry.queryKey,
      keyStr: entry.keyStr,
    };
  }

  bumpSequence(keyStr) {
    const next = (this.requestSequence.get(keyStr) || 0) + 1;
    this.requestSequence.set(keyStr, next);
    return next;
  }

  /**
   * Invalidates all cache entries matching the prefix (e.g. ['products']).
   * Called automatically after createItem, updateItem, deleteItem, or manual cache purge.
   */
  invalidateQueries(queryKeyPrefix = ['products']) {
    const prefixArray = Array.isArray(queryKeyPrefix) ? queryKeyPrefix : [queryKeyPrefix];
    const matchesPrefix = (queryKey) =>
      prefixArray.every((part, index) => JSON.stringify(queryKey[index]) === JSON.stringify(part));
    let invalidatedCount = 0;

    for (const [keyStr, entry] of this.cache.entries()) {
      if (matchesPrefix(entry.queryKey)) {
        this.cache.delete(keyStr);
        invalidatedCount += 1;
      }
    }

    // Requests that started before the invalidation must not be cached or joined afterwards
    for (const [keyStr, running] of this.inFlight.entries()) {
      if (matchesPrefix(running.queryKey)) {
        this.bumpSequence(keyStr);
        this.inFlight.delete(keyStr);
      }
    }

    this.stats.invalidations += 1;
    this.notify(
      `INVALIDATED ${invalidatedCount} cache entr${invalidatedCount === 1 ? 'y' : 'ies'} for [${prefixArray.join(', ')}]`
    );
    return invalidatedCount;
  }

  /**
   * Clears the entire cache store
   */
  clearAll() {
    const count = this.cache.size;
    this.cache.clear();
    for (const keyStr of this.inFlight.keys()) this.bumpSequence(keyStr);
    this.inFlight.clear();
    this.stats.invalidations += 1;
    this.notify(`Cleared all ${count} cached queries`);
    return count;
  }

  formatReadableKey(queryKey) {
    if (!Array.isArray(queryKey)) return String(queryKey);
    return queryKey
      .map((part) => (typeof part === 'object' ? JSON.stringify(part) : String(part)))
      .join(' :: ');
  }

  getSnapshot() {
    const now = Date.now();
    const entries = [];

    for (const [keyStr, entry] of this.cache.entries()) {
      if (now <= entry.gcExpiresAt) {
        const isStale = entry.invalidated || now > entry.expiresAt;
        entries.push({
          keyStr,
          readableKey: this.formatReadableKey(entry.queryKey),
          updatedAt: entry.updatedAt,
          expiresAt: entry.expiresAt,
          ageMs: Math.max(0, now - entry.updatedAt),
          remainingTtlMs: Math.max(0, entry.expiresAt - now),
          isStale,
          hitCount: entry.hitCount || 0,
        });
      }
    }

    entries.sort((a, b) => b.updatedAt - a.updatedAt);

    return {
      stats: { ...this.stats },
      activeEntriesCount: entries.length,
      defaultTtlMs: DEFAULT_STALE_TIME_MS,
      entries,
    };
  }
}

export const queryCache = new QueryCacheService();
export default queryCache;

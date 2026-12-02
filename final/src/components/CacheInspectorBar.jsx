import { useState } from 'react';
import { useCacheInspector } from '../hooks/useCacheInspector.js';

/**
 * Shows where the current data came from (cache hit or network), cache statistics, and
 * lets you invalidate the products cache — used to demonstrate caching during the defense.
 */
export default function CacheInspectorBar({ cacheMeta, onRefresh }) {
  const [expanded, setExpanded] = useState(false);
  const { stats, entries, activeEntriesCount, defaultTtlMs, invalidateProductsCache } = useCacheInspector();
  const isCacheHit = cacheMeta?.source === 'cache-hit';

  return (
    <section className="cache-inspector-panel" aria-label="Query cache">
      <div className="cache-inspector-top">
        <div className="cache-status-cluster">
          {cacheMeta && (
            <span className={`cache-source-badge ${isCacheHit ? 'badge-hit' : 'badge-network'}`}>
              {isCacheHit ? '⚡ From cache' : '🌐 From API'}
            </span>
          )}
          <span className="cache-stat-pill">Hits <strong>{stats.hits}</strong></span>
          <span className="cache-stat-pill">Misses <strong>{stats.misses}</strong></span>
          <span className="cache-stat-pill">Invalidations <strong>{stats.invalidations}</strong></span>
          <span className="cache-stat-pill">TTL <strong>{Math.round(defaultTtlMs / 1000)}s</strong></span>
        </div>
        <div className="cache-actions-cluster">
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => {
              invalidateProductsCache();
              onRefresh?.(true);
            }}
          >
            Invalidate &amp; refetch
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setExpanded((open) => !open)}
            aria-expanded={expanded}
          >
            {expanded ? 'Hide keys ▲' : `Cache keys (${activeEntriesCount}) ▼`}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="cache-entries-drawer">
          {entries.length === 0 ? (
            <p className="muted">No cached queries yet.</p>
          ) : (
            <table className="cache-entries-table responsive-table">
              <thead>
                <tr>
                  <th>Query key</th>
                  <th>State</th>
                  <th>Hits</th>
                  <th>TTL left</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry) => (
                  <tr key={entry.keyStr}>
                    <td data-label="Key"><code>{entry.readableKey}</code></td>
                    <td data-label="State">
                      <span className={`cache-entry-state ${entry.isStale ? 'stale' : 'fresh'}`}>
                        {entry.isStale ? 'STALE' : 'FRESH'}
                      </span>
                    </td>
                    <td data-label="Hits">{entry.hitCount}</td>
                    <td data-label="TTL left">{Math.round(entry.remainingTtlMs / 1000)}s</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </section>
  );
}

import { useMemo } from 'react';

/** Page numbers around the current page: 1 … 4 5 [6] 7 8 … 20 */
function getPageWindow(page, totalPages) {
  const pages = new Set([1, totalPages, page - 1, page, page + 1]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= totalPages).sort((a, b) => a - b);
  return sorted.flatMap((p, i) => (i > 0 && p - sorted[i - 1] > 1 ? ['gap', p] : [p]));
}

export default function Pagination({ page, totalPages, total, limit, onPageChange }) {
  const pages = useMemo(() => getPageWindow(page, totalPages), [page, totalPages]);
  if (total === 0) return null;

  const first = (page - 1) * limit + 1;
  const last = Math.min(page * limit, total);

  return (
    <nav className="pagination-bar" aria-label="Catalog pages">
      <p className="pagination-summary">
        Showing <strong>{first}</strong>–<strong>{last}</strong> of <strong>{total}</strong> products
      </p>
      <div className="pagination-controls">
        <button type="button" className="btn btn-outline btn-sm" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
          ‹ Prev
        </button>
        <div className="pagination-pages">
          {pages.map((p, index) =>
            p === 'gap' ? (
              <span key={`gap-${index}`} className="page-gap" aria-hidden="true">…</span>
            ) : (
              <button
                key={p}
                type="button"
                className={`page-num-btn ${p === page ? 'active' : ''}`}
                onClick={() => onPageChange(p)}
                aria-current={p === page ? 'page' : undefined}
                aria-label={`Page ${p}`}
              >
                {p}
              </button>
            )
          )}
        </div>
        <button type="button" className="btn btn-outline btn-sm" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)}>
          Next ›
        </button>
      </div>
    </nav>
  );
}

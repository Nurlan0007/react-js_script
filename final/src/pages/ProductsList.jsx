import { useCatalogFilters } from '../hooks/useCatalogFilters.js';
import { useProducts } from '../hooks/useProducts.js';
import { useFacets } from '../hooks/useLiveProducts.js';
import { PAGE_SIZES, SORT_FIELDS } from '../services/api/catalogModel.js';
import Card from '../components/Card.jsx';
import Pagination from '../components/Pagination.jsx';
import Loader from '../components/Loader.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import CacheInspectorBar from '../components/CacheInspectorBar.jsx';
import OfflineDataNotice from '../components/OfflineDataNotice.jsx';
import { EmptyState, PageHeader } from '../components/ui.jsx';

const PRICE_RANGES = [
  { label: 'Any price', min: '', max: '' },
  { label: 'Under $100', min: '', max: '100' },
  { label: '$100 – $500', min: '100', max: '500' },
  { label: '$500 – $1,000', min: '500', max: '1000' },
  { label: '$1,000 – $2,000', min: '1000', max: '2000' },
  { label: '$2,000 and up', min: '2000', max: '' },
];

/** /products — catalog with API search, 8 filters, sorting and pagination synced to the URL. */
export default function ProductsList() {
  const { params, setParams, resetFilters, searchText, setSearchText, activeFilterCount } = useCatalogFilters();
  const { items, total, page, totalPages, cacheMeta, loading, refreshing, error, retry } = useProducts(params);
  const { facets } = useFacets();

  const priceValue = PRICE_RANGES.findIndex((r) => r.min === params.minPrice && r.max === params.maxPrice);
  const sortDirection = params.order || SORT_FIELDS[params.sort].defaultOrder;

  return (
    <div className="catalog-page">
      <PageHeader
        eyebrow="Catalog"
        title="Shop the vault"
        subtitle="Search 120 products. Every filter is applied by the API and saved in the URL, so you can refresh or share this page."
      />

      <OfflineDataNotice cacheMeta={cacheMeta} />
      <CacheInspectorBar cacheMeta={cacheMeta} onRefresh={retry} />

      <section className="filters-panel" aria-label="Search and filters">
        <div className="filters-grid">
          <div className="filter-control search-control">
            <label htmlFor="catalog-search">Search</label>
            <input
              id="catalog-search"
              type="search"
              placeholder="Try “OLED”, “mechanical”, “Sony”…"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
            />
          </div>

          <div className="filter-control">
            <label htmlFor="f-category">Category</label>
            <select id="f-category" value={params.category} onChange={(e) => setParams({ category: e.target.value })}>
              <option value="">All categories</option>
              {(facets?.categories ?? []).map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>

          <div className="filter-control">
            <label htmlFor="f-brand">Brand</label>
            <select id="f-brand" value={params.brand} onChange={(e) => setParams({ brand: e.target.value })}>
              <option value="">All brands</option>
              {(facets?.brands ?? []).map((b) => <option key={b} value={b}>{b}</option>)}
            </select>
          </div>

          <div className="filter-control">
            <label htmlFor="f-price">Price</label>
            <select
              id="f-price"
              value={priceValue === -1 ? 'custom' : String(priceValue)}
              onChange={(e) => {
                const range = PRICE_RANGES[Number(e.target.value)];
                setParams({ minPrice: range.min, maxPrice: range.max });
              }}
            >
              {priceValue === -1 && <option value="custom">Custom ({params.minPrice || 0}–{params.maxPrice || '∞'})</option>}
              {PRICE_RANGES.map((r, i) => <option key={r.label} value={i}>{r.label}</option>)}
            </select>
          </div>

          <div className="filter-control">
            <label htmlFor="f-rating">Rating</label>
            <select id="f-rating" value={params.minRating} onChange={(e) => setParams({ minRating: e.target.value })}>
              <option value="">Any rating</option>
              <option value="4">★ 4.0 and up</option>
              <option value="4.5">★ 4.5 and up</option>
              <option value="4.8">★ 4.8 and up</option>
            </select>
          </div>

          <div className="filter-control">
            <label htmlFor="f-status">Availability</label>
            <select id="f-status" value={params.status} onChange={(e) => setParams({ status: e.target.value })}>
              <option value="">Any</option>
              {(facets?.statuses ?? []).map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>

          <div className="filter-control">
            <label htmlFor="f-year">Release year</label>
            <select id="f-year" value={params.year} onChange={(e) => setParams({ year: e.target.value })}>
              <option value="">Any year</option>
              {(facets?.years ?? []).map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>

          <div className="filter-control checkbox-control">
            <label>
              <input
                type="checkbox"
                checked={params.onSale === 'true'}
                onChange={(e) => setParams({ onSale: e.target.checked ? 'true' : '' })}
              />
              On sale only
            </label>
          </div>
        </div>

        <div className="filters-footer-bar">
          <div className="sort-controls">
            <label htmlFor="f-sort">Sort by</label>
            <select id="f-sort" value={params.sort} onChange={(e) => setParams({ sort: e.target.value, order: '' }, { resetPage: false })}>
              {Object.entries(SORT_FIELDS).map(([value, { label }]) => <option key={value} value={value}>{label}</option>)}
            </select>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => setParams({ order: sortDirection === 'asc' ? 'desc' : 'asc' }, { resetPage: false })}
              aria-label={`Sort direction: ${sortDirection === 'asc' ? 'ascending' : 'descending'}. Click to switch.`}
              disabled={params.sort === 'featured'}
            >
              {sortDirection === 'asc' ? '↑ Asc' : '↓ Desc'}
            </button>
            <label htmlFor="f-limit">Per page</label>
            <select id="f-limit" value={params.limit} onChange={(e) => setParams({ limit: e.target.value })}>
              {PAGE_SIZES.map((size) => <option key={size} value={size}>{size}</option>)}
            </select>
          </div>
          <div className="results-meta">
            <span className="results-counter" aria-live="polite">
              {loading ? 'Searching…' : <><strong>{total}</strong> result{total === 1 ? '' : 's'}</>}
              {refreshing && ' · refreshing'}
            </span>
            {activeFilterCount > 0 && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={resetFilters}>
                Clear {activeFilterCount} filter{activeFilterCount === 1 ? '' : 's'}
              </button>
            )}
          </div>
        </div>
      </section>

      {loading ? (
        <Loader message="Searching the catalog…" />
      ) : error ? (
        <ErrorMessage title="Could not load products" message={error} onRetry={retry} />
      ) : items.length === 0 ? (
        <EmptyState
          icon="🔍"
          title="No products match these filters"
          action={<button type="button" className="btn btn-primary" onClick={resetFilters}>Clear all filters</button>}
        >
          Try a shorter search or remove a filter.
        </EmptyState>
      ) : (
        <>
          <div className="products-grid">
            {items.map((item) => <Card key={item.id} item={item} />)}
          </div>
          <Pagination
            page={page}
            totalPages={totalPages}
            total={total}
            limit={params.limit}
            onPageChange={(next) => {
              setParams({ page: next }, { resetPage: false });
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        </>
      )}
    </div>
  );
}

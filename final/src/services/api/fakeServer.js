/**
 * TechVault Fake REST API (extended version of the course Fake API).
 *
 * It behaves like a small server: every call takes a URL with query parameters, returns a
 * Promise after a random network delay (250–500 ms, so responses can arrive out of order),
 * and does search / filtering / sorting / pagination on the "server side". The client never
 * filters an already fetched page.
 *
 * Data: public/api/products.json (base data, cached by the Service Worker, network-first)
 *       + Firestore `inventory` (units sold) → live stock and availability status.
 *
 * Endpoints
 *   GET /products          list  (?q, category, brand, minPrice, maxPrice, minRating, status,
 *                                  year, onSale, ids, sort, order, page, limit)
 *   GET /products/facets   values for the filter controls (brands, price range, years)
 *   GET /products/:id      one product
 *
 * Errors are thrown as ApiError { status, code, message }:
 *   400 INVALID_ID / INVALID_QUERY · 404 NOT_FOUND · 503 NETWORK_ERROR · AbortError
 */
import {
  AVAILABILITY_STATUSES,
  buildThumbnail,
  DEFAULT_PAGE_SIZE,
  deriveStatus,
  PRODUCT_CATEGORIES,
  productImageUrl,
  SORT_FIELDS,
} from './catalogModel.js';
import { fetchSoldUnits } from '../inventoryService.js';

export class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

const DATA_URL = `${import.meta.env.BASE_URL}api/products.json`;
const OFFLINE_CACHE_HEADER = 'X-SW-Cache'; // set by public/sw.js when it answers from its cache
const MAX_LIMIT = 200;
const BASE_DATA_TTL_MS = 5 * 60 * 1000;

/* ------------------------------ Network delay ------------------------------ */

function networkDelay(signal) {
  const ms = 250 + Math.random() * 250;
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(new DOMException('Aborted', 'AbortError'));
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener(
      'abort',
      () => {
        clearTimeout(timer);
        reject(new DOMException('Aborted', 'AbortError'));
      },
      { once: true }
    );
  });
}

/* --------------------------------- Storage --------------------------------- */

let baseData = null; // { products, fromOfflineCache, loadedAt } — the "server memory"

async function loadBaseProducts(signal) {
  if (baseData && Date.now() - baseData.loadedAt < BASE_DATA_TTL_MS) return baseData;
  let response;
  try {
    response = await fetch(DATA_URL, { signal });
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    if (baseData) return { ...baseData, fromOfflineCache: true }; // keep serving old data offline
    throw new ApiError(503, 'NETWORK_ERROR', 'The catalog server is unreachable. Check your connection.');
  }
  if (!response.ok) {
    throw new ApiError(503, 'NETWORK_ERROR', `Catalog server responded with ${response.status}.`);
  }
  baseData = {
    products: await response.json(),
    fromOfflineCache: response.headers.get(OFFLINE_CACHE_HEADER) === 'true',
    loadedAt: Date.now(),
  };
  return baseData;
}

/** Products with live stock. */
async function loadProducts(signal) {
  const [{ products, fromOfflineCache }, sold] = await Promise.all([
    loadBaseProducts(signal),
    fetchSoldUnits(),
  ]);
  const items = products.map((product) => {
    const stock = Math.max(0, product.stock - (sold[product.id] || 0));
    return {
      ...product,
      baseStock: product.stock, // units received by the warehouse
      stock,
      availabilityStatus: deriveStatus(stock),
      thumbnail: productImageUrl(product.image) ?? buildThumbnail(product),
    };
  });
  return { items, fromOfflineCache };
}

/* ------------------------------ Query parsing ------------------------------ */

const toNumber = (value, fallback = null) => {
  if (value === null || value === '') return fallback;
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
};

/** Turns URLSearchParams into a clean, validated query object. */
export function parseListQuery(searchParams) {
  const get = (key) => searchParams.get(key)?.trim() ?? '';
  const sort = SORT_FIELDS[get('sort')] ? get('sort') : 'featured';
  const order = ['asc', 'desc'].includes(get('order')) ? get('order') : SORT_FIELDS[sort].defaultOrder;
  const limit = Math.min(MAX_LIMIT, Math.max(1, toNumber(get('limit'), DEFAULT_PAGE_SIZE)));

  const query = {
    q: get('q').toLowerCase(),
    category: PRODUCT_CATEGORIES.includes(get('category')) ? get('category') : '',
    brand: get('brand'),
    minPrice: toNumber(get('minPrice')),
    maxPrice: toNumber(get('maxPrice')),
    minRating: toNumber(get('minRating'), 0),
    status: AVAILABILITY_STATUSES.includes(get('status')) ? get('status') : '',
    year: toNumber(get('year')),
    onSale: get('onSale') === 'true',
    ids: get('ids') ? get('ids').split(',').map(Number).filter(Number.isInteger) : null,
    sort,
    order,
    page: Math.max(1, Math.floor(toNumber(get('page'), 1))),
    limit,
  };

  if (query.minPrice !== null && query.maxPrice !== null && query.minPrice > query.maxPrice) {
    throw new ApiError(400, 'INVALID_QUERY', 'minPrice cannot be greater than maxPrice.');
  }
  return query;
}

function matches(product, query) {
  if (query.ids && !query.ids.includes(product.id)) return false;
  if (query.q) {
    const text = [product.title, product.brand, product.category, product.sku, product.specs, ...(product.tags || [])]
      .join(' ')
      .toLowerCase();
    if (!text.includes(query.q)) return false;
  }
  if (query.category && product.category !== query.category) return false;
  if (query.brand && product.brand !== query.brand) return false;
  if (query.minPrice !== null && product.price < query.minPrice) return false;
  if (query.maxPrice !== null && product.price > query.maxPrice) return false;
  if (query.minRating && product.rating < query.minRating) return false;
  if (query.status && product.availabilityStatus !== query.status) return false;
  if (query.year && product.releaseYear !== query.year) return false;
  if (query.onSale && !(product.discountPercentage > 0)) return false;
  return true;
}

const COMPARATORS = {
  featured: (a, b) => a.id - b.id,
  price: (a, b) => a.price - b.price,
  rating: (a, b) => a.rating - b.rating,
  title: (a, b) => a.title.localeCompare(b.title),
  newest: (a, b) => a.releaseYear - b.releaseYear || a.id - b.id,
  stock: (a, b) => a.stock - b.stock,
};

/* --------------------------------- Handlers -------------------------------- */

async function listProducts(searchParams, signal) {
  const query = parseListQuery(searchParams);
  const { items, fromOfflineCache } = await loadProducts(signal);
  const direction = query.order === 'desc' ? -1 : 1;
  const filtered = items
    .filter((product) => matches(product, query))
    .sort((a, b) => COMPARATORS[query.sort](a, b) * direction);

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / query.limit));
  const page = Math.min(query.page, totalPages);
  const start = (page - 1) * query.limit;

  return {
    items: filtered.slice(start, start + query.limit),
    total,
    page,
    limit: query.limit,
    totalPages,
    fromOfflineCache,
  };
}

async function getFacets(signal) {
  const { items, fromOfflineCache } = await loadProducts(signal);
  const prices = items.map((p) => p.price);
  return {
    categories: PRODUCT_CATEGORIES,
    statuses: AVAILABILITY_STATUSES,
    brands: [...new Set(items.map((p) => p.brand))].sort(),
    years: [...new Set(items.map((p) => p.releaseYear))].sort((a, b) => b - a),
    priceRange: { min: Math.min(...prices), max: Math.max(...prices) },
    fromOfflineCache,
  };
}

async function getProduct(rawId, signal) {
  if (!/^\d+$/.test(rawId)) {
    throw new ApiError(400, 'INVALID_ID', `"${rawId}" is not a valid product id. Ids are numbers.`);
  }
  const { items, fromOfflineCache } = await loadProducts(signal);
  const item = items.find((p) => p.id === Number(rawId));
  if (!item) throw new ApiError(404, 'NOT_FOUND', `Product #${rawId} does not exist.`);
  const relatedItems = items
    .filter((p) => p.category === item.category && p.id !== item.id)
    .sort((a, b) => b.rating - a.rating)
    .slice(0, 3);
  return { item, relatedItems, fromOfflineCache };
}

/* --------------------------------- Router ---------------------------------- */

/**
 * apiGet('/products?category=Laptops&sort=price&order=desc&page=2')
 * @returns {Promise<{status: number, data: any}>}
 */
export async function apiGet(path, { signal } = {}) {
  await networkDelay(signal);
  const url = new URL(path, 'https://api.techvault.local');
  const segments = url.pathname.split('/').filter(Boolean);

  if (segments[0] !== 'products' || segments.length > 2) {
    throw new ApiError(404, 'NOT_FOUND', `Unknown endpoint ${url.pathname}`);
  }
  if (segments.length === 1) return { status: 200, data: await listProducts(url.searchParams, signal) };
  if (segments[1] === 'facets') return { status: 200, data: await getFacets(signal) };
  return { status: 200, data: await getProduct(decodeURIComponent(segments[1]), signal) };
}

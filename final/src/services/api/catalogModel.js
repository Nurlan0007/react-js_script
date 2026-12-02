/**
 * Product data model of the TechVault catalog.
 *
 * @typedef {Object} Product
 * @property {number}   id                   Unique numeric id (1…120)
 * @property {string}   title                Brand + model name
 * @property {string}   sku                  Stock keeping unit, e.g. "TV-MON-079"
 * @property {Category} category             One of PRODUCT_CATEGORIES
 * @property {string}   brand
 * @property {number}   price                Current price in USD
 * @property {number}   discountPercentage   0–50
 * @property {number}   rating               1–5
 * @property {number}   baseStock            Units received by the warehouse (products.json)
 * @property {number}   stock                LIVE stock = baseStock − units sold (Firestore inventory)
 * @property {Status}   availabilityStatus   Derived from stock (see deriveStatus)
 * @property {string}   weight
 * @property {string}   dimensions
 * @property {string}   warrantyInformation
 * @property {string}   shippingInformation
 * @property {string}   returnPolicy
 * @property {number}   minimumOrderQuantity
 * @property {number}   releaseYear
 * @property {string}   specs
 * @property {string}   description
 * @property {string[]} connectivity         Ports / radios, used by the setup compatibility checker
 * @property {string[]} tags
 * @property {{reviewer:string, rating:number, date:string, comment:string}[]} reviews
 * @property {string}   image                Photo path, e.g. "images/products/monitor-3.jpg" (public/)
 * @property {string}   thumbnail            Full photo URL added by the API (SVG drawing as fallback)
 */

export const PRODUCT_CATEGORIES = [
  'Laptops',
  'Smartphones',
  'Tablets',
  'Monitors',
  'Peripherals',
  'Audio',
  'Accessories',
  'Wearables',
];

export const AVAILABILITY_STATUSES = ['In Stock', 'Low Stock', 'Out of Stock'];

export const LOW_STOCK_THRESHOLD = 10;

/** Fields that can be used with ?sort= (direction with ?order=asc|desc). */
export const SORT_FIELDS = {
  featured: { label: 'Featured', defaultOrder: 'asc' },
  price: { label: 'Price', defaultOrder: 'asc' },
  rating: { label: 'Rating', defaultOrder: 'desc' },
  title: { label: 'Name', defaultOrder: 'asc' },
  newest: { label: 'Release year', defaultOrder: 'desc' },
  stock: { label: 'Stock', defaultOrder: 'desc' },
};

export const PAGE_SIZES = [6, 12, 24, 48];
export const DEFAULT_PAGE_SIZE = 12;

export function deriveStatus(stock) {
  if (stock <= 0) return 'Out of Stock';
  if (stock < LOW_STOCK_THRESHOLD) return 'Low Stock';
  return 'In Stock';
}

/** Price before the discount, or null when there is no discount. */
export function originalPrice(product) {
  return product.discountPercentage > 0
    ? Math.round(product.price / (1 - product.discountPercentage / 100))
    : null;
}

const PALETTES = {
  Laptops: { bg1: '#0f172a', bg2: '#1e3a8a', accent: '#38bdf8', icon: 'LAPTOP' },
  Smartphones: { bg1: '#1e1b4b', bg2: '#312e81', accent: '#a78bfa', icon: 'PHONE' },
  Tablets: { bg1: '#042f2e', bg2: '#115e59', accent: '#2dd4bf', icon: 'TABLET' },
  Monitors: { bg1: '#172554', bg2: '#1e40af', accent: '#93c5fd', icon: 'DISPLAY' },
  Peripherals: { bg1: '#3f1d38', bg2: '#701a75', accent: '#f0abfc', icon: 'INPUT' },
  Audio: { bg1: '#3b0764', bg2: '#581c87', accent: '#e879f9', icon: 'AUDIO' },
  Accessories: { bg1: '#1c1917', bg2: '#3f3f46', accent: '#fbbf24', icon: 'GEAR' },
  Wearables: { bg1: '#064e3b', bg2: '#065f46', accent: '#34d399', icon: 'WATCH' },
};

const escapeXml = (value) =>
  String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** URL of a product photo from its `image` path (works with any VITE_BASE_PATH). */
export function productImageUrl(image) {
  return image ? `${import.meta.env.BASE_URL}${image}` : null;
}

/** Self-contained SVG drawing — fallback when a product has no photo. */
export function buildThumbnail(product) {
  const p = PALETTES[product.category] || PALETTES.Accessories;
  const title = escapeXml(String(product.title).slice(0, 30));
  const brand = escapeXml(product.brand).toUpperCase();
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 300"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${p.bg1}"/><stop offset="1" stop-color="${p.bg2}"/></linearGradient></defs><rect width="480" height="300" fill="url(#g)"/><circle cx="410" cy="60" r="95" fill="${p.accent}" opacity=".12"/><circle cx="75" cy="250" r="80" fill="${p.accent}" opacity=".08"/><rect x="165" y="62" width="150" height="100" rx="14" fill="rgba(15,23,42,.55)" stroke="${p.accent}" stroke-width="2"/><text x="240" y="120" fill="${p.accent}" font-family="Inter,system-ui,sans-serif" font-size="13" font-weight="800" text-anchor="middle" letter-spacing="2">${p.icon}</text><text x="240" y="208" fill="#94a3b8" font-family="Inter,system-ui,sans-serif" font-size="12" font-weight="600" text-anchor="middle" letter-spacing="1">${brand}</text><text x="240" y="236" fill="#f8fafc" font-family="Inter,system-ui,sans-serif" font-size="17" font-weight="700" text-anchor="middle">${title}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

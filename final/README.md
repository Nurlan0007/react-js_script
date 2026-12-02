# TechVault — Tech Store with a Setup Builder

**React End-Term Project** · Author: Nurlan Tlek ([@Nurlan0007](https://github.com/Nurlan0007))

**Live app:** _add your HTTPS URL here after deploying_
**Repository:** https://github.com/Nurlan0007/react-js_script (folder `final/`)

TechVault is an online tech store where you **plan a complete desk setup** (laptop, monitor,
keyboard, audio…) for a purpose and a budget. A rule engine checks the setup for missing
parts, port incompatibilities, budget and live stock. You then **buy the whole setup in one
order**, which reserves stock in a transaction, and follow the order from *placed* to
*delivered*.

---

## Features

| Area | What it does |
| --- | --- |
| **Catalog (primary entity)** | 120 products in 8 categories. API search, **7 filters** (category, brand, price range, rating, availability, release year, on sale), **6 sort fields** with asc/desc, pagination with page size 6/12/24/48. Everything is in the URL. |
| **Product details** | Fetched separately by id. 12 fields + reviews, related products, 400 (bad id) / 404 handling. |
| **Setups (secondary entity, full CRUD)** | Create, read, update, delete Setups in Firestore. Form validation, loading/error/success toasts, delete confirmation. |
| **Setup checker** | Budget meter, missing parts for the purpose, port compatibility (monitor ↔ laptop, hubs), live stock, 0–100 score. |
| **Checkout & orders (business operation)** | Buy the cart **or a whole Setup**. Promo codes, VAT, shipping. One transaction checks stock, increases `inventory.sold`, creates the order and empties the cart. Cancelling returns the stock. Live order timeline. |
| **Personal data** | Cart, favorites (with editable note + priority, price-drop alert), setups, orders. Guests keep the cart and favorites in localStorage; on sign-in they are merged into the account. |
| **Auth** | Firebase Auth: sign up (email check, 8+ chars, a number, a special character, confirmation), log in, Google, log out, persistent session, protected routes. |
| **Dashboard** | 4 personal stats + 6 catalog stats, 5 breakdowns. Click a bar to filter, or a card to open the matching records. |
| **PWA** | Installable, hand-written Service Worker, cached app shell, network-first catalog API, cache-first images/fonts, offline page, online/offline indicator, update prompt. |

Promo codes: `VAULT10` (10% off), `SETUP15` (15% off a whole Setup), `FREESHIP`, `BIGDESK` (20% over $3,000).

---

## Tech stack

React 18 · Vite 5 · React Router 6 · Redux Toolkit · Firebase Authentication · Cloud Firestore ·
Service Worker (no Workbox) · plain CSS.

---

## Getting started

```bash
cd final
npm install
cp .env.example .env.local   # then fill in the values (see below)
npm run dev                  # http://localhost:5173
```

Production build + local preview (the Service Worker only runs here, not in `npm run dev`):

```bash
npm run build
npm run preview              # http://localhost:4173
```

Regenerate the product data (deterministic): `npm run generate:products`.

Product photos: `public/images/products/` (55 photos, 20 device types). Every product has an
`image` field chosen by its type (laptop, monitor, keyboard, mouse, headphones, microphone, smartwatch…).
The sources are listed in `scripts/product-images.json`; `node scripts/download-images.mjs`
downloads any missing ones. Photos are pre-cached by the Service Worker, so they show offline too.

### Credits

Product photos: [Unsplash](https://unsplash.com), free under the [Unsplash License](https://unsplash.com/license).
They show the device type, not the exact model sold.

### Environment variables

| Name | Required | Description |
| --- | --- | --- |
| `VITE_FIREBASE_API_KEY` | yes | Firebase Web app config |
| `VITE_FIREBASE_AUTH_DOMAIN` | yes | 〃 |
| `VITE_FIREBASE_PROJECT_ID` | yes | 〃 |
| `VITE_FIREBASE_STORAGE_BUCKET` | yes | 〃 |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | yes | 〃 |
| `VITE_FIREBASE_APP_ID` | yes | 〃 |
| `VITE_BASE_PATH` | no | `/` (default, Vercel) or `/repo-name/` for GitHub Pages |
| `VITE_CACHE_TTL_MS` | no | Query cache freshness, default `60000` |
| `VITE_USE_LOCAL_BACKEND` | no | **Development only.** `true` runs auth + user data in localStorage when there are no Firebase keys. Ignored when keys are set. Never set it on the deployed app. |

### Firebase setup

1. Firebase Console → create a project → add a **Web app** → copy the config into `.env.local`.
2. **Authentication** → Sign-in method → enable **Email/Password** and **Google**.
3. **Firestore Database** → create database (production mode).
4. Firestore → **Rules** → paste [`firestore.rules`](firestore.rules) → Publish
   (or `firebase deploy --only firestore:rules`).
5. Authentication → Settings → **Authorized domains** → add your deployed domain.

### Deployment (Vercel)

Import the repository in Vercel and set **Root Directory = `final`**, framework **Vite**, then add
all `VITE_FIREBASE_*` variables in *Project Settings → Environment Variables*. [`vercel.json`](vercel.json)
rewrites every route to `index.html` (SPA) and serves `sw.js` with `no-cache`.

---

## Architecture

```
src/
├─ pages/            one component per route (account/* are nested routes)
├─ components/       reusable UI: Card, Modal, FormField, StatCard, BreakdownBars, PriceSummary…
├─ hooks/            custom hooks — the bridge between components and Redux/services
├─ features/         Redux Toolkit slices, thunks and memoized selectors
├─ services/         API calls, Firestore, caching, persistence (no React here)
│  ├─ api/           fake REST server + product data model
│  └─ backend/       document database adapter (Firestore / local dev)
├─ domain/           pure business rules: cart, pricing, setupRules, orderStatus
├─ context/          AuthContext, ToastContext
├─ utils/            validation, formatting
└─ styles/
```

**Rule of thumb:** components render and handle clicks → hooks provide data and actions →
thunks call services → services talk to the API / Firestore. Components never call
`fetch`, Firestore or `localStorage` directly (only `services/` does).

```
Component → custom hook → dispatch(thunk) → service → Fake API / Firestore
    ↑                                                        │
    └──── useSelector(memoized selector) ◄── slice reducer ◄─┘
```

### Routing

```
/                         RootLayout (navbar, footer, <Suspense>)
├─ index                  Home                      (eager)
├─ about · login · signup                           (lazy)
├─ products               ProductsList              (lazy)
│  └─ :id                 ProductDetails            (lazy, dynamic)
├─ cart                   Cart                      (lazy)
├─ dashboard              Dashboard                 (lazy)
├─ <ProtectedRoute>       redirects guests to /login and returns them afterwards
│  ├─ checkout            Checkout (?setup=id)
│  └─ account             AccountLayout (tabs + <Outlet/>)
│     ├─ index            Profile
│     ├─ favorites
│     ├─ setups           Secondary Entity Management
│     ├─ setups/:setupId
│     ├─ orders           Purchases (?status=)
│     └─ orders/:orderId
└─ *                      NotFound (404)
```

### State management

| Where | What |
| --- | --- |
| Redux `products`, `productDetails`, `dashboard` | Catalog data. Products are stored once (`createEntityAdapter`); other slices keep ids. |
| Redux `session` | Whose data is loaded. `loadUserData(uid)` merges guest data, loads everything, ignores stale loads. |
| Redux `cart` | Optimistic updates with rollback on failure. |
| Redux `favorites`, `setups`, `orders` | Entity adapters + mutation status. |
| `AuthContext` | Firebase user, auth loading and errors. |
| `ToastContext` | Notifications (UI only). |
| URL (`useSearchParams`) | Catalog search, filters, sort, page, page size; order status filter. |
| Local `useState` | Form inputs, modals, search box text, dashboard filters. |

### Custom hooks

| Hook | Kind | Purpose |
| --- | --- | --- |
| `useDebounce` | debounce | Delays the search text (350 ms) before it reaches the URL. |
| `useApiQuery` | data fetching | Generic `{ data, loading, error, refetch }`, abort + stale-response guard, refetch on reconnect. |
| `useProducts`, `useProductDetails`, `useDashboardStats` | data fetching | Redux-backed catalog data with request ids. |
| `useCatalogFilters` | business | URL ⇄ filters sync, debounced search, reset. |
| `useCart`, `useFavorites` | business | Personal data actions for guests and users. |
| `useSetups`, `useSetup` | business | Setup CRUD + memoized rule-engine analysis with live stock. |
| `useCheckout` | business | Live prices/stock, totals, promo, place order. |
| `useOrders`, `useOrder` | business | History, live stage, cancel, stats. |
| `useUserDataSync` | business | Loads the right user's data when auth changes. |
| `useLiveProducts`, `useFacets`, `useOnlineStatus`, `useServiceWorker`, `useNow`, `useReload`, `useCacheInspector` | helpers | |

---

## API documentation

### 1. Products — Fake REST API (`src/services/api/fakeServer.js`)

An extended version of the course Fake API. Every call returns a **Promise** after a random
250–500 ms delay, so responses can arrive out of order. Filtering, sorting and pagination
happen **inside the API** on the full dataset (`public/api/products.json` + live stock from
Firestore `inventory`).

#### `GET /products`

| Param | Type | Example | Notes |
| --- | --- | --- | --- |
| `q` | string | `oled` | Search in title, brand, category, SKU, specs, tags |
| `category` | enum | `Monitors` | One of 8 categories |
| `brand` | string | `Dell` | Exact brand |
| `minPrice`, `maxPrice` | number | `500`, `1000` | 400 if min > max |
| `minRating` | number | `4.5` | |
| `status` | enum | `Low Stock` | `In Stock`, `Low Stock`, `Out of Stock` (derived from live stock) |
| `year` | number | `2025` | Release year |
| `onSale` | `true` | `true` | Discounted only |
| `ids` | csv | `3,87,105` | Used by cart / setup / checkout for live data |
| `sort` | enum | `price` | `featured`, `price`, `rating`, `title`, `newest`, `stock` |
| `order` | `asc`/`desc` | `desc` | Default depends on the field |
| `page` | number | `2` | 1-based, clamped to the last page |
| `limit` | number | `12` | 1–200 |

Response: `{ items: Product[], total, page, limit, totalPages, fromOfflineCache }`

#### `GET /products/:id`
Response: `{ item: Product, relatedItems: Product[3], fromOfflineCache }` ·
`400 INVALID_ID` for non-numeric ids · `404 NOT_FOUND`.

#### `GET /products/facets`
Response: `{ categories, statuses, brands, years, priceRange: {min, max} }` — options for the filter controls.

Client wrapper: `src/services/productsApi.js` caches every answer in the query cache
(`['products', 'list' | 'detail' | 'byIds' | 'all' | 'facets', …]`, 60 s TTL). Placing or
cancelling an order calls `invalidateProducts()`.

### 2. Firestore collections

| Path | Model | Access |
| --- | --- | --- |
| `users/{uid}/cart/current` | `{ items: CartLine[], updatedAt }` | owner |
| `users/{uid}/favorites/{productId}` | `Favorite` | owner |
| `users/{uid}/setups/{setupId}` | `Setup` (validated in rules) | owner |
| `users/{uid}/orders/{orderId}` | `Order` (create, then cancel only) | owner |
| `inventory/{productId}` | `{ sold: int, updatedAt }` | public read, signed-in write of `sold` only |

### Data models

```ts
Product   { id, title, sku, category, brand, price, discountPercentage, rating,
            baseStock, stock, availabilityStatus, weight, dimensions, warrantyInformation,
            shippingInformation, returnPolicy, minimumOrderQuantity, releaseYear, specs,
            description, connectivity: string[], tags: string[], reviews[], thumbnail }
CartLine  { productId, title, price, category, brand, connectivity, qty }        // 1–10
Favorite  { productId, title, price, category, brand, note, priority, addedAt }
Setup     { id, name, purpose: 'gaming'|'studio'|'office'|'student'|'streaming',
            budget, notes, items: CartLine[], createdAt, updatedAt }
Order     { id, number, items: CartLine[], source: 'cart'|'setup', setupId, setupName,
            pricing: { subtotal, discount, promoCode, shipping, tax, total },
            shippingAddress: { fullName, phone, city, address },
            status: 'active'|'cancelled', createdAt, cancelledAt }
```

Full JSDoc definitions: `services/api/catalogModel.js`, `domain/cart.js`, `domain/setupRules.js`,
`services/userDataService.js`, `services/ordersService.js`.

---

## Caching, stale data and offline

| Layer | Strategy |
| --- | --- |
| Query cache (`services/cacheService.js`) | Structured keys, 60 s TTL, shared in-flight requests, sequence numbers so an invalidated or older response is never stored, prefix invalidation. |
| Redux thunks | Previous request aborted on change; slices ignore responses whose `requestId` is not the newest. |
| Search | Debounced 350 ms; canonical query string → equal searches = one request. |
| Service Worker (`public/sw.js`) | Pre-cache app shell (versioned per build) · **network-first** for `api/products.json` and pages · **cache-first** for images and fonts · max entries per cache · old caches removed on activate. |
| Firestore | `persistentLocalCache` (IndexedDB): cart, favorites, setups and orders readable offline, writes queued. Checkout needs a connection (transaction). |
| Offline UI | `offline.html` for unvisited pages, "showing cached data" banner, online/offline badge, refetch on reconnect, "new version" prompt. |

---

## Requirements checklist

| Requirement | Where |
| --- | --- |
| Nested routes, shared layout, dynamic routes, 404 | `src/App.jsx`, `RootLayout`, `AccountLayout`, `NotFound` |
| Lazy loading ≥ 3 pages | 16 pages via `React.lazy` in `App.jsx`, `<Suspense>` in `RootLayout` |
| Protected route | `ProtectedRoute` (layout route) for `/checkout` and `/account/*` |
| 100+ items, list + details fetched separately, 7+ fields | `public/api/products.json` (120), `fakeServer.js`, `ProductDetails.jsx` (12 fields) |
| Search + 5 filters + 2 sort fields + page size, in URL | `useCatalogFilters`, `ProductsList` |
| Secondary entity full CRUD with validation/feedback | Setups: `setupsService`, `setupsSlice`, `Setups.jsx`, `SetupFormModal`, `firestore.rules` |
| Custom business operation | Checkout/cancel transactions: `ordersService.js` |
| Auth: signup rules, login/logout, persistent, user info | `authService`, `AuthContext`, `Signup`, `Login`, `NavBar`, `Profile` |
| Personalized persistent data, no cross-user access | `userDataService`, `sessionSlice`, `firestore.rules` |
| Global state + 3 meaningful hooks | Redux Toolkit store (8 slices), hooks table above |
| PWA + offline page + indicator + caching strategy | `public/manifest.json`, `public/sw.js`, `public/offline.html`, `NetworkStatus` |
| Dashboard 4+ stats, 2+ breakdowns, interactive | `Dashboard.jsx`, `dashboardSelectors`, `ordersSelectors` |

---

## Demo script (defense)

1. As a guest: search “monitor”, filter by brand + price, sort by price desc, change page size → refresh the page (state kept) → Back button.
2. Add a product to the cart and to favorites as a guest → sign up (show the password rules) → the guest data is merged.
3. Create a Setup “Home office”, add a USB-C-only laptop + an HDMI-only monitor → see *over budget* and *compatibility* warnings → swap the laptop → score 100.
4. *Buy this setup* with `SETUP15` → order page with timeline → catalog shows lower stock (cache invalidated).
5. Cancel the order → stock returns. Dashboard → click a breakdown bar.
6. Log out → `/account` redirects to `/login` → log in → data is still there.
7. DevTools → Application: manifest, Service Worker, Cache Storage → Network *Offline* → visited pages + cached catalog work, new page shows the offline page.

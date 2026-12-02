import { Link } from 'react-router-dom';
import { PageHeader } from '../components/ui.jsx';
import { PROMO_CODES } from '../domain/pricing.js';

const FEATURES = [
  ['Catalog', '120 products, API search, 8 filters, 6 sort fields, pagination — all in the URL.'],
  ['Setup Builder', 'Create, edit and delete Setups. A rule engine checks budget, missing parts, ports and stock.'],
  ['Checkout & orders', 'Buy a cart or a whole Setup. Stock is reserved in a transaction; cancel returns it.'],
  ['Account', 'Firebase Authentication, per-user data in Firestore, guest cart merged on login.'],
  ['Offline', 'Installable PWA, cached app shell and catalog, offline page, online/offline indicator.'],
];

/** /about — what the project is and how it is built. */
export default function About() {
  return (
    <div className="about-page">
      <PageHeader
        eyebrow="About"
        title="About TechVault"
        subtitle="React end-term project: a tech store where you plan complete desk setups and buy them in one order."
      />

      <section className="panel">
        <h2>What you can do</h2>
        <dl className="kv-list wide">
          {FEATURES.map(([title, text]) => (
            <div key={title}><dt>{title}</dt><dd>{text}</dd></div>
          ))}
        </dl>
      </section>

      <section className="panel">
        <h2>How it is built</h2>
        <ul className="plain-list">
          <li><strong>React 18 + Vite</strong>, React Router 6 with nested routes, a shared layout and lazy-loaded pages.</li>
          <li><strong>Redux Toolkit</strong> for shared data (catalog, cart, favorites, setups, orders); Context for auth and toasts.</li>
          <li><strong>Services layer</strong>: a fake REST API for products, Firestore for user data, a query cache with TTL and invalidation.</li>
          <li><strong>Domain rules</strong> as pure functions: cart, pricing, setup analysis, order status.</li>
          <li><strong>PWA</strong>: hand-written Service Worker with network-first and cache-first strategies.</li>
        </ul>
      </section>

      <section className="panel">
        <h2>Promo codes to try</h2>
        <ul className="plain-list">
          {Object.entries(PROMO_CODES).map(([code, promo]) => (
            <li key={code}><code>{code}</code> — {promo.label}</li>
          ))}
        </ul>
        <Link to="/products" className="btn btn-primary">Start shopping</Link>
      </section>
    </div>
  );
}

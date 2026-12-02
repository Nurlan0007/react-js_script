import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useApiQuery } from '../hooks/useApiQuery.js';
import { fetchProducts } from '../services/productsApi.js';
import { PRODUCT_CATEGORIES } from '../services/api/catalogModel.js';
import Card from '../components/Card.jsx';
import Loader from '../components/Loader.jsx';

const STEPS = [
  { icon: '🧩', title: 'Plan a Setup', text: 'Pick a purpose (gaming, studio, office…) and a budget.' },
  { icon: '🔌', title: 'Let it check', text: 'Missing parts, port problems, over budget, low stock — flagged live.' },
  { icon: '📦', title: 'Buy it in one go', text: 'Check out the whole setup, then follow your order to your door.' },
];

const CATEGORY_ICONS = {
  Laptops: '💻', Smartphones: '📱', Tablets: '📲', Monitors: '🖥️',
  Peripherals: '⌨️', Audio: '🎧', Accessories: '🔌', Wearables: '⌚',
};

/** / — landing page. Not lazy-loaded, so the first paint is fast. */
export default function Home() {
  const { isAuthenticated, user } = useAuth();
  const topRated = useApiQuery(
    (options) => fetchProducts({ sort: 'rating', order: 'desc', limit: 4 }, options),
    'home-top-rated'
  );

  return (
    <div className="home-page">
      <section className="hero-banner">
        <div className="hero-content">
          <span className="eyebrow-badge">Tech store + Setup Builder</span>
          <h1 className="hero-title">
            Build your whole desk, <span className="text-gradient">not just a cart.</span>
          </h1>
          <p className="hero-description">
            TechVault checks that your laptop, monitor, keyboard and headphones fit your budget and
            actually connect to each other — then lets you buy the entire setup at once.
          </p>
          <div className="hero-cta-group">
            <Link to={isAuthenticated ? '/account/setups' : '/signup'} className="btn btn-primary btn-lg">
              {isAuthenticated ? 'Open my setups' : 'Start a setup — free'}
            </Link>
            <Link to="/products" className="btn btn-outline btn-lg">Browse 120 products</Link>
          </div>
          {isAuthenticated && <p className="muted">Welcome back, {user.displayName}.</p>}
        </div>
      </section>

      <section className="steps-grid" aria-label="How it works">
        {STEPS.map((step, index) => (
          <article key={step.title} className="step-card">
            <span className="step-icon" aria-hidden="true">{step.icon}</span>
            <h2>{index + 1}. {step.title}</h2>
            <p>{step.text}</p>
          </article>
        ))}
      </section>

      <section>
        <h2 className="section-title">Shop by category</h2>
        <div className="category-grid">
          {PRODUCT_CATEGORIES.map((category) => (
            <Link key={category} to={`/products?category=${encodeURIComponent(category)}`} className="category-tile">
              <span aria-hidden="true">{CATEGORY_ICONS[category]}</span>
              {category}
            </Link>
          ))}
        </div>
      </section>

      <section>
        <div className="section-heading-row">
          <h2 className="section-title">Top rated right now</h2>
          <Link to="/products?sort=rating" className="text-link">See all →</Link>
        </div>
        {topRated.loading ? (
          <Loader message="Loading top products…" />
        ) : topRated.error ? (
          <p className="muted">Could not load products. <button type="button" className="btn btn-ghost btn-sm" onClick={() => topRated.refetch(true)}>Retry</button></p>
        ) : (
          <div className="products-grid">
            {topRated.data.items.map((item) => <Card key={item.id} item={item} />)}
          </div>
        )}
      </section>
    </div>
  );
}

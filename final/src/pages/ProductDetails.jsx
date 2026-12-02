import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useProductDetails } from '../hooks/useProductDetails.js';
import { originalPrice } from '../services/api/catalogModel.js';
import { formatMoney } from '../domain/pricing.js';
import { MAX_QTY_PER_LINE } from '../domain/cart.js';
import Card from '../components/Card.jsx';
import Loader from '../components/Loader.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import OfflineDataNotice from '../components/OfflineDataNotice.jsx';
import { QuantityStepper, StockBadge } from '../components/ui.jsx';
import { AddToCartButton, AddToSetupMenu, FavoriteButton } from '../components/ProductActions.jsx';

/** /products/:id — one product, fetched by id separately from the list. */
export default function ProductDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { item, relatedItems, cacheMeta, loading, error, isInvalidId, isNotFound, retry } = useProductDetails(id);
  const [qty, setQty] = useState(1);

  if (loading) return <Loader message="Loading product…" />;

  if (error || !item) {
    return (
      <ErrorMessage
        title={isInvalidId ? 'Invalid product link' : isNotFound ? 'Product not found' : 'Could not load the product'}
        message={error}
        onRetry={isInvalidId || isNotFound ? undefined : retry}
        backTo="/products"
        backLabel="Back to catalog"
      />
    );
  }

  const oldPrice = originalPrice(item);
  const maxQty = Math.max(1, Math.min(item.stock, MAX_QTY_PER_LINE));
  const attributes = [
    ['Brand', item.brand],
    ['Category', item.category],
    ['SKU', item.sku],
    ['Release year', item.releaseYear],
    ['Rating', `★ ${item.rating.toFixed(2)} / 5`],
    ['Stock', `${item.stock} units · ${item.availabilityStatus}`],
    ['Connectivity', item.connectivity.join(', ')],
    ['Weight', item.weight],
    ['Dimensions', item.dimensions],
    ['Warranty', item.warrantyInformation],
    ['Shipping', item.shippingInformation],
    ['Returns', item.returnPolicy],
  ];

  return (
    <div className="product-details-page">
      <OfflineDataNotice cacheMeta={cacheMeta} />

      <nav className="details-top-nav" aria-label="Product navigation">
        <button type="button" className="btn btn-outline btn-sm" onClick={() => navigate(-1)}>← Back</button>
        <Link to={`/products?category=${encodeURIComponent(item.category)}`} className="btn btn-ghost btn-sm">
          More {item.category}
        </Link>
      </nav>

      <section className="details-hero-card">
        <div className="details-media-col">
          <img src={item.thumbnail} alt={item.title} className="details-main-image" />
          <div className="details-tags-row">
            {item.tags.map((tag) => (
              <Link key={tag} to={`/products?q=${encodeURIComponent(tag)}`} className="tag-chip">#{tag}</Link>
            ))}
          </div>
        </div>

        <div className="details-info-col">
          <div className="details-badges-row">
            <span className="card-category-pill">{item.category}</span>
            <StockBadge status={item.availabilityStatus} />
            {item.discountPercentage > 0 && <span className="discount-badge">-{item.discountPercentage}%</span>}
          </div>
          <p className="details-brand">{item.brand}</p>
          <h1 className="details-title">{item.title}</h1>
          <p className="details-description">{item.description}</p>

          <div className="details-price-banner">
            <div>
              <span className="details-price-current">{formatMoney(item.price)}</span>
              {oldPrice && <span className="details-price-original">{formatMoney(oldPrice)}</span>}
            </div>
            <div className="details-rating-pill">★ {item.rating.toFixed(2)} · {item.reviews.length} reviews</div>
          </div>

          <div className="purchase-box">
            <QuantityStepper value={qty} onChange={setQty} max={maxQty} disabled={item.stock === 0} />
            <AddToCartButton product={item} qty={qty} className="btn btn-primary" />
            <FavoriteButton product={item} withLabel />
          </div>
          <AddToSetupMenu product={item} />

          <div className="specs-highlight-box">
            <strong>Key specs</strong>
            <p>{item.specs}</p>
          </div>
        </div>
      </section>

      <section className="details-attributes-section">
        <h2>Specifications</h2>
        <dl className="attributes-grid">
          {attributes.map(([label, value]) => (
            <div key={label} className="attr-cell">
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="details-reviews-section">
        <h2>Reviews ({item.reviews.length})</h2>
        <div className="reviews-grid">
          {item.reviews.map((review, index) => (
            <div key={index} className="review-card">
              <div className="review-top">
                <strong>{review.reviewer}</strong>
                <span className="review-stars">★ {review.rating}</span>
              </div>
              <p className="review-comment">“{review.comment}”</p>
              <span className="review-date">{review.date}</span>
            </div>
          ))}
        </div>
      </section>

      {relatedItems.length > 0 && (
        <section className="related-items-section">
          <div className="section-heading-row">
            <h2>Top rated in {item.category}</h2>
            <Link to={`/products?category=${encodeURIComponent(item.category)}&sort=rating`} className="text-link">
              View all →
            </Link>
          </div>
          <div className="products-grid">
            {relatedItems.map((related) => <Card key={related.id} item={related} />)}
          </div>
        </section>
      )}
    </div>
  );
}

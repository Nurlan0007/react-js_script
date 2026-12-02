import { Link } from 'react-router-dom';
import { originalPrice } from '../services/api/catalogModel.js';
import { formatMoney } from '../domain/pricing.js';
import { StockBadge } from './ui.jsx';
import { AddToCartButton, FavoriteButton } from './ProductActions.jsx';

/** Reusable product card used in the catalog, related products and the home page. */
export default function Card({ item }) {
  if (!item) return null;
  const oldPrice = originalPrice(item);

  return (
    <article className="product-card">
      <div className="card-media">
        <Link to={`/products/${item.id}`} className="card-image-link" tabIndex={-1} aria-hidden="true">
          <img src={item.thumbnail} alt="" className="card-thumbnail" loading="lazy" />
        </Link>
        <div className="card-badges">
          <StockBadge status={item.availabilityStatus} />
          {item.discountPercentage > 0 && <span className="discount-badge">-{item.discountPercentage}%</span>}
        </div>
        <div className="card-favorite">
          <FavoriteButton product={item} />
        </div>
      </div>

      <div className="card-body">
        <div className="card-meta-row">
          <Link to={`/products?category=${encodeURIComponent(item.category)}`} className="card-category-pill">
            {item.category}
          </Link>
          <span className="card-sku">{item.releaseYear}</span>
        </div>

        <h3 className="card-title">
          <Link to={`/products/${item.id}`}>{item.title}</Link>
        </h3>
        <p className="card-specs">{item.specs}</p>

        <div className="card-telemetry-row">
          <span className="card-rating" title={`Rated ${item.rating} out of 5`}>★ {item.rating.toFixed(2)}</span>
          <span className="card-stock">{item.stock > 0 ? `${item.stock} in stock` : 'Sold out'}</span>
        </div>

        <div className="card-footer">
          <div className="card-price-group">
            <span className="card-price">{formatMoney(item.price)}</span>
            {oldPrice && <span className="card-original-price">{formatMoney(oldPrice)}</span>}
          </div>
          <AddToCartButton product={item} />
        </div>
      </div>
    </article>
  );
}

import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useFavorites } from '../../hooks/useFavorites.js';
import { useCart } from '../../hooks/useCart.js';
import { useLiveProducts } from '../../hooks/useLiveProducts.js';
import { useToast } from '../../context/ToastContext.jsx';
import { FAVORITE_PRIORITIES } from '../../services/userDataService.js';
import { formatMoney } from '../../domain/pricing.js';
import Loader from '../../components/Loader.jsx';
import { EmptyState, PageHeader, ProductThumb } from '../../components/ui.jsx';

/** One favorite with an inline editor for the note and priority (update operation). */
function FavoriteRow({ favorite, live, onSave, onRemove, onAddToCart }) {
  const [editing, setEditing] = useState(false);
  const [note, setNote] = useState(favorite.note);
  const [priority, setPriority] = useState(favorite.priority);
  const priceDrop = live && live.price < favorite.price ? favorite.price - live.price : 0;

  return (
    <article className="favorite-row">
      <div className="line-info">
        <ProductThumb image={favorite.image ?? live?.image} />
        <Link to={`/products/${favorite.productId}`} className="line-title">{favorite.title}</Link>
        <span className="muted small">{favorite.brand} · {favorite.category} · saved {new Date(favorite.addedAt).toLocaleDateString()}</span>
        {priceDrop > 0 && <span className="field-success">Price dropped by {formatMoney(priceDrop)}!</span>}
        {live && live.stock === 0 && <span className="line-warning">Sold out</span>}
        {editing ? (
          <form
            className="favorite-edit"
            onSubmit={async (e) => {
              e.preventDefault();
              await onSave({ note, priority });
              setEditing(false);
            }}
          >
            <label htmlFor={`prio-${favorite.productId}`} className="sr-only">Priority</label>
            <select id={`prio-${favorite.productId}`} value={priority} onChange={(e) => setPriority(e.target.value)}>
              {Object.entries(FAVORITE_PRIORITIES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
            <label htmlFor={`note-${favorite.productId}`} className="sr-only">Note</label>
            <input id={`note-${favorite.productId}`} value={note} maxLength={200} placeholder="Why do you want it?" onChange={(e) => setNote(e.target.value)} />
            <button type="submit" className="btn btn-primary btn-sm">Save</button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditing(false)}>Cancel</button>
          </form>
        ) : (
          <p className="favorite-note">
            <span className={`priority-pill priority-${favorite.priority}`}>{FAVORITE_PRIORITIES[favorite.priority]}</span>
            {favorite.note || <span className="muted">No note</span>}
          </p>
        )}
      </div>
      <strong className="line-total">{formatMoney(live?.price ?? favorite.price)}</strong>
      <div className="favorite-actions">
        {!editing && <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditing(true)}>Edit</button>}
        <button type="button" className="btn btn-outline btn-sm" onClick={onAddToCart} disabled={live?.stock === 0}>Add to cart</button>
        <button type="button" className="btn-icon-action danger" onClick={onRemove} aria-label={`Remove ${favorite.title} from favorites`}>🗑</button>
      </div>
    </article>
  );
}

/** /account/favorites — wishlist with notes, priority, price-drop and stock alerts. */
export default function Favorites() {
  const { favorites, loading, updateFavorite, removeFavorite } = useFavorites();
  const { addToCart } = useCart();
  const { notify } = useToast();
  const [priorityFilter, setPriorityFilter] = useState('');
  const ids = useMemo(() => favorites.map((f) => f.productId), [favorites]);
  const live = useLiveProducts(ids);
  const visible = priorityFilter ? favorites.filter((f) => f.priority === priorityFilter) : favorites;

  const withToast = (promise, message) =>
    promise.then(() => notify(message, 'info')).catch((err) => notify(err.message, 'error'));

  if (loading) return <Loader message="Loading favorites…" />;

  return (
    <div className="favorites-page">
      <PageHeader eyebrow="Wishlist" title="Favorites" subtitle="Saved in your account — they stay after you log out and back in." />
      {favorites.length === 0 ? (
        <EmptyState icon="♡" title="No favorites yet" action={<Link to="/products" className="btn btn-primary">Browse products</Link>}>
          Tap the heart on any product to save it here.
        </EmptyState>
      ) : (
        <>
          <div className="chip-group" role="group" aria-label="Filter by priority">
            <button type="button" className={`chip ${!priorityFilter ? 'active' : ''}`} onClick={() => setPriorityFilter('')}>All ({favorites.length})</button>
            {Object.entries(FAVORITE_PRIORITIES).map(([value, label]) => (
              <button key={value} type="button" className={`chip ${priorityFilter === value ? 'active' : ''}`} onClick={() => setPriorityFilter(value)}>
                {label} ({favorites.filter((f) => f.priority === value).length})
              </button>
            ))}
          </div>
          <div className="line-list">
            {visible.map((favorite) => (
              <FavoriteRow
                key={favorite.productId}
                favorite={favorite}
                live={live.byId[favorite.productId]}
                onSave={(changes) => withToast(updateFavorite(favorite.productId, changes), 'Favorite updated.')}
                onRemove={() => withToast(removeFavorite(favorite.productId), `Removed ${favorite.title}.`)}
                onAddToCart={() => withToast(addToCart(live.byId[favorite.productId] ?? { ...favorite, id: favorite.productId }), `Added ${favorite.title} to cart.`)}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

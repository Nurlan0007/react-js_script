/**
 * Buttons that connect a product to the user's personal data:
 * FavoriteButton (wishlist), AddToCartButton, AddToSetupMenu.
 */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useFavorites } from '../hooks/useFavorites.js';
import { useCart } from '../hooks/useCart.js';
import { useSetups } from '../hooks/useSetups.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { MAX_QTY_PER_LINE } from '../domain/cart.js';

export function FavoriteButton({ product, withLabel = false }) {
  const { isFavorite, isPending, toggleFavorite } = useFavorites();
  const { notify } = useToast();
  const active = isFavorite(product.id);

  const handleClick = async () => {
    try {
      await toggleFavorite(product);
      notify(active ? `Removed ${product.title} from favorites.` : `Saved ${product.title} to favorites.`, 'info');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  return (
    <button
      type="button"
      className={`favorite-btn ${active ? 'active' : ''} ${withLabel ? 'btn btn-outline' : ''}`}
      onClick={handleClick}
      disabled={isPending(product.id)}
      aria-pressed={active}
      aria-label={active ? `Remove ${product.title} from favorites` : `Add ${product.title} to favorites`}
      title={active ? 'Remove from favorites' : 'Add to favorites'}
    >
      <span aria-hidden="true">{active ? '♥' : '♡'}</span>
      {withLabel && (active ? ' Saved' : ' Save')}
    </button>
  );
}

export function AddToCartButton({ product, qty = 1, className = 'btn btn-primary btn-sm' }) {
  const { addToCart, qtyInCart } = useCart();
  const { notify } = useToast();
  const inCart = qtyInCart(product.id);
  const soldOut = product.stock <= 0;
  const atLimit = inCart + qty > Math.min(product.stock, MAX_QTY_PER_LINE);

  const handleClick = async () => {
    try {
      await addToCart(product, qty);
      notify(`Added ${qty} × ${product.title} to your cart.`);
    } catch (err) {
      notify(`Could not update the cart: ${err.message}`, 'error');
    }
  };

  return (
    <button type="button" className={className} onClick={handleClick} disabled={soldOut || atLimit}>
      {soldOut ? 'Sold out' : atLimit ? 'Max in cart' : inCart > 0 ? `Add more (${inCart} in cart)` : 'Add to cart'}
    </button>
  );
}

/** Choose one of the user's setups and add the product to it. */
export function AddToSetupMenu({ product }) {
  const { isAuthenticated } = useAuth();
  const { setups, addProductToSetup, saving } = useSetups();
  const { notify } = useToast();
  const [setupId, setSetupId] = useState('');

  if (!isAuthenticated) {
    return (
      <p className="muted small">
        <Link to="/login">Log in</Link> to add this product to a Setup.
      </p>
    );
  }
  if (setups.length === 0) {
    return (
      <p className="muted small">
        No setups yet. <Link to="/account/setups">Create your first Setup</Link> to plan a full desk.
      </p>
    );
  }

  const handleAdd = async () => {
    const target = setups.find((s) => s.id === (setupId || setups[0].id));
    try {
      await addProductToSetup(target.id, product);
      notify(`Added to “${target.name}”.`);
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  return (
    <div className="add-to-setup">
      <label htmlFor={`setup-select-${product.id}`} className="sr-only">Choose a setup</label>
      <select id={`setup-select-${product.id}`} value={setupId || setups[0].id} onChange={(e) => setSetupId(e.target.value)}>
        {setups.map((setup) => (
          <option key={setup.id} value={setup.id}>{setup.name}</option>
        ))}
      </select>
      <button type="button" className="btn btn-outline btn-sm" onClick={handleAdd} disabled={saving}>
        + Add to setup
      </button>
    </div>
  );
}

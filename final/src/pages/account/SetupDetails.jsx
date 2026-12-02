import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useSetup, useSetups } from '../../hooks/useSetups.js';
import { useToast } from '../../context/ToastContext.jsx';
import { SETUP_PURPOSES } from '../../domain/setupRules.js';
import { formatMoney } from '../../domain/pricing.js';
import { MAX_QTY_PER_LINE } from '../../domain/cart.js';
import Loader from '../../components/Loader.jsx';
import SetupFormModal from '../../components/SetupFormModal.jsx';
import { EmptyState, ProductThumb, QuantityStepper } from '../../components/ui.jsx';

const LEVEL_ICON = { ok: '✓', warning: '!', error: '✕' };

/** /account/setups/:setupId — one Setup: products, live analysis, buy the whole setup. */
export default function SetupDetails() {
  const { setupId } = useParams();
  const navigate = useNavigate();
  const { notify } = useToast();
  const { updateSetup } = useSetups();
  const { setup, loading, notFound, liveProducts, liveLoading, analysis, setItemQty, removeItem } = useSetup(setupId);
  const [editing, setEditing] = useState(false);

  const run = (promise, success) =>
    promise.then(() => success && notify(success, 'info')).catch((err) => notify(err.message, 'error'));

  if (loading) return <Loader message="Loading setup…" />;
  if (notFound) {
    return (
      <EmptyState icon="🧩" title="Setup not found" action={<Link to="/account/setups" className="btn btn-primary">All setups</Link>}>
        It may have been deleted, or the link is wrong.
      </EmptyState>
    );
  }

  return (
    <div className="setup-details-page">
      <div className="details-top-nav">
        <Link to="/account/setups" className="btn btn-outline btn-sm">← All setups</Link>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditing(true)}>Edit details</button>
      </div>

      <header className="setup-hero">
        <div>
          <span className="card-category-pill">{SETUP_PURPOSES[setup.purpose]?.label}</span>
          <h1>{setup.name}</h1>
          {setup.notes && <p className="muted">{setup.notes}</p>}
        </div>
        <div className={`score-ring score-${analysis.score >= 80 ? 'good' : analysis.score >= 50 ? 'mid' : 'low'}`}>
          <strong>{analysis.score}</strong>
          <span>setup score</span>
        </div>
      </header>

      <div className="checkout-layout">
        <section className="line-list" aria-label="Products in this setup">
          {setup.items.length === 0 ? (
            <EmptyState icon="➕" title="No products yet" action={<Link to="/products" className="btn btn-primary">Browse the catalog</Link>}>
              Open any product and use “Add to setup”.
            </EmptyState>
          ) : (
            setup.items.map((line) => {
              const live = liveProducts[line.productId];
              return (
                <article key={line.productId} className="line-row">
                  <div className="line-info">
                    <ProductThumb image={line.image ?? live?.image} />
                    <Link to={`/products/${line.productId}`} className="line-title">{line.title}</Link>
                    <span className="muted small">{line.category} · {line.connectivity.join(', ')}</span>
                    {live && live.stock < line.qty && <span className="line-warning">Only {live.stock} in stock</span>}
                  </div>
                  <QuantityStepper
                    value={line.qty}
                    max={MAX_QTY_PER_LINE}
                    onChange={(qty) => run(setItemQty(line.productId, qty))}
                  />
                  <span className="line-total">{formatMoney((live?.price ?? line.price) * line.qty)}</span>
                  <button
                    type="button"
                    className="btn-icon-action danger"
                    onClick={() => run(removeItem(line.productId), `Removed ${line.title}.`)}
                    aria-label={`Remove ${line.title} from setup`}
                  >
                    🗑
                  </button>
                </article>
              );
            })
          )}
          <div className="line-list-actions">
            {analysis.missingCategories.length > 0 ? (
              analysis.missingCategories.map((category) => (
                <Link key={category} to={`/products?category=${encodeURIComponent(category)}`} className="btn btn-outline btn-sm">
                  + Find {category}
                </Link>
              ))
            ) : (
              <Link to="/products" className="btn btn-ghost btn-sm">+ Add more products</Link>
            )}
          </div>
        </section>

        <aside className="summary-card">
          <h2>Setup check</h2>
          {liveLoading && <p className="muted small">Checking live prices and stock…</p>}
          <div className="budget-meter large">
            <span className={analysis.total > analysis.budget ? 'over' : ''} style={{ width: `${Math.min(100, analysis.budgetUsedPercent)}%` }} />
          </div>
          <p className="small">{formatMoney(analysis.total)} of {formatMoney(analysis.budget)} budget ({analysis.budgetUsedPercent}%)</p>

          <ul className="findings-list">
            {analysis.findings.map((finding) => (
              <li key={finding.title} className={`finding finding-${finding.level}`}>
                <span className="finding-icon" aria-hidden="true">{LEVEL_ICON[finding.level]}</span>
                <div>
                  <strong>{finding.title}</strong>
                  <p>{finding.detail}</p>
                </div>
              </li>
            ))}
          </ul>

          <button
            type="button"
            className="btn btn-primary btn-block"
            disabled={!analysis.canCheckout}
            onClick={() => navigate(`/checkout?setup=${setup.id}`)}
          >
            Buy this setup
          </button>
          <p className="muted small">Tip: code <code>SETUP15</code> gives 15% off a whole setup.</p>
        </aside>
      </div>

      {editing && (
        <SetupFormModal
          title="Edit setup"
          submitLabel="Save changes"
          initial={setup}
          onClose={() => setEditing(false)}
          onSubmit={async (values) => {
            await updateSetup(setup.id, values);
            notify('Setup saved.');
          }}
        />
      )}
    </div>
  );
}

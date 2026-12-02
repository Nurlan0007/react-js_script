/**
 * Small reusable UI building blocks used across pages:
 * PageHeader, FormField, EmptyState, StatCard, BreakdownBars, QuantityStepper, StatusBadge.
 */
import { Link } from 'react-router-dom';
import { MAX_QTY_PER_LINE } from '../domain/cart.js';
import { productImageUrl } from '../services/api/catalogModel.js';

/** Small product photo for cart, setup, favorite and order rows. */
export function ProductThumb({ image }) {
  const src = productImageUrl(image);
  return src ? (
    <img className="line-thumb" src={src} alt="" loading="lazy" width="72" height="48" />
  ) : (
    <span className="line-thumb placeholder" aria-hidden="true">📦</span>
  );
}

export function PageHeader({ eyebrow, title, subtitle, actions }) {
  return (
    <header className="page-header-banner">
      <div>
        {eyebrow && <span className="eyebrow-badge">{eyebrow}</span>}
        <h1 className="page-title">{title}</h1>
        {subtitle && <p className="page-subtitle">{subtitle}</p>}
      </div>
      {actions && <div className="header-actions">{actions}</div>}
    </header>
  );
}

/** Label + input + error/hint, wired for screen readers (aria-invalid, aria-describedby). */
export function FormField({ id, label, error, hint, children }) {
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div className={`form-field ${error ? 'has-error' : ''}`}>
      <label htmlFor={id}>{label}</label>
      {children({ id, 'aria-invalid': Boolean(error), 'aria-describedby': describedBy })}
      {error ? (
        <span id={`${id}-error`} className="field-error" role="alert">{error}</span>
      ) : hint ? (
        <span id={`${id}-hint`} className="field-hint">{hint}</span>
      ) : null}
    </div>
  );
}

export function EmptyState({ icon = '📭', title, children, action }) {
  return (
    <div className="empty-state-box">
      <div className="empty-icon" aria-hidden="true">{icon}</div>
      <h3>{title}</h3>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}

export function StatCard({ label, value, hint, to, tone = 'default' }) {
  const content = (
    <>
      <span className="stat-label">{label}</span>
      <strong className="stat-value">{value}</strong>
      {hint && <span className="stat-hint">{hint}</span>}
    </>
  );
  return to ? (
    <Link to={to} className={`stat-card stat-${tone} stat-link`}>{content}</Link>
  ) : (
    <div className={`stat-card stat-${tone}`}>{content}</div>
  );
}

/**
 * Horizontal bar breakdown. Each row can be a link (navigation to filtered records)
 * or a button (interactive filter).
 * rows: [{ key, label, value, display?, to?, onClick?, active? }]
 */
export function BreakdownBars({ title, rows, emptyText = 'No data yet.' }) {
  const max = Math.max(1, ...rows.map((row) => row.value));
  return (
    <section className="breakdown-card">
      <h3>{title}</h3>
      {rows.every((row) => row.value === 0) ? (
        <p className="muted">{emptyText}</p>
      ) : (
        <ul className="breakdown-list">
          {rows.map((row) => {
            const body = (
              <>
                <span className="breakdown-label">{row.label}</span>
                <span className="breakdown-track" aria-hidden="true">
                  <span className="breakdown-fill" style={{ width: `${(row.value / max) * 100}%` }} />
                </span>
                <span className="breakdown-value">{row.display ?? row.value}</span>
              </>
            );
            return (
              <li key={row.key}>
                {row.to ? (
                  <Link to={row.to} className="breakdown-row is-interactive">{body}</Link>
                ) : row.onClick ? (
                  <button type="button" className={`breakdown-row is-interactive ${row.active ? 'active' : ''}`} onClick={row.onClick} aria-pressed={row.active}>
                    {body}
                  </button>
                ) : (
                  <div className="breakdown-row">{body}</div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export function QuantityStepper({ value, onChange, max = MAX_QTY_PER_LINE, disabled = false, label = 'Quantity' }) {
  return (
    <div className="qty-stepper" role="group" aria-label={label}>
      <button type="button" onClick={() => onChange(value - 1)} disabled={disabled || value <= 1} aria-label="Decrease quantity">−</button>
      <span aria-live="polite">{value}</span>
      <button type="button" onClick={() => onChange(value + 1)} disabled={disabled || value >= max} aria-label="Increase quantity">+</button>
    </div>
  );
}

const STATUS_CLASS = {
  'In Stock': 'status-in-stock',
  'Low Stock': 'status-low-stock',
  'Out of Stock': 'status-out-of-stock',
};

export function StockBadge({ status }) {
  return <span className={`status-badge ${STATUS_CLASS[status] || ''}`}>{status}</span>;
}

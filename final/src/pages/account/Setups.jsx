import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useSetups } from '../../hooks/useSetups.js';
import { useToast } from '../../context/ToastContext.jsx';
import { analyzeSetup, SETUP_PURPOSES } from '../../domain/setupRules.js';
import { formatMoney } from '../../domain/pricing.js';
import { plural } from '../../utils/format.js';
import Loader from '../../components/Loader.jsx';
import ErrorMessage from '../../components/ErrorMessage.jsx';
import SetupFormModal from '../../components/SetupFormModal.jsx';
import { ConfirmDialog } from '../../components/Modal.jsx';
import { EmptyState, PageHeader } from '../../components/ui.jsx';

/** /account/setups — Secondary Entity Management: list, create, edit, delete Setups. */
export default function Setups() {
  const { setups, loading, error, reload, createSetup, updateSetup, deleteSetup, saving } = useSetups();
  const { notify } = useToast();
  const [editing, setEditing] = useState(null); // null | 'new' | setup
  const [deleting, setDeleting] = useState(null);

  const handleDelete = async () => {
    try {
      await deleteSetup(deleting.id);
      notify(`Setup “${deleting.name}” deleted.`, 'info');
    } catch (err) {
      notify(`Could not delete: ${err.message}`, 'error');
    } finally {
      setDeleting(null);
    }
  };

  return (
    <div className="setups-page">
      <PageHeader
        eyebrow="Setup Builder"
        title="My setups"
        subtitle="Plan a full desk for a purpose and budget. The checker warns about missing parts, port problems and stock."
        actions={<button type="button" className="btn btn-primary" onClick={() => setEditing('new')}>+ New setup</button>}
      />

      {loading ? (
        <Loader message="Loading your setups…" />
      ) : error ? (
        <ErrorMessage title="Could not load setups" message={error} onRetry={reload} />
      ) : setups.length === 0 ? (
        <EmptyState
          icon="🧩"
          title="No setups yet"
          action={<button type="button" className="btn btn-primary" onClick={() => setEditing('new')}>Create your first setup</button>}
        >
          A Setup is a shopping plan: e.g. “Home office under $2,500”. Add products from the catalog and buy them all at once.
        </EmptyState>
      ) : (
        <div className="setup-grid">
          {setups.map((setup) => {
            const analysis = analyzeSetup(setup);
            return (
              <article key={setup.id} className="setup-card">
                <div className="setup-card-top">
                  <span className="card-category-pill">{SETUP_PURPOSES[setup.purpose]?.label}</span>
                  <span className={`score-pill score-${analysis.score >= 80 ? 'good' : analysis.score >= 50 ? 'mid' : 'low'}`}>
                    Score {analysis.score}
                  </span>
                </div>
                <h3><Link to={setup.id}>{setup.name}</Link></h3>
                <p className="muted small">{plural(setup.items.length, 'product')} · updated {new Date(setup.updatedAt).toLocaleDateString()}</p>
                <div className="budget-meter" aria-label={`Budget used ${analysis.budgetUsedPercent}%`}>
                  <span className={analysis.total > analysis.budget ? 'over' : ''} style={{ width: `${Math.min(100, analysis.budgetUsedPercent)}%` }} />
                </div>
                <p className="small">{formatMoney(analysis.total)} of {formatMoney(setup.budget)}</p>
                <div className="setup-card-actions">
                  <Link to={setup.id} className="btn btn-primary btn-sm">Open</Link>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => setEditing(setup)}>Edit</button>
                  <button type="button" className="btn btn-ghost btn-sm danger-text" onClick={() => setDeleting(setup)}>Delete</button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {editing && (
        <SetupFormModal
          title={editing === 'new' ? 'New setup' : `Edit “${editing.name}”`}
          submitLabel={editing === 'new' ? 'Create setup' : 'Save changes'}
          initial={editing === 'new' ? undefined : editing}
          onClose={() => setEditing(null)}
          onSubmit={async (values) => {
            if (editing === 'new') {
              const created = await createSetup(values);
              notify(`Setup “${created.name}” created. Add products from the catalog.`);
            } else {
              await updateSetup(editing.id, values);
              notify('Setup saved.');
            }
          }}
        />
      )}

      {deleting && (
        <ConfirmDialog
          title="Delete setup?"
          message={`“${deleting.name}” and its product list will be deleted. Orders you placed from it are kept.`}
          confirmLabel="Delete"
          danger
          busy={saving}
          onCancel={() => setDeleting(null)}
          onConfirm={handleDelete}
        />
      )}
    </div>
  );
}

import { useState } from 'react';
import Modal from './Modal.jsx';
import { FormField } from './ui.jsx';
import { SETUP_PURPOSES, validateSetup } from '../domain/setupRules.js';

const EMPTY = { name: '', purpose: 'office', budget: '1500', notes: '' };

/**
 * Create / edit form of a Setup.
 * Validation runs on submit and then live on every change; server errors are shown on top.
 * `onSubmit(values)` must return a Promise (the hook's create or update call).
 */
export default function SetupFormModal({ initial, title, submitLabel, onSubmit, onClose }) {
  const [values, setValues] = useState(() => ({ ...EMPTY, ...initial, budget: String(initial?.budget ?? EMPTY.budget) }));
  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState(null);

  const change = (field) => (event) => {
    const next = { ...values, [field]: event.target.value };
    setValues(next);
    if (submitted) setErrors(validateSetup(next));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitted(true);
    const found = validateSetup(values);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    setSaving(true);
    setServerError(null);
    try {
      await onSubmit({ ...values, budget: Number(values.budget) });
      onClose();
    } catch (err) {
      setServerError(err.message);
      if (err.fields) setErrors(err.fields);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title={title}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose} disabled={saving}>Cancel</button>
          <button type="submit" form="setup-form" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving…' : submitLabel}
          </button>
        </>
      }
    >
      <form id="setup-form" className="modal-form" onSubmit={handleSubmit} noValidate>
        {serverError && <div className="form-alert error" role="alert">{serverError}</div>}

        <FormField id="setup-name" label="Name" error={errors.name} hint="For example “Home studio 2027”.">
          {(a11y) => <input {...a11y} type="text" value={values.name} onChange={change('name')} maxLength={60} autoFocus />}
        </FormField>

        <FormField id="setup-purpose" label="Purpose" error={errors.purpose} hint="Decides which parts the checker expects.">
          {(a11y) => (
            <select {...a11y} value={values.purpose} onChange={change('purpose')}>
              {Object.entries(SETUP_PURPOSES).map(([value, { label }]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          )}
        </FormField>

        <FormField id="setup-budget" label="Budget (USD)" error={errors.budget}>
          {(a11y) => <input {...a11y} type="number" min="100" step="50" value={values.budget} onChange={change('budget')} />}
        </FormField>

        <FormField id="setup-notes" label="Notes (optional)" error={errors.notes} hint={`${values.notes.length}/300`}>
          {(a11y) => <textarea {...a11y} rows={3} value={values.notes} onChange={change('notes')} maxLength={300} />}
        </FormField>
      </form>
    </Modal>
  );
}

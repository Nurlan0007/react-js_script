import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import {
  checkPassword,
  collectErrors,
  validateEmail,
  validatePassword,
  validatePasswordConfirmation,
} from '../utils/validation.js';
import { FormField } from '../components/ui.jsx';
import { BackendNotice, GoogleButton } from '../components/AuthWidgets.jsx';

/** /signup — email validation, password confirmation, password rules with a live checklist. */
export default function Signup() {
  const { isAuthenticated, signup, loginWithGoogle, supportsGoogleSignIn, actionLoading, authError, clearAuthError } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from ? `${location.state.from.pathname}${location.state.from.search ?? ''}` : '/account';

  const [values, setValues] = useState({ displayName: '', email: '', password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const passwordChecks = useMemo(() => checkPassword(values.password), [values.password]);

  useEffect(() => clearAuthError, [clearAuthError]);

  if (isAuthenticated) return <Navigate to={redirectTo} replace />;

  const change = (field) => (event) => setValues((prev) => ({ ...prev, [field]: event.target.value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    const found = collectErrors({
      displayName: () => (values.displayName.trim().length > 40 ? 'Name must be at most 40 characters.' : null),
      email: () => validateEmail(values.email),
      password: () => validatePassword(values.password),
      confirm: () => validatePasswordConfirmation(values.password, values.confirm),
    });
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    try {
      await signup(values.email, values.password, values.displayName);
      navigate(redirectTo, { replace: true });
    } catch {
      // shown through authError
    }
  };

  const handleGoogle = async () => {
    try {
      await loginWithGoogle();
      navigate(redirectTo, { replace: true });
    } catch {
      // shown through authError
    }
  };

  return (
    <div className="auth-page-container">
      <div className="auth-card">
        <div className="auth-card-header">
          <h1 className="auth-title">Create your account</h1>
          <p className="auth-subtitle">Save setups, track orders and keep your favorites on every device.</p>
        </div>

        <BackendNotice />
        {authError && <div className="form-alert error" role="alert">{authError}</div>}

        <form onSubmit={handleSubmit} className="auth-form" noValidate>
          <FormField id="su-name" label="Name (optional)" error={errors.displayName}>
            {(a11y) => <input {...a11y} value={values.displayName} onChange={change('displayName')} autoComplete="name" disabled={actionLoading} />}
          </FormField>
          <FormField id="su-email" label="Email" error={errors.email}>
            {(a11y) => <input {...a11y} type="email" value={values.email} onChange={change('email')} autoComplete="email" disabled={actionLoading} />}
          </FormField>
          <FormField id="su-password" label="Password" error={errors.password}>
            {(a11y) => <input {...a11y} type="password" value={values.password} onChange={change('password')} autoComplete="new-password" disabled={actionLoading} />}
          </FormField>
          <ul className="validation-checklist" aria-label="Password requirements">
            {passwordChecks.map((rule) => (
              <li key={rule.id} className={`check-item ${rule.passed ? 'valid' : ''}`}>
                <span aria-hidden="true">{rule.passed ? '✓' : '○'}</span> {rule.label}
                <span className="sr-only">{rule.passed ? ' (met)' : ' (not met)'}</span>
              </li>
            ))}
          </ul>
          <FormField id="su-confirm" label="Confirm password" error={errors.confirm}>
            {(a11y) => <input {...a11y} type="password" value={values.confirm} onChange={change('confirm')} autoComplete="new-password" disabled={actionLoading} />}
          </FormField>
          <button type="submit" className="btn btn-primary btn-block" disabled={actionLoading}>
            {actionLoading ? 'Creating account…' : 'Create account'}
          </button>
        </form>

        {supportsGoogleSignIn && (
          <>
            <div className="auth-divider"><span>or</span></div>
            <GoogleButton label="Sign up with Google" onClick={handleGoogle} disabled={actionLoading} />
          </>
        )}

        <p className="auth-footer-links">
          Already have an account? <Link to="/login" state={location.state}>Log in</Link>
        </p>
      </div>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { collectErrors, validateEmail } from '../utils/validation.js';
import { FormField } from '../components/ui.jsx';
import { BackendNotice, GoogleButton } from '../components/AuthWidgets.jsx';

/** /login — email + password or Google. Returns the user to the page they came from. */
export default function Login() {
  const { isAuthenticated, login, loginWithGoogle, supportsGoogleSignIn, actionLoading, authError, clearAuthError } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from ? `${location.state.from.pathname}${location.state.from.search ?? ''}` : '/account';

  const [values, setValues] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});

  useEffect(() => clearAuthError, [clearAuthError]);

  if (isAuthenticated) return <Navigate to={redirectTo} replace />;

  const change = (field) => (event) => setValues((prev) => ({ ...prev, [field]: event.target.value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    const found = collectErrors({
      email: () => validateEmail(values.email),
      password: () => (values.password ? null : 'Password is required.'),
    });
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    try {
      await login(values.email, values.password);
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
          <h1 className="auth-title">Welcome back</h1>
          <p className="auth-subtitle">Log in to see your setups, orders and favorites.</p>
        </div>

        <BackendNotice />
        {location.state?.from && <div className="form-alert info">Please log in to continue.</div>}
        {authError && <div className="form-alert error" role="alert">{authError}</div>}

        <form onSubmit={handleSubmit} className="auth-form" noValidate>
          <FormField id="login-email" label="Email" error={errors.email}>
            {(a11y) => <input {...a11y} type="email" value={values.email} onChange={change('email')} autoComplete="email" disabled={actionLoading} />}
          </FormField>
          <FormField id="login-password" label="Password" error={errors.password}>
            {(a11y) => <input {...a11y} type="password" value={values.password} onChange={change('password')} autoComplete="current-password" disabled={actionLoading} />}
          </FormField>
          <button type="submit" className="btn btn-primary btn-block" disabled={actionLoading}>
            {actionLoading ? 'Logging in…' : 'Log in'}
          </button>
        </form>

        {supportsGoogleSignIn && (
          <>
            <div className="auth-divider"><span>or</span></div>
            <GoogleButton label="Continue with Google" onClick={handleGoogle} disabled={actionLoading} />
          </>
        )}

        <p className="auth-footer-links">
          New to TechVault? <Link to="/signup" state={location.state}>Create an account</Link>
        </p>
      </div>
    </div>
  );
}

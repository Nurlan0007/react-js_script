import { useAuth } from '../context/AuthContext.jsx';

export function GoogleButton({ label, onClick, disabled }) {
  return (
    <button type="button" className="btn btn-google btn-block" onClick={onClick} disabled={disabled}>
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
        <path fill="#EA4335" d="M12 5c1.6 0 3 .6 4.1 1.7l3.1-3.1C17.3 1.8 14.8 1 12 1 7.4 1 3.5 3.6 1.6 7.4l3.7 2.8C6.2 7.2 8.9 5 12 5z" />
        <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.6l3.7 2.9c2.2-2 3.7-5 3.7-8.7z" />
        <path fill="#FBBC05" d="M5.3 14.8c-.2-.8-.4-1.6-.4-2.5s.2-1.7.4-2.5L1.6 7C.6 9 0 11.2 0 13.5s.6 4.5 1.6 6.5l3.7-2.9z" />
        <path fill="#34A853" d="M12 23c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3.1 0-5.8-2.1-6.7-5l-3.7 2.8C3.5 20.4 7.4 23 12 23z" />
      </svg>
      {label}
    </button>
  );
}

/** Explains which backend is active when it is not real Firebase. */
export function BackendNotice() {
  const { backend } = useAuth();
  if (backend.mode === 'firebase') return null;
  return (
    <div className={`form-alert ${backend.mode === 'local' ? 'info' : 'error'}`} role="status">
      {backend.mode === 'local'
        ? 'Development mode: accounts and data are stored only in this browser (no Firebase keys configured).'
        : 'Sign-in is unavailable: Firebase is not configured for this build.'}
    </div>
  );
}

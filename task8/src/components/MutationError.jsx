import React from 'react';

/** Error of a failed create / update / delete / reset operation. */
export default function MutationError({ message, onDismiss }) {
  if (!message) return null;

  return (
    <div className="mutation-toast mutation-toast-error" role="alert">
      <span>⚠️ {message}</span>
      <button type="button" className="toast-dismiss" onClick={onDismiss} aria-label="Dismiss">
        ✕
      </button>
    </div>
  );
}

import { useCallback, useState } from 'react';

let nextId = 0;

export function useToasts(duration = 3000) {
  const [toasts, setToasts] = useState([]);
  const toast = useCallback(
    (msg) => {
      const id = ++nextId;
      setToasts((t) => [...t.slice(-2), { id, msg }]);
      setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), duration);
    },
    [duration],
  );
  return { toasts, toast };
}

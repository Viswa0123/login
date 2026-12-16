import { useCallback, useMemo, useRef, useState } from 'react';
import { ToastContext } from './contexts';

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timersRef = useRef(new Map());

  const removeToast = useCallback((id) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const addToast = useCallback(
    (message, type = 'info', duration = 4000) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, message, type }]);

      if (duration > 0) {
        const timer = setTimeout(() => removeToast(id), duration);
        timersRef.current.set(id, timer);
      }
      return id;
    },
    [removeToast]
  );

  const value = useMemo(
    () => ({
      toasts,
      removeToast,
      showSuccess: (msg, duration) => addToast(msg, 'success', duration),
      showError: (msg, duration) => addToast(msg, 'error', duration),
      showInfo: (msg, duration) => addToast(msg, 'info', duration),
    }),
    [toasts, removeToast, addToast]
  );

  return <ToastContext.Provider value={value}>{children}</ToastContext.Provider>;
}

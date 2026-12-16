import { createContext, useCallback, useContext, useState } from 'react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const showToast = useCallback((message, type = 'info') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="bn-toast-container" aria-live="polite">
        {toasts.map((toast) => (
          <div key={toast.id} className={`bn-toast ${toast.type}`}>
            <i
              className={`fas ${
                toast.type === 'success'
                  ? 'fa-check-circle text-success'
                  : toast.type === 'error'
                  ? 'fa-exclamation-circle text-danger'
                  : 'fa-info-circle text-warning'
              }`}
            />
            <span>{toast.message}</span>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return ctx;
}

'use client';

import { createContext, useContext, useState, useCallback, useRef, type ReactNode } from 'react';

interface Toast {
  id: number;
  message: string;
  variant: 'success' | 'error' | 'info';
  exiting: boolean;
}

interface ToastContextType {
  toast: (message: string, variant?: 'success' | 'error' | 'info') => void;
}

const ToastContext = createContext<ToastContextType>({ toast: () => {} });

export function useToast() {
  return useContext(ToastContext);
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextIdRef = useRef(0);

  const addToast = useCallback((message: string, variant: 'success' | 'error' | 'info' = 'info') => {
    const id = ++nextIdRef.current;
    setToasts((prev) => [...prev, { id, message, variant, exiting: false }]);
    setTimeout(() => {
      setToasts((prev) => prev.map((t) => (t.id === id ? { ...t, exiting: true } : t)));
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 200);
    }, 4000);
  }, []);

  return (
    <ToastContext.Provider value={{ toast: addToast }}>
      {children}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2" role="status" aria-live="polite">
        {toasts.map((t) => {
          const colors = {
            success: 'border-kt-success bg-kt-success/10 text-kt-success',
            error: 'border-kt-error bg-kt-error/10 text-kt-error',
            info: 'border-kt-primary bg-kt-primary/10 text-kt-primary',
          };
          return (
            <div
              key={t.id}
              className={`rounded-xl border px-5 py-3 font-kt-mono text-xs font-semibold backdrop-blur shadow-lg ${colors[t.variant]} ${t.exiting ? 'animate-toast-out' : 'animate-toast-in'}`}
            >
              {t.message}
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

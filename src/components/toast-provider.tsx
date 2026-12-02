"use client";

import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";
import { CheckCircle2, XCircle } from "lucide-react";

type ToastType = "success" | "error";
type ToastItem = { id: number; type: ToastType; message: string; leaving: boolean };

const ToastContext = createContext<{ showToast: (type: ToastType, message: string) => void } | null>(null);

// Call this from any client component after an action finishes, e.g.
// showToast("success", "Pass created"). For server actions that redirect
// on success, use withToast() from lib/toast-redirect.ts instead, and
// <ToastFromQuery /> (mounted once, in the root layout) will surface it
// on the page the redirect lands on.
export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used within ToastProvider");
  }
  return ctx;
}

const VISIBLE_MS = 3200;
const EXIT_MS = 280;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const idRef = useRef(0);

  const showToast = useCallback((type: ToastType, message: string) => {
    const id = ++idRef.current;
    setToasts((prev) => [...prev, { id, type, message, leaving: false }]);

    setTimeout(() => {
      setToasts((prev) => prev.map((t) => (t.id === id ? { ...t, leaving: true } : t)));
    }, VISIBLE_MS);

    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, VISIBLE_MS + EXIT_MS);
  }, []);

  function dismiss(id: number) {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 top-4 z-[100] flex flex-col items-center gap-2 px-4"
      >
        {toasts.map((toast) => {
          const Icon = toast.type === "success" ? CheckCircle2 : XCircle;
          return (
            <button
              key={toast.id}
              type="button"
              onClick={() => dismiss(toast.id)}
              style={{ animationDuration: toast.leaving ? `${EXIT_MS}ms` : "250ms" }}
              className={`pointer-events-auto flex w-full max-w-sm items-center gap-2 rounded-[20px] px-4 py-3 text-left text-sm font-semibold text-white shadow-xl ${
                toast.type === "success" ? "bg-success" : "bg-danger"
              } ${toast.leaving ? "animate-[toast-out_ease-in_forwards]" : "animate-[toast-in_ease-out]"}`}
            >
              <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
              {toast.message}
            </button>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

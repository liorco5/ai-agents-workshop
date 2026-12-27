import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { ToastContext, type ToastMessage, type ToastTone } from './toastStore';

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const notify = useCallback(
    (message: string, tone: ToastTone = 'info') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, tone, message }]);
      window.setTimeout(() => {
        dismiss(id);
      }, 4500);
    },
    [dismiss],
  );

  const success = useCallback(
    (msg: string) => notify(msg, 'success'),
    [notify],
  );
  const error = useCallback((msg: string) => notify(msg, 'error'), [notify]);
  const info = useCallback((msg: string) => notify(msg, 'info'), [notify]);

  const value = useMemo(
    () => ({ notify, success, error, info }),
    [notify, success, error, info],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}

      {/* Global Fixed Hebrew RTL Toast Stack (bottom-positioned so top header CTAs are never occluded) */}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-3 bottom-4 z-[100] flex max-w-sm flex-col gap-2.5 sm:inset-x-auto sm:bottom-5 sm:left-5 sm:w-full"
      >
        {toasts.map((item) => {
          const styleMap: Record<ToastTone, string> = {
            success: 'border-emerald-200 bg-white text-[#0F0F17]',
            error: 'border-red-200 bg-white text-[#0F0F17]',
            warning: 'border-amber-200 bg-white text-[#0F0F17]',
            info: 'border-[#DDD6FE] bg-white text-[#0F0F17]',
          };
          const iconMap: Record<ToastTone, ReactNode> = {
            success: <CheckCircle2 className="h-5 w-5 shrink-0 text-[#059669]" />,
            error: <AlertCircle className="h-5 w-5 shrink-0 text-[#DC2626]" />,
            warning: <AlertCircle className="h-5 w-5 shrink-0 text-[#D97706]" />,
            info: <Info className="h-5 w-5 shrink-0 text-[#6C3DFF]" />,
          };

          return (
            <div
              key={item.id}
              role="status"
              className={`pointer-events-auto flex items-center gap-3 rounded-2xl border px-4 py-3 shadow-xl ${styleMap[item.tone]}`}
            >
              {iconMap[item.tone]}
              <p className="flex-1 text-sm font-bold leading-snug">
                {item.message}
              </p>
              <button
                type="button"
                onClick={() => dismiss(item.id)}
                aria-label="סגור התראה"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#525266] hover:bg-[#F8F6F3] hover:text-[#0F0F17] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

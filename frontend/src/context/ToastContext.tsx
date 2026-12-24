import { useCallback, useState, type ReactNode } from 'react';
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

  return (
    <ToastContext.Provider value={{ notify, success, error, info }}>
      {children}

      {/* Global Fixed Hebrew RTL Toast Stack */}
      <div
        aria-live="polite"
        className="pointer-events-none fixed bottom-5 left-5 z-[100] flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0"
      >
        {toasts.map((item) => {
          const styleMap: Record<ToastTone, string> = {
            success: 'border-emerald-200 bg-white text-[#0F0F17]',
            error: 'border-red-200 bg-white text-[#0F0F17]',
            warning: 'border-amber-200 bg-white text-[#0F0F17]',
            info: 'border-[#DDD6FE] bg-white text-[#0F0F17]',
          };
          const iconMap: Record<ToastTone, ReactNode> = {
            success: <CheckCircle2 className="h-5 w-5 shrink-0 text-[#10B981]" />,
            error: <AlertCircle className="h-5 w-5 shrink-0 text-[#EF4444]" />,
            warning: <AlertCircle className="h-5 w-5 shrink-0 text-[#F59E0B]" />,
            info: <Info className="h-5 w-5 shrink-0 text-[#6C3DFF]" />,
          };

          return (
            <div
              key={item.id}
              role="status"
              className={`pointer-events-auto flex items-start gap-3 rounded-2xl border px-4 py-3.5 shadow-xl ${styleMap[item.tone]}`}
            >
              {iconMap[item.tone]}
              <p className="flex-1 text-sm font-bold leading-snug">
                {item.message}
              </p>
              <button
                type="button"
                onClick={() => dismiss(item.id)}
                aria-label="סגור התראה"
                className="rounded-lg p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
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

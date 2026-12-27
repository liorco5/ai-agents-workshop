import { useState, type FormEvent } from 'react';
import { AlertTriangle, Loader2, X } from 'lucide-react';
import { useFocusTrap } from '../../hooks/useFocusTrap';

interface ConfirmModalProps {
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'warning';
  confirmTextToMatch?: string;
  confirmInputLabel?: string;
  reasonPromptLabel?: string;
  isBusy?: boolean;
  onConfirm: (reason?: string) => Promise<void> | void;
  onCancel: () => void;
}

export function ConfirmModal({
  title,
  description,
  confirmLabel = 'אישור ביצוע',
  cancelLabel = 'ביטול',
  tone = 'danger',
  confirmTextToMatch,
  confirmInputLabel,
  reasonPromptLabel,
  isBusy = false,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  const [typedText, setTypedText] = useState('');
  const [reason, setReason] = useState('');
  const dialogRef = useFocusTrap<HTMLDivElement>(true, onCancel);

  const requiresMatch = Boolean(confirmTextToMatch);
  const matches = !requiresMatch || typedText.trim() === confirmTextToMatch;
  const requiresReason = Boolean(reasonPromptLabel);
  const hasReason = !requiresReason || reason.trim().length >= 2;

  const canSubmit = matches && hasReason && !isBusy;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    await onConfirm(requiresReason ? reason.trim() : undefined);
  };

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-[#0F0F17]/60 p-4 backdrop-blur-xs"
      onClick={onCancel}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-modal-title"
        tabIndex={-1}
        className="w-full max-w-md rounded-3xl border border-[#EAE6DF] bg-white p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
                tone === 'danger'
                  ? 'bg-red-50 text-[#EF4444]'
                  : 'bg-amber-50 text-[#F59E0B]'
              }`}
            >
              <AlertTriangle className="h-5 w-5" />
            </span>
            <h2
              id="confirm-modal-title"
              className="text-lg font-black text-[#0F0F17]"
            >
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="סגור חלון"
            className="rounded-xl p-1.5 text-slate-400 hover:bg-[#F8F6F3] hover:text-[#0F0F17] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-slate-600">
          {description}
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {requiresMatch && confirmTextToMatch && (
            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#0F0F17]">
                {confirmInputLabel || 'לאישור סופי יש להקליד במדויק:'}{' '}
                <span className="rounded bg-red-50 px-1.5 py-0.5 font-extrabold text-[#EF4444]">
                  {confirmTextToMatch}
                </span>
              </label>
              <input
                id="confirm-match-input"
                type="text"
                autoFocus
                value={typedText}
                onChange={(e) => setTypedText(e.target.value)}
                placeholder={confirmTextToMatch}
                className="sp-input"
              />
            </div>
          )}

          {requiresReason && (
            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#0F0F17]">
                {reasonPromptLabel}
              </label>
              <textarea
                id="confirm-reason-input"
                rows={3}
                required
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="ציינו סיבה קצרה שתישמר ביומן הפעילות..."
                className="sp-input resize-none"
              />
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onCancel}
              className="sp-btn-secondary px-4 py-2.5 text-xs cursor-pointer"
            >
              {cancelLabel}
            </button>
            <button
              id="confirm-modal-submit"
              type="submit"
              disabled={!canSubmit}
              className={`inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-xs font-extrabold text-white transition-all disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer ${
                tone === 'danger'
                  ? 'bg-[#EF4444] hover:bg-red-600'
                  : 'bg-[#F59E0B] hover:bg-amber-600'
              }`}
            >
              {isBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>{confirmLabel}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

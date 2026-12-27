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
      className="fixed inset-0 z-[90] flex items-center justify-center bg-[#0F0F17]/60 p-3 backdrop-blur-xs sm:p-4"
      onClick={onCancel}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-modal-title"
        tabIndex={-1}
        className="flex max-h-[90dvh] w-[calc(100%-1.5rem)] max-w-md flex-col overflow-hidden rounded-3xl border border-[#EAE6DF] bg-white shadow-2xl focus:outline-none sm:w-full"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#EAE6DF] px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <span
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
                tone === 'danger'
                  ? 'bg-red-50 text-[#DC2626]'
                  : 'bg-amber-50 text-[#B45309]'
              }`}
            >
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2
              id="confirm-modal-title"
              className="text-base font-black text-[#0F0F17] sm:text-lg"
            >
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="סגור חלון"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[#525266] hover:bg-[#F8F6F3] hover:text-[#0F0F17] cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4 sm:px-6">
            <p className="whitespace-pre-line text-sm leading-relaxed text-[#525266]">
              {description}
            </p>

            {requiresMatch && confirmTextToMatch && (
              <div>
                <label
                  htmlFor="confirm-match-input"
                  className="mb-1.5 block text-xs font-bold text-[#0F0F17]"
                >
                  {confirmInputLabel || 'לאישור סופי יש להקליד במדויק:'}{' '}
                  <span className="rounded bg-red-50 px-1.5 py-0.5 font-extrabold text-[#B91C1C]">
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
                <label
                  htmlFor="confirm-reason-input"
                  className="mb-1.5 block text-xs font-bold text-[#0F0F17]"
                >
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
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-[#EAE6DF] bg-[#F8F6F3]/60 px-5 py-3.5 sp-safe-bottom sm:px-6">
            <button
              type="button"
              onClick={onCancel}
              className="sp-btn-secondary min-h-[44px] px-4 py-2.5 text-xs cursor-pointer"
            >
              {cancelLabel}
            </button>
            <button
              id="confirm-modal-submit"
              type="submit"
              disabled={!canSubmit}
              className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-extrabold text-white transition-all disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer ${
                tone === 'danger'
                  ? 'bg-[#DC2626] hover:bg-[#B91C1C]'
                  : 'bg-[#D97706] hover:bg-[#B45309]'
              }`}
            >
              {isBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
              <span>{confirmLabel}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

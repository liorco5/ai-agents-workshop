import { useState, type FormEvent } from 'react';
import { Loader2, X } from 'lucide-react';
import type { Campaign, JoinCampaignPayload } from '../../types';
import { NonBindingNotice } from '../common/NonBindingNotice';

interface JoinCampaignModalProps {
  campaign: Campaign;
  isSubmitting: boolean;
  onClose: () => void;
  onConfirm: (payload: JoinCampaignPayload) => Promise<void>;
}

export function JoinCampaignModal({
  campaign,
  isSubmitting,
  onClose,
  onConfirm,
}: JoinCampaignModalProps) {
  const [maxBudget, setMaxBudget] = useState<string>(String(campaign.target_budget));
  const [notes, setNotes] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const parsedBudget = Number(maxBudget);
    if (!Number.isFinite(parsedBudget) || parsedBudget <= 0) {
      setError('יש להזין תקציב מקסימלי חיובי בש״ח');
      return;
    }

    try {
      await onConfirm({
        max_budget: Math.round(parsedBudget),
        notes: notes.trim() || undefined,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'אירעה שגיאה בהצטרפות לקמפיין');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="join-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="join-modal-title" className="text-lg font-bold text-[#0F213D]">
              הבעת עניין בקמפיין
            </h2>
            <p className="mt-1 text-sm text-slate-600">{campaign.title}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="סגור חלון"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <NonBindingNotice compact className="mt-4" />

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="join-max-budget"
              className="mb-1.5 block text-sm font-semibold text-slate-800"
            >
              התקציב המקסימלי שלך (₪)
            </label>
            <input
              id="join-max-budget"
              type="number"
              min={1}
              max={100000}
              required
              value={maxBudget}
              onChange={(e) => setMaxBudget(e.target.value)}
              className="sp-input"
            />
          </div>

          <div>
            <label
              htmlFor="join-notes"
              className="mb-1.5 block text-sm font-semibold text-slate-800"
            >
              העדפות או הערות (אופציונלי)
            </label>
            <textarea
              id="join-notes"
              rows={3}
              maxLength={1000}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="לדוגמה: מעדיף/ה שעות בוקר, קרבה לקמפוס, ללא התחייבות שנתית..."
              className="sp-input resize-none"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              ביטול
            </button>
            <button
              id="confirm-custom-join-btn"
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 rounded-xl bg-[#1D4ED8] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-60 cursor-pointer"
            >
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>אישור הבעת עניין</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

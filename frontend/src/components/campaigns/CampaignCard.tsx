import {
  Check,
  Loader2,
  MapPin,
  SlidersHorizontal,
  Tag,
  Wallet,
  X,
} from 'lucide-react';
import type { Campaign } from '../../types';
import { ProgressBar } from '../common/ProgressBar';
import { StatusBadge } from '../common/StatusBadge';

interface CampaignCardProps {
  campaign: Campaign;
  isBusy?: boolean;
  onQuickJoin: (campaign: Campaign) => void;
  onCustomJoin: (campaign: Campaign) => void;
  onLeave: (campaign: Campaign) => void;
}

export function CampaignCard({
  campaign,
  isBusy = false,
  onQuickJoin,
  onCustomJoin,
  onLeave,
}: CampaignCardProps) {
  return (
    <article
      id={`campaign-card-${campaign.id}`}
      className="sp-card flex flex-col justify-between p-5 sm:p-6"
    >
      <div>
        {/* Top meta row */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
            <Tag className="h-3.5 w-3.5 text-slate-500" />
            {campaign.category}
          </span>
          <StatusBadge status={campaign.status} />
        </div>

        {/* Title */}
        <h3 className="mt-3.5 text-lg font-bold leading-snug text-[#0F213D]">
          {campaign.title}
        </h3>

        {/* Description */}
        {campaign.description && (
          <p className="mt-2 text-sm leading-relaxed text-slate-600 line-clamp-2">
            {campaign.description}
          </p>
        )}

        {/* Location & Budget pills */}
        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-600">
          <div className="inline-flex items-center gap-1.5">
            <MapPin className="h-4 w-4 shrink-0 text-slate-400" />
            <span>{campaign.location}</span>
          </div>
          <div className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
            <Wallet className="h-4 w-4 shrink-0 text-blue-600" />
            <span>יעד עד {campaign.target_budget.toLocaleString('he-IL')} ₪</span>
          </div>
        </div>

        {/* Progress */}
        <div className="mt-5 border-t border-slate-100 pt-4">
          <ProgressBar
            current={campaign.interested_count}
            target={campaign.target_threshold}
            percentage={campaign.progress_percentage}
            status={campaign.status}
          />
        </div>
      </div>

      {/* Actions */}
      <div className="mt-5 pt-2">
        {campaign.is_joined ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5">
            <div className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-800">
              <Check className="h-4 w-4" />
              <span>הבעת עניין נרשמה – הצטרפת לקמפיין</span>
            </div>
            <button
              id={`leave-campaign-btn-${campaign.id}`}
              type="button"
              disabled={isBusy}
              onClick={() => onLeave(campaign)}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-slate-600 transition-colors hover:bg-white hover:text-red-700 disabled:opacity-50 cursor-pointer"
            >
              {isBusy ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <X className="h-3.5 w-3.5" />
              )}
              <span>ביטול עניין</span>
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="flex items-stretch gap-2">
              <button
                id={`join-campaign-btn-${campaign.id}`}
                type="button"
                disabled={isBusy}
                onClick={() => onQuickJoin(campaign)}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#1E40AF] disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
              >
                {isBusy ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>מצטרף...</span>
                  </>
                ) : (
                  <span>הבע עניין / הצטרף לקמפיין</span>
                )}
              </button>
              <button
                id={`custom-join-btn-${campaign.id}`}
                type="button"
                disabled={isBusy}
                title="הצטרפות עם התאמת תקציב והערות"
                onClick={() => onCustomJoin(campaign)}
                className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-3 text-slate-600 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 disabled:opacity-50 cursor-pointer"
              >
                <SlidersHorizontal className="h-4 w-4" />
              </button>
            </div>
            <p className="text-center text-[11px] text-slate-400">
              לחיצה אחת • הבעת עניין בלבד, ללא התחייבות לרכישה
            </p>
          </div>
        )}
      </div>
    </article>
  );
}

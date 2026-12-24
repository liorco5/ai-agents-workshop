import { CAMPAIGN_STATUS_META } from '../../constants/categories';
import type { CampaignStatus } from '../../types';

interface ProgressBarProps {
  current: number;
  target: number;
  percentage: number;
  status: CampaignStatus;
}

export function ProgressBar({
  current,
  target,
  percentage,
  status,
}: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, percentage));
  const barClass = CAMPAIGN_STATUS_META[status].barClass;
  const remaining = Math.max(0, target - current);

  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-2 text-sm">
        <div className="font-semibold text-slate-900">
          <span className="text-base font-bold">{current.toLocaleString('he-IL')}</span>{' '}
          <span className="font-normal text-slate-500">
            מתוך {target.toLocaleString('he-IL')} סטודנטים
          </span>
        </div>
        <span className="text-xs font-semibold text-slate-600">
          {Math.round(clamped)}% מהיעד
        </span>
      </div>

      <div
        className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100"
        role="progressbar"
        aria-valuenow={Math.round(clamped)}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className={`h-full rounded-full transition-all duration-500 ease-out ${barClass}`}
          style={{ width: `${clamped}%` }}
        />
      </div>

      <p className="text-xs text-slate-500">
        {remaining > 0
          ? `נדרשים עוד ${remaining.toLocaleString('he-IL')} מתעניינים להשלמת יעד הקבוצה`
          : 'הקמפיין עבר את יעד המתעניינים הראשוני!'}
      </p>
    </div>
  );
}

import { motion } from 'framer-motion';
import { CAMPAIGN_STATUS_META } from '../../constants/categories';
import type { CampaignStatus } from '../../types';

interface ProgressBarProps {
  current: number;
  target: number;
  percentage: number;
  status: CampaignStatus;
  tone?: 'light' | 'dark';
}

export function ProgressBar({
  current,
  target,
  percentage,
  status,
  tone = 'light',
}: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, percentage));
  const isDark = tone === 'dark';
  const barClass = isDark
    ? 'bg-[#C8FF00]'
    : CAMPAIGN_STATUS_META[status].barClass;
  const remaining = Math.max(0, target - current);

  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-2 text-sm tabular-nums">
        <div className={isDark ? 'font-semibold text-white' : 'font-semibold text-[#0F0F17]'}>
          <span className="text-base font-extrabold">
            {current.toLocaleString('he-IL')}
          </span>{' '}
          <span className={isDark ? 'font-normal text-white/70' : 'font-normal text-[#525266]'}>
            מתוך {target.toLocaleString('he-IL')} סטודנטים
          </span>
        </div>
        <span
          className={`text-xs font-extrabold ${
            isDark ? 'text-[#C8FF00]' : 'text-[#525266]'
          }`}
        >
          {Math.round(clamped)}% מהיעד
        </span>
      </div>

      <div
        className={`h-2 w-full overflow-hidden rounded-full ${
          isDark ? 'bg-white/15' : 'bg-[#EDE7FF]'
        }`}
        role="progressbar"
        aria-label="התקדמות קמפיין"
        aria-valuenow={Math.round(clamped)}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <motion.div
          initial={{ width: 0 }}
          whileInView={{ width: `${clamped}%` }}
          viewport={{ once: true, amount: 0.4 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className={`h-full rounded-full ${barClass}`}
        />
      </div>

      <p
        className={`text-xs tabular-nums ${
          isDark ? 'text-white/70' : 'text-[#525266]'
        }`}
      >
        {remaining > 0
          ? `נדרשים עוד ${remaining.toLocaleString('he-IL')} מתעניינים להשלמת יעד הקבוצה`
          : 'הקמפיין עבר את יעד המתעניינים הראשוני!'}
      </p>
    </div>
  );
}

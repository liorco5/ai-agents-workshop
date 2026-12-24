import { CheckCircle2, Search, Users } from 'lucide-react';
import { CAMPAIGN_STATUS_META } from '../../constants/categories';
import type { CampaignStatus } from '../../types';

interface StatusBadgeProps {
  status: CampaignStatus;
  showEnglish?: boolean;
}

export function StatusBadge({ status, showEnglish = false }: StatusBadgeProps) {
  const meta = CAMPAIGN_STATUS_META[status];

  const Icon =
    status === 'Qualified'
      ? CheckCircle2
      : status === 'Researching'
        ? Search
        : Users;

  return (
    <span
      title={`${meta.labelEn} — ${meta.descriptionHe}`}
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${meta.badgeClass}`}
    >
      <Icon className="h-3.5 w-3.5" />
      <span>{meta.labelHe}</span>
      {showEnglish && (
        <span className="opacity-70 font-medium">({meta.labelEn})</span>
      )}
    </span>
  );
}

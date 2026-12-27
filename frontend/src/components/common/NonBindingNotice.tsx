import { ShieldCheck } from 'lucide-react';
import { useSiteConfig } from '../../context/siteConfigStore';

interface NonBindingNoticeProps {
  compact?: boolean;
  className?: string;
}

export function NonBindingNotice({
  compact = false,
  className = '',
}: NonBindingNoticeProps) {
  const { config } = useSiteConfig();
  const portalCopy = config.pages.portal;

  if (compact) {
    return (
      <div
        role="note"
        className={`flex items-start gap-3 rounded-l-2xl border-r-[3px] border-[var(--sp-primary)] bg-[#EDE7FF]/55 px-4 py-3 text-sm text-[#0F0F17] ${className}`}
      >
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--sp-primary)]" />
        <p className="leading-relaxed text-[#525266]">
          <strong className="font-extrabold text-[#0F0F17]">
            {portalCopy.non_binding_title}:
          </strong>{' '}
          {portalCopy.non_binding_text}
        </p>
      </div>
    );
  }

  return (
    <div
      role="note"
      className={`flex items-start gap-3.5 rounded-l-2xl border-r-4 border-[var(--sp-primary)] bg-[#EDE7FF]/60 p-4 sm:px-5 ${className}`}
    >
      <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--sp-dark)] text-[var(--sp-accent)]">
        <ShieldCheck className="h-4 w-4" />
      </div>
      <div>
        <p className="text-sm font-extrabold text-[#0F0F17] sm:text-base">
          {portalCopy.non_binding_title}
        </p>
        <p className="mt-0.5 text-sm leading-relaxed text-[#525266]">
          {portalCopy.non_binding_text}
        </p>
      </div>
    </div>
  );
}

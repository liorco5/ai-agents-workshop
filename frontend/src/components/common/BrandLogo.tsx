import { useId } from 'react';

interface BrandLogoProps {
  subtitle?: string;
  inverted?: boolean;
  size?: 'sm' | 'md' | 'lg';
  hideSubtitleOnMobile?: boolean;
}

export function BrandLogo({
  subtitle,
  inverted = false,
  size = 'md',
  hideSubtitleOnMobile = false,
}: BrandLogoProps) {
  const gradId = useId();

  const iconBox =
    size === 'lg'
      ? 'h-12 w-12 rounded-2xl'
      : size === 'sm'
        ? 'h-9 w-9 rounded-xl'
        : 'h-10 w-10 rounded-xl';

  const svgSize =
    size === 'lg' ? 'h-8 w-8' : size === 'sm' ? 'h-6 w-6' : 'h-7 w-7';

  const titleSize =
    size === 'lg'
      ? 'text-xl'
      : size === 'sm'
        ? 'text-[15px]'
        : 'text-[16px] sm:text-[17px]';

  return (
    <span className="inline-flex items-center gap-2 sm:gap-2.5 select-none">
      <span
        className={`flex shrink-0 items-center justify-center shadow-sm ${iconBox}`}
        style={{
          background: inverted
            ? 'rgba(255,255,255,0.16)'
            : 'linear-gradient(135deg, #6C3DFF 0%, #A855F7 100%)',
          border: inverted ? '1px solid rgba(255,255,255,0.28)' : 'none',
        }}
      >
        {/* Original Student Power Geometric S / Lightning-Ribbon Emblem */}
        <svg
          viewBox="0 0 64 64"
          className={svgSize}
          fill="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient
              id={gradId}
              x1="18"
              y1="14"
              x2="46"
              y2="50"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="100%" stopColor="#EDE7FF" />
            </linearGradient>
          </defs>
          <path
            d="M44.5 13H27.8C22.4 13 18 17 18 22.2C18 27.2 21.8 30.3 27.6 31.6L36.2 33.6C38.2 34.1 39.3 35.3 39.3 37C39.3 39 37.5 40.4 34.9 40.4H20.4L16.5 49.5H36C42.9 49.5 48 45.1 48 38.8C48 33.4 44.2 30 37.8 28.5L29.4 26.5C27.5 26 26.5 24.9 26.5 23.4C26.5 21.6 28.1 20.5 30.5 20.5H41L44.5 13Z"
            fill={`url(#${gradId})`}
          />
        </svg>
      </span>
      <span className="flex flex-col leading-tight">
        <span
          className={`whitespace-nowrap font-black tracking-tight ${titleSize} ${
            inverted ? 'text-white' : 'text-[#0F0F17]'
          }`}
        >
          Student Power
        </span>
        {subtitle && (
          <span
            className={`${hideSubtitleOnMobile ? 'hidden sm:block ' : ''}text-[11px] font-semibold ${
              inverted ? 'text-white/80' : 'text-[#525266]'
            }`}
          >
            {subtitle}
          </span>
        )}
      </span>
    </span>
  );
}

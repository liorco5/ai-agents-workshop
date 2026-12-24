interface BrandLogoProps {
  subtitle?: string;
  inverted?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export function BrandLogo({
  subtitle,
  inverted = false,
  size = 'md',
}: BrandLogoProps) {
  const iconBox =
    size === 'lg'
      ? 'h-11 w-11 rounded-2xl'
      : size === 'sm'
        ? 'h-8 w-8 rounded-xl'
        : 'h-10 w-10 rounded-xl';

  const titleSize =
    size === 'lg'
      ? 'text-xl'
      : size === 'sm'
        ? 'text-sm'
        : 'text-[17px]';

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span
        className={`flex shrink-0 items-center justify-center shadow-sm ${iconBox}`}
        style={{
          background: inverted
            ? 'rgba(255,255,255,0.18)'
            : 'linear-gradient(135deg, #6C3DFF 0%, #A855F7 100%)',
          border: inverted ? '1px solid rgba(255,255,255,0.32)' : 'none',
        }}
      >
        {/* Stylized Purple/White S Ribbon SVG */}
        <svg
          viewBox="0 0 36 36"
          className={size === 'sm' ? 'h-5 w-5' : 'h-6 w-6'}
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M24.2 11.4C24.2 8.7 21.6 7 18.1 7C14.6 7 12 8.8 12 11.4C12 14.2 14.5 15.2 18.2 16.1C22 17 24.6 18.3 24.6 21.6C24.6 24.8 21.9 27 18 27C14.3 27 11.7 25.1 11.4 22.4"
            stroke="#FFFFFF"
            strokeWidth="3.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M12.2 11.6C13.8 14.1 16.3 15.1 19.2 15.8C22 16.5 23.9 17.7 24.4 20.1"
            stroke="#EDE7FF"
            strokeOpacity="0.7"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      </span>
      <span className="flex flex-col leading-tight">
        <span
          className={`font-extrabold tracking-tight ${titleSize} ${
            inverted ? 'text-white' : 'text-[#0F0F17]'
          }`}
        >
          Student Power
        </span>
        {subtitle && (
          <span
            className={`text-[11px] font-medium ${
              inverted ? 'text-white/75' : 'text-slate-500'
            }`}
          >
            {subtitle}
          </span>
        )}
      </span>
    </span>
  );
}

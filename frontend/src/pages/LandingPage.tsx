import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  AnimatePresence,
  motion,
  useScroll,
  useTransform,
} from 'framer-motion';
import {
  ArrowLeft,
  Building2,
  CalendarDays,
  Flame,
  Gift,
  Megaphone,
  Pause,
  Play,
  Plus,
  Sparkles,
  Store,
  Users,
} from 'lucide-react';
import { listCampaigns } from '../api/campaigns';
import { resolveMediaUrl } from '../api/client';
import { fetchPublicStats, listBenefits, listCampuses } from '../api/portal';
import { BrandLogo } from '../components/common/BrandLogo';
import { ProgressBar } from '../components/common/ProgressBar';
import { StatusBadge } from '../components/common/StatusBadge';
import { useAccessibility } from '../context/accessibilityStore';
import { useAuth } from '../context/authContextStore';
import { useSiteConfig } from '../context/siteConfigStore';
import type {
  Benefit,
  Campaign,
  Campus,
  LandingSectionKey,
  PublicStats,
  SiteConfigPayload,
} from '../types';

const HUB_ICONS: ReactNode[] = [
  <Megaphone key="hub-0" className="h-5 w-5" aria-hidden="true" />,
  <Users key="hub-1" className="h-5 w-5" aria-hidden="true" />,
  <Gift key="hub-2" className="h-5 w-5" aria-hidden="true" />,
  <CalendarDays key="hub-3" className="h-5 w-5" aria-hidden="true" />,
];

interface LandingPageViewProps {
  config: SiteConfigPayload;
  isPreview?: boolean;
  previewViewport?: 'desktop' | 'mobile';
  liveStats?: PublicStats | null;
  liveCampaigns?: Campaign[];
  liveBenefits?: Benefit[];
  liveCampuses?: Campus[];
  loadingLive?: boolean;
}

export function LandingPageView({
  config,
  isPreview = false,
  previewViewport = 'desktop',
  liveStats = null,
  liveCampaigns = [],
  liveBenefits = [],
  liveCampuses = [],
  loadingLive = false,
}: LandingPageViewProps) {
  const isMobilePreview = isPreview && previewViewport === 'mobile';
  const { isAuthenticated, student } = useAuth();
  const { prefs } = useAccessibility();
  const { theme, pages } = config;
  const landing = pages.landing;

  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [activeStepIdx, setActiveStepIdx] = useState(0);
  const [expandedHubIdx, setExpandedHubIdx] = useState<number | null>(0);
  const [marqueePaused, setMarqueePaused] = useState(false);

  const heroRef = useRef<HTMLElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const diagonalShiftY = useTransform(scrollYProgress, [0, 1], [0, 48]);
  const ribbonShiftX = useTransform(scrollYProgress, [0, 1], [0, -28]);

  const dashboardHref =
    student?.role === 'super_admin'
      ? '/admin'
      : student?.role === 'union_manager'
        ? '/union'
        : '/portal';

  const dashboardLabel =
    student?.role === 'super_admin'
      ? 'קונסולת ניהול'
      : student?.role === 'union_manager'
        ? 'ניהול האגודה'
        : 'לפורטל הסטודנט';

  const primaryColor = theme.primary_color || '#6C3DFF';
  const darkBandColor = theme.dark_band_color || '#13111C';
  const accentColor = theme.accent_color || '#C8FF00';
  const canvasColor = theme.canvas_color || '#F8F6F3';

  const scopedThemeStyle = {
    '--sp-primary': primaryColor,
    '--sp-dark': darkBandColor,
    '--sp-accent': accentColor,
    '--sp-canvas': canvasColor,
    backgroundColor: canvasColor,
  } as CSSProperties;

  const totalLiveOffers =
    (liveStats?.active_benefits ?? 0) + (liveStats?.active_campaigns ?? 0);
  const hasLivePulseItems = liveCampaigns.length > 0 || liveBenefits.length > 0;

  const safeActiveStepIdx = Math.min(
    activeStepIdx,
    Math.max(0, landing.how_it_works_steps.length - 1),
  );
  const activeStepNumber = String(safeActiveStepIdx + 1).padStart(2, '0');

  const marqueeItems =
    landing.marquee_items.length > 0
      ? landing.marquee_items
      : ['המכללה האקדמית תל אביב-יפו', 'כוח קנייה קבוצתי ללא התחייבות'];

  const isSectionVisible = (key: LandingSectionKey): boolean => {
    if (key === 'marquee' && !theme.show_marquee) return false;
    return theme.section_visibility[key] !== false;
  };

  const renderHeroBand = () => {
    const isBoldDark = theme.hero_style === 'bold_dark';
    const isMinimal = theme.hero_style === 'minimal';
    const heroImage = resolveMediaUrl(landing.hero_image_url);

    return (
      <section
        key="hero"
        ref={heroRef}
        className="relative w-full overflow-hidden border-b border-[#DCD6CC]"
        style={{
          backgroundColor: isBoldDark ? darkBandColor : canvasColor,
          color: isBoldDark ? '#FFFFFF' : '#0F0F17',
        }}
      >
        {/* Full-bleed Diagonal Clipped Visual bleeding off the LEFT edge (RTL) — zero box borders */}
        {theme.hero_style === 'diagonal' && !isMobilePreview && (
          <motion.div
            aria-hidden="true"
            style={isPreview ? undefined : { y: diagonalShiftY }}
            className="sp-hero-diagonal-clip pointer-events-none relative hidden h-full w-[44%] overflow-hidden lg:absolute lg:inset-y-0 lg:left-0 lg:block"
          >
            {heroImage ? (
              <div className="relative h-full w-full">
                <img
                  src={heroImage}
                  alt={landing.hero_image_alt || 'סטודנטים בקמפוס המכללה האקדמית תל אביב-יפו'}
                  className="h-full w-full object-cover"
                />
                <div
                  className="absolute inset-0"
                  style={{
                    background: `linear-gradient(140deg, ${darkBandColor}D9 0%, ${primaryColor}AA 60%, ${darkBandColor}E6 100%)`,
                  }}
                />
              </div>
            ) : (
              <div
                className="relative h-full w-full"
                style={{
                  background: `linear-gradient(155deg, ${darkBandColor} 0%, ${primaryColor} 68%, #9333EA 100%)`,
                }}
              >
                {/* Architectural diagonal light ribbons */}
                <motion.div
                  style={isPreview ? undefined : { x: ribbonShiftX }}
                  className="absolute -left-24 top-10 h-44 w-[140%] -rotate-12 opacity-20"
                >
                  <div
                    className="h-full w-full"
                    style={{ backgroundColor: accentColor }}
                  />
                </motion.div>
                <div className="absolute -left-12 bottom-16 h-24 w-[125%] -rotate-12 bg-white/10" />
                <div className="absolute inset-x-10 bottom-12 z-10 text-left" dir="ltr">
                  <p
                    className="font-mono text-[11px] font-black tracking-[0.28em] uppercase"
                    style={{ color: accentColor }}
                  >
                    STUDENT POWER COLLECTIVE
                  </p>
                  <p className="mt-2 text-5xl font-black leading-none tracking-tight text-white/90">
                    STUDENT
                    <br />
                    POWER
                  </p>
                </div>
              </div>
            )}
          </motion.div>
        )}

        {/* Ambient radial glow for bold_dark hero variant */}
        {isBoldDark && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-28 top-10 h-96 w-96 rounded-full opacity-35 blur-3xl"
            style={{ backgroundColor: primaryColor }}
          />
        )}

        <div className="relative z-10 mx-auto max-w-7xl px-4 pb-14 pt-12 sm:px-6 lg:px-8 lg:pb-20 lg:pt-20">
          <div
            className={
              theme.hero_style === 'diagonal' && !isMobilePreview
                ? 'max-w-2xl lg:max-w-[58%]'
                : isMinimal
                  ? 'max-w-4xl'
                  : 'max-w-3xl'
            }
          >
            <motion.div
              initial={isPreview ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="inline-flex items-center gap-2 text-xs font-extrabold tracking-wide sm:text-sm"
              style={{ color: isBoldDark ? accentColor : primaryColor }}
            >
              <span
                className="inline-block h-2 w-2 rounded-full"
                style={{ backgroundColor: isBoldDark ? accentColor : primaryColor }}
              />
              <span>{landing.hero_badge}</span>
            </motion.div>

            {isPreview ? (
              <motion.p
                initial={false}
                animate={{ opacity: 1, y: 0 }}
                className="sp-display-hero mt-5"
              >
                {landing.hero_title}
              </motion.p>
            ) : (
              <motion.h1
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.06 }}
                className="sp-display-hero mt-5"
              >
                {landing.hero_title}
              </motion.h1>
            )}

            <motion.p
              initial={isPreview ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.12 }}
              className={`mt-6 max-w-xl text-base leading-relaxed sm:text-xl ${
                isBoldDark ? 'text-white/80' : 'text-[#4B4B5E]'
              }`}
            >
              {landing.hero_subtitle}
            </motion.p>

            {/* Mobile diagonal editorial visual strip (only when diagonal style & mobile) */}
            {theme.hero_style === 'diagonal' && (
              <div
                aria-hidden="true"
                className={`mt-8 h-36 w-full overflow-hidden ${isMobilePreview ? 'block' : 'lg:hidden'}`}
                style={{
                  clipPath: 'polygon(0 0, 100% 0, 100% 82%, 0 100%)',
                  background: heroImage
                    ? `linear-gradient(135deg, ${darkBandColor}CC, ${primaryColor}AA), url(${heroImage}) center/cover`
                    : `linear-gradient(135deg, ${darkBandColor} 0%, ${primaryColor} 72%, #9333EA 100%)`,
                }}
              >
                <div className="flex h-full items-end justify-between px-5 pb-5">
                  <span
                    className="font-mono text-[11px] font-black tracking-[0.2em] uppercase"
                    style={{ color: accentColor }}
                  >
                    STUDENT POWER • COLLECTIVE
                  </span>
                </div>
              </div>
            )}

            <motion.div
              initial={isPreview ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.18 }}
              className="mt-8 flex flex-wrap items-center gap-3.5"
            >
              {isAuthenticated && !isPreview ? (
                <Link
                  to={dashboardHref}
                  className={`inline-flex items-center gap-2 px-7 py-4 text-base ${
                    isBoldDark ? 'sp-btn-lime' : 'sp-btn-primary'
                  }`}
                >
                  <span>{dashboardLabel}</span>
                  <ArrowLeft className="h-5 w-5" />
                </Link>
              ) : (
                <>
                  <Link
                    to={isPreview ? '#' : '/register'}
                    onClick={isPreview ? (e) => e.preventDefault() : undefined}
                    className={`inline-flex items-center gap-2 px-7 py-4 text-base ${
                      isBoldDark ? 'sp-btn-lime' : 'sp-btn-primary'
                    }`}
                  >
                    <span>{landing.primary_cta_label}</span>
                    <ArrowLeft className="h-5 w-5" />
                  </Link>
                  <a
                    href={isPreview ? undefined : '#campus-pulse'}
                    onClick={isPreview ? (e) => e.preventDefault() : undefined}
                    className={`inline-flex min-h-[48px] items-center gap-2 rounded-full border px-6 py-3.5 text-sm font-extrabold transition-colors ${
                      isBoldDark
                        ? 'border-white/25 text-white hover:bg-white/10'
                        : 'border-[#0F0F17]/20 text-[#0F0F17] hover:border-[#0F0F17]'
                    }`}
                  >
                    {landing.secondary_cta_label}
                  </a>
                </>
              )}
            </motion.div>

            {/* Open Hairline-Divided Live Telemetry Strip (100% real DB stats, ZERO boxes) */}
            <div
              className={`mt-12 grid grid-cols-3 divide-x divide-x-reverse border-t pt-6 ${
                isBoldDark
                  ? 'divide-white/15 border-white/15'
                  : 'divide-[#DCD6CC] border-[#DCD6CC]'
              }`}
            >
              <div className="pl-3 sm:pl-6">
                <p
                  className={`text-2xl font-black tabular-nums sm:text-4xl ${
                    isBoldDark ? 'text-white' : 'text-[#0F0F17]'
                  }`}
                >
                  {loadingLive ? '—' : liveStats?.active_benefits ?? 0}
                </p>
                <p
                  className={`mt-1 text-xs font-bold ${
                    isBoldDark ? 'text-white/70' : 'text-[#525266]'
                  }`}
                >
                  הטבות פעילות בקמפוס
                </p>
              </div>
              <div className="px-3 sm:px-6">
                <p
                  className={`text-2xl font-black tabular-nums sm:text-4xl ${
                    isBoldDark ? 'text-white' : 'text-[#0F0F17]'
                  }`}
                >
                  {loadingLive ? '—' : liveStats?.active_campaigns ?? 0}
                </p>
                <p
                  className={`mt-1 text-xs font-bold ${
                    isBoldDark ? 'text-white/70' : 'text-[#525266]'
                  }`}
                >
                  קמפיינים קבוצתיים פתוחים
                </p>
              </div>
              <div className="pr-3 sm:pr-6">
                <p
                  className="text-lg font-black leading-tight tabular-nums sm:text-2xl"
                  style={{ color: isBoldDark ? accentColor : primaryColor }}
                >
                  {loadingLive
                    ? '—'
                    : (liveStats?.registered_students ?? 0) >= 10
                      ? `${liveStats?.registered_students} סטודנטים`
                      : totalLiveOffers > 0
                        ? 'פתוח להצטרפות'
                        : 'השקה בקמפוס'}
                </p>
                <p
                  className={`mt-1 text-xs font-bold ${
                    isBoldDark ? 'text-white/70' : 'text-[#525266]'
                  }`}
                >
                  ללא התחייבות וללא אשראי
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  };

  const renderMarqueeBand = () => {
    const isEffectivelyPaused = marqueePaused || prefs.reducedMotion;
    return (
      <div
        key="marquee"
        aria-label="דגשים מהקמפוס"
        className="relative z-20 -my-3 w-full overflow-x-clip py-6"
      >
        <div
          className="-mr-[7%] w-[114%] -rotate-[1.5deg] overflow-hidden py-4 shadow-md"
          style={{ backgroundColor: primaryColor }}
        >
          <div
            className={`sp-marquee-track flex items-center gap-8 text-sm font-black tracking-wide text-white sm:text-base ${
              isEffectivelyPaused ? 'sp-marquee-paused' : ''
            }`}
          >
            {[
              ...marqueeItems,
              ...marqueeItems,
              ...marqueeItems,
              ...marqueeItems,
            ].map((phrase, idx) => (
              <span
                key={`${phrase}-${idx}`}
                className="inline-flex shrink-0 items-center gap-8"
              >
                <span>{phrase}</span>
                <span
                  aria-hidden="true"
                  className="inline-block h-2 w-2 rotate-45"
                  style={{ backgroundColor: accentColor }}
                />
              </span>
            ))}
          </div>
        </div>
        {!isPreview && (
          <div className="mx-auto mt-2 flex max-w-7xl justify-end px-4 sm:px-6 lg:px-8">
            <button
              id="marquee-motion-toggle"
              type="button"
              aria-pressed={isEffectivelyPaused}
              onClick={() => setMarqueePaused((p) => !p)}
              className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-full border border-[#DCD6CC] bg-white px-3 py-1 text-xs font-extrabold text-[#0F0F17] shadow-xs transition-colors hover:border-[#0F0F17]"
            >
              {isEffectivelyPaused ? (
                <>
                  <Play aria-hidden="true" className="h-3.5 w-3.5" />
                  <span>הפעל תנועה</span>
                </>
              ) : (
                <>
                  <Pause aria-hidden="true" className="h-3.5 w-3.5" />
                  <span>עצור תנועה</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>
    );
  };

  const renderHowItWorksBand = () => (
    <section
      key="how_it_works"
      id="how-it-works"
      className="w-full border-b border-[#DCD6CC] py-20 sm:py-28"
      style={{ backgroundColor: canvasColor }}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
          {/* Right 5 columns — Sticky oversized step index */}
          <div className="lg:col-span-5">
            <div className="lg:sticky lg:top-28">
              <p
                className="text-xs font-extrabold tracking-widest uppercase"
                style={{ color: primaryColor }}
              >
                {landing.how_it_works_kicker}
              </p>
              <h2 className="sp-display-section mt-3 text-[#0F0F17]">
                {landing.how_it_works_title}
              </h2>

              <div className="mt-8 flex items-baseline gap-4 border-t border-[#DCD6CC] pt-6">
                <div className="relative h-24 overflow-hidden sm:h-28">
                  <AnimatePresence mode="wait">
                    <motion.span
                      key={activeStepNumber}
                      initial={isPreview ? false : { y: 24, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      exit={isPreview ? undefined : { y: -24, opacity: 0 }}
                      transition={{ duration: 0.25 }}
                      className="block font-mono text-[5.25rem] font-black leading-none tabular-nums sm:text-[6.75rem]"
                      style={{ color: primaryColor }}
                    >
                      {activeStepNumber}
                    </motion.span>
                  </AnimatePresence>
                </div>
                <span className="font-mono text-sm font-black text-[#525266] tabular-nums">
                  / {String(landing.how_it_works_steps.length).padStart(2, '0')}
                </span>
              </div>

              {/* Step progress hairline */}
              <div className="mt-4 flex gap-2">
                {landing.how_it_works_steps.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    aria-label={`שלב ${idx + 1}`}
                    onClick={() => setActiveStepIdx(idx)}
                    className="h-1.5 flex-1 cursor-pointer rounded-full transition-colors"
                    style={{
                      backgroundColor:
                        idx <= safeActiveStepIdx ? primaryColor : '#DCD6CC',
                    }}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Left 7 columns — Open typographic chapters separated ONLY by 1px hairlines (ZERO boxes) */}
          <div className="divide-y divide-[#DCD6CC] border-y border-[#DCD6CC] lg:col-span-7">
            {landing.how_it_works_steps.map((step, idx) => {
              const num = String(idx + 1).padStart(2, '0');
              const isCurrent = safeActiveStepIdx === idx;
              return (
                <motion.article
                  key={`${step.title}-${idx}`}
                  initial={isPreview ? false : { y: 14 }}
                  whileInView={{ y: 0 }}
                  viewport={{ once: true, amount: 0.35 }}
                  onViewportEnter={() => setActiveStepIdx(idx)}
                  onMouseEnter={() => setActiveStepIdx(idx)}
                  transition={{ duration: 0.35, delay: idx * 0.04 }}
                  className="py-10 first:pt-8 last:pb-8 sm:py-14"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-baseline sm:gap-8">
                    <span
                      className="font-mono text-3xl font-black tabular-nums transition-colors sm:text-4xl"
                      style={{
                        color: isCurrent ? primaryColor : 'rgba(15,15,23,0.62)',
                      }}
                    >
                      {num}
                    </span>
                    <div className="space-y-3">
                      {step.kicker && (
                        <p
                          className="text-xs font-extrabold tracking-wide"
                          style={{ color: primaryColor }}
                        >
                          {step.kicker}
                        </p>
                      )}
                      <h3 className="text-2xl font-black leading-snug text-[#0F0F17] sm:text-3xl">
                        {step.title}
                      </h3>
                      <p className="max-w-xl text-base leading-relaxed text-[#4B4B5E]">
                        {step.body}
                      </p>
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );

  const renderLivePulseBand = () => (
    <section
      key="live_pulse"
      id="campus-pulse"
      className="relative w-full overflow-hidden py-20 text-white sm:py-28"
      style={{ backgroundColor: darkBandColor }}
    >
      {/* Dramatic radial ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-32 -top-24 h-[28rem] w-[28rem] rounded-full opacity-25 blur-3xl"
        style={{ backgroundColor: primaryColor }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 right-1/4 h-72 w-72 rounded-full opacity-10 blur-3xl"
        style={{ backgroundColor: accentColor }}
      />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 border-b border-white/15 pb-10 lg:flex-row lg:items-end">
          <div className="space-y-3">
            <span
              className="inline-flex items-center gap-2 text-xs font-extrabold tracking-wide"
              style={{ color: accentColor }}
            >
              <Flame className="h-4 w-4" />
              <span>{landing.live_pulse_badge}</span>
            </span>
            <h2 className="sp-display-section text-white">
              {landing.live_pulse_title}
            </h2>
            <p className="max-w-xl text-sm leading-relaxed text-white/75 sm:text-base">
              {landing.live_pulse_subtitle}
            </p>
          </div>
          <Link
            to={isPreview ? '#' : isAuthenticated ? dashboardHref : '/register'}
            onClick={isPreview ? (e) => e.preventDefault() : undefined}
            className="sp-btn-lime inline-flex shrink-0 items-center gap-2 self-start px-6 py-3.5 text-sm lg:self-auto"
          >
            <span>
              {isAuthenticated && !isPreview
                ? dashboardLabel
                : 'הצטרפו כדי לקחת חלק'}
            </span>
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </div>

        {loadingLive ? (
          <div className="divide-y divide-white/12">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-24 animate-pulse py-6"
              >
                <div className="h-full w-full rounded-xl bg-white/6" />
              </div>
            ))}
          </div>
        ) : !hasLivePulseItems ? (
          <div className="py-16 text-center">
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-black text-[#0F0F17]"
              style={{ backgroundColor: accentColor }}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>ההשקה החלה</span>
            </span>
            <h3 className="mt-5 text-2xl font-black text-white sm:text-3xl">
              הקמפיין הראשון בקמפוס מחכה לרעיון שלך
            </h3>
            <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-white/75">
              הירשמו חינם ופתחו את בקשת הביקוש הראשונה לסטודנטים במכללה האקדמית
              תל אביב-יפו.
            </p>
            <Link
              to={isPreview ? '#' : isAuthenticated ? '/portal/campaigns' : '/register'}
              onClick={isPreview ? (e) => e.preventDefault() : undefined}
              className="sp-btn-lime mt-7 inline-flex items-center gap-2 px-6 py-3.5 text-sm"
            >
              <span>פתיחת בקשת ביקוש ראשונה</span>
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <div className="mt-10 space-y-14">
            {/* Active Group Campaigns — Full-Width Editorial Spotlight Rows (ZERO card grid) */}
            {liveCampaigns.length > 0 && (
              <div>
                <p
                  className="mb-4 inline-flex items-center gap-2 text-xs font-extrabold tracking-widest uppercase"
                  style={{ color: accentColor }}
                >
                  <Users className="h-4 w-4" />
                  <span>רכישות קבוצתיות פעילות (ללא התחייבות)</span>
                </p>
                <div className="divide-y divide-white/14 border-y border-white/14">
                  {liveCampaigns.map((camp, idx) => (
                    <motion.article
                      key={camp.id}
                      initial={isPreview ? false : { y: 12 }}
                      whileInView={{ y: 0 }}
                      viewport={{ once: true, amount: 0.2 }}
                      transition={{ delay: idx * 0.04, duration: 0.35 }}
                      className="group grid items-center gap-6 py-7 transition-colors hover:bg-white/[0.03] lg:grid-cols-12 lg:px-4"
                    >
                      <div className="space-y-2 lg:col-span-5">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span
                            className="font-mono text-xs font-black tabular-nums"
                            style={{ color: accentColor }}
                          >
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          <span className="text-xs font-bold text-white/75">
                            {camp.category}
                          </span>
                          <StatusBadge status={camp.status} />
                        </div>
                        <h3 className="text-xl font-black leading-snug text-white">
                          {camp.title}
                        </h3>
                        <p className="text-xs font-bold text-white/75 tabular-nums">
                          תקציב יעד: עד ₪{camp.target_budget.toLocaleString('he-IL')}{' '}
                          • {camp.location}
                        </p>
                      </div>

                      <div className="lg:col-span-4">
                        <ProgressBar
                          current={camp.interested_count}
                          target={camp.target_threshold}
                          percentage={camp.progress_percentage}
                          status={camp.status}
                          tone="dark"
                        />
                      </div>

                      <div className="flex lg:col-span-3 lg:justify-end">
                        <Link
                          to={
                            isPreview
                              ? '#'
                              : isAuthenticated
                                ? '/portal/campaigns'
                                : '/register'
                          }
                          onClick={isPreview ? (e) => e.preventDefault() : undefined}
                          className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-white/20 px-5 py-2.5 text-xs font-extrabold text-white transition-colors hover:border-transparent hover:bg-[var(--sp-accent)] hover:text-[#0F0F17] lg:w-auto"
                        >
                          <span>+1 הבע עניין בפורטל</span>
                          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      </div>
                    </motion.article>
                  ))}
                </div>
              </div>
            )}

            {/* Active Campus Benefits — Sleek Horizontal Editorial Rows (ZERO card grid) */}
            {liveBenefits.length > 0 && (
              <div>
                <p className="mb-4 inline-flex items-center gap-2 text-xs font-extrabold tracking-widest uppercase text-white/85">
                  <Gift className="h-4 w-4" style={{ color: accentColor }} aria-hidden="true" />
                  <span>הטבות זמינות בפורטל הסטודנט</span>
                </p>
                <div className="divide-y divide-white/14 border-y border-white/14">
                  {liveBenefits.map((ben, idx) => (
                    <motion.article
                      key={ben.id}
                      initial={isPreview ? false : { y: 12 }}
                      whileInView={{ y: 0 }}
                      viewport={{ once: true, amount: 0.2 }}
                      transition={{ delay: idx * 0.04, duration: 0.35 }}
                      className="grid items-center gap-4 py-6 transition-colors hover:bg-white/[0.03] sm:grid-cols-12 sm:px-4"
                    >
                      <div className="flex items-center gap-4 sm:col-span-7">
                        <div className="h-16 w-16 shrink-0 overflow-hidden rounded-2xl bg-white/10">
                          {ben.image_url ? (
                            <img
                              src={resolveMediaUrl(ben.image_url)}
                              alt={ben.title}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div
                              className="flex h-full w-full items-center justify-center"
                              style={{ backgroundColor: primaryColor }}
                            >
                              <Gift className="h-6 w-6 text-white" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-white/80">
                              <Store className="h-3.5 w-3.5" style={{ color: accentColor }} />
                              {ben.merchant_name}
                            </span>
                            <span
                              className="rounded-full px-2.5 py-0.5 text-[11px] font-black text-[#0F0F17]"
                              style={{ backgroundColor: accentColor }}
                            >
                              {ben.discount_label}
                            </span>
                          </div>
                          <h3 className="text-lg font-extrabold leading-snug text-white">
                            {ben.title}
                          </h3>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-4 sm:col-span-5 sm:justify-end">
                        <div className="flex items-baseline gap-2.5 tabular-nums">
                          <span className="text-2xl font-black text-white">
                            {ben.price === 0
                              ? 'חינם'
                              : `₪${ben.price.toLocaleString('he-IL')}`}
                          </span>
                          {ben.original_price > ben.price && (
                            <span className="text-sm text-white/75 line-through">
                              ₪{ben.original_price.toLocaleString('he-IL')}
                            </span>
                          )}
                        </div>
                        <Link
                          to={
                            isPreview
                              ? '#'
                              : isAuthenticated
                                ? '/portal/benefits'
                                : '/register'
                          }
                          onClick={isPreview ? (e) => e.preventDefault() : undefined}
                          className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-extrabold hover:underline"
                          style={{ color: accentColor }}
                        >
                          <span>לפרטים בפורטל</span>
                          <ArrowLeft className="h-4 w-4" />
                        </Link>
                      </div>
                    </motion.article>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );

  const renderCampusHubBand = () => (
    <section
      key="campus_hub"
      id="campus-hub"
      className="w-full border-b border-[#DCD6CC] bg-[#EDE7FF] py-20 sm:py-28"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl space-y-3">
          <p
            className="text-xs font-extrabold tracking-widest uppercase"
            style={{ color: primaryColor }}
          >
            {landing.campus_hub_kicker}
          </p>
          <h2 className="sp-display-section text-[#0F0F17]">
            {landing.campus_hub_title}
          </h2>
        </div>

        {/* Giant Numbered Interactive Hover/Tap Rows (ZERO boxes) */}
        <div className="mt-12 divide-y divide-[#0F0F17]/15 border-y border-[#0F0F17]/15">
          {landing.campus_hub_rows.map((row, idx) => {
            const isOpen = expandedHubIdx === idx;
            const num = String(idx + 1).padStart(2, '0');
            return (
              <div
                key={`${row.title}-${idx}`}
                onMouseEnter={() => setExpandedHubIdx(idx)}
                className="transition-colors hover:bg-white/40"
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setExpandedHubIdx(isOpen ? null : idx)}
                  className="flex w-full cursor-pointer items-center justify-between gap-4 py-7 text-right sm:px-3 sm:py-9"
                >
                  <div className="flex flex-wrap items-baseline gap-4 sm:gap-7">
                    <span
                      className="font-mono text-3xl font-black tabular-nums sm:text-5xl"
                      style={{ color: isOpen ? primaryColor : 'rgba(15,15,23,0.68)' }}
                    >
                      {num}
                    </span>
                    <span className="text-2xl font-black tracking-tight text-[#0F0F17] sm:text-4xl">
                      {row.title}
                    </span>
                    {row.tag && (
                      <span
                        className="hidden text-xs font-extrabold sm:inline-block"
                        style={{ color: primaryColor }}
                      >
                        — {row.tag}
                      </span>
                    )}
                  </div>
                  <span
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors"
                    style={{
                      backgroundColor: isOpen ? darkBandColor : 'rgba(15,15,23,0.08)',
                      color: isOpen ? accentColor : '#0F0F17',
                    }}
                  >
                    {HUB_ICONS[idx % HUB_ICONS.length]}
                  </span>
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.24, ease: 'easeInOut' }}
                      className="overflow-hidden"
                    >
                      <div className="flex flex-col justify-between gap-4 pb-8 sm:flex-row sm:items-end sm:px-3 sm:pr-20">
                        <p className="max-w-2xl text-base leading-relaxed text-[#3E3E52]">
                          {row.description}
                        </p>
                        <Link
                          to={isPreview ? '#' : isAuthenticated ? dashboardHref : '/register'}
                          onClick={isPreview ? (e) => e.preventDefault() : undefined}
                          className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 text-sm font-black hover:underline"
                          style={{ color: primaryColor }}
                        >
                          <span>לגישה בפורטל</span>
                          <ArrowLeft className="h-4 w-4" />
                        </Link>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );

  const renderFaqAndClosingBand = () => (
    <div key="faq" className="w-full">
      {/* Hairline-divided FAQ on open canvas */}
      <section
        id="faq"
        className="w-full py-20 sm:py-28"
        style={{ backgroundColor: canvasColor }}
      >
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="space-y-2">
            <p
              className="text-xs font-extrabold tracking-widest uppercase"
              style={{ color: primaryColor }}
            >
              {landing.faq_kicker}
            </p>
            <h2 className="sp-display-section text-[#0F0F17]">
              {landing.faq_title}
            </h2>
          </div>

          <div className="mt-10 divide-y divide-[#DCD6CC] border-y border-[#DCD6CC]">
            {landing.faq_items.map((item, idx) => {
              const open = openFaq === idx;
              return (
                <div key={`${item.question}-${idx}`}>
                  <button
                    type="button"
                    aria-expanded={open}
                    onClick={() => setOpenFaq(open ? null : idx)}
                    className="flex min-h-[64px] w-full cursor-pointer items-center justify-between gap-4 py-6 text-right text-base font-extrabold text-[#0F0F17] transition-colors hover:text-[var(--sp-primary)] sm:text-xl"
                  >
                    <span>{item.question}</span>
                    <span
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-all duration-200"
                      style={
                        open
                          ? {
                              transform: 'rotate(45deg)',
                              borderColor: primaryColor,
                              backgroundColor: primaryColor,
                              color: '#FFFFFF',
                            }
                          : {
                              borderColor: '#DCD6CC',
                              backgroundColor: '#FFFFFF',
                              color: '#0F0F17',
                            }
                      }
                    >
                      <Plus className="h-4 w-4" />
                    </span>
                  </button>
                  <AnimatePresence initial={false}>
                    {open && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.22, ease: 'easeInOut' }}
                        className="overflow-hidden"
                      >
                        <p className="pb-6 text-sm leading-relaxed text-[#4B4B5E] sm:text-base">
                          {item.answer}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Bold Full-Bleed Closing CTA Band (100% viewport width, ZERO outer card box) */}
      <section
        className="relative w-full overflow-hidden py-16 text-white sm:py-24"
        style={{ backgroundColor: darkBandColor }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 -bottom-24 h-80 w-80 rounded-full opacity-35 blur-3xl"
          style={{ backgroundColor: primaryColor }}
        />
        <div className="relative z-10 mx-auto flex max-w-7xl flex-col items-start justify-between gap-8 px-4 sm:px-6 lg:flex-row lg:items-center lg:px-8">
          <div className="max-w-2xl space-y-4">
            <span
              className="inline-block rounded-full px-3.5 py-1 text-xs font-black text-[#0F0F17]"
              style={{ backgroundColor: accentColor }}
            >
              {landing.closing_badge}
            </span>
            <h2 className="sp-display-section text-white">
              {landing.closing_title}
            </h2>
            <p className="max-w-xl text-sm leading-relaxed text-white/80 sm:text-base">
              {landing.closing_subtitle}
            </p>
          </div>
          <Link
            to={isPreview ? '#' : isAuthenticated ? dashboardHref : '/register'}
            onClick={isPreview ? (e) => e.preventDefault() : undefined}
            className="sp-btn-lime inline-flex shrink-0 items-center gap-2 px-8 py-4 text-base"
          >
            <span>
              {isAuthenticated && !isPreview
                ? dashboardLabel
                : landing.closing_cta_label}
            </span>
            <ArrowLeft className="h-5 w-5" />
          </Link>
        </div>
      </section>
    </div>
  );

  const renderActiveCampusesBand = () => (
    <section
      key="active_campuses"
      id="active-campuses"
      className="w-full border-b border-[#DCD6CC] py-20 sm:py-28"
      style={{ backgroundColor: canvasColor }}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 border-b border-[#DCD6CC] pb-8 lg:flex-row lg:items-end">
          <div className="max-w-2xl space-y-2.5">
            <p
              className="inline-flex items-center gap-1.5 text-xs font-extrabold tracking-widest uppercase"
              style={{ color: primaryColor }}
            >
              <Building2 className="h-4 w-4" aria-hidden="true" />
              <span>
                {landing.active_campuses_kicker || 'מוסדות אקדמיים מחוברים'}
              </span>
            </p>
            <h2 className="sp-display-section text-[#0F0F17]">
              {landing.active_campuses_title || 'הקמפוסים הפעילים בפלטפורמה'}
            </h2>
            <p className="text-sm leading-relaxed text-[#4B4B5E] sm:text-base">
              {landing.active_campuses_subtitle ||
                'לכל קמפוס מיתוג ייחודי, לוח הודעות רשמי של אגודת הסטודנטים, אירועים מקומיים והטבות מותאמות.'}
            </p>
          </div>
          {liveCampuses.length > 0 && (
            <span className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-full bg-[#EDE7FF] px-4 py-1.5 text-xs font-black text-[#5B2EE6] tabular-nums lg:self-auto">
              <span>{liveCampuses.length}</span>
              <span>{liveCampuses.length === 1 ? 'קמפוס פעיל כעת' : 'קמפוסים פעילים כעת'}</span>
            </span>
          )}
        </div>

        {loadingLive ? (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2].map((n) => (
              <div
                key={n}
                className="h-44 animate-pulse rounded-3xl bg-white/80"
              />
            ))}
          </div>
        ) : liveCampuses.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-base font-bold text-[#4B4B5E]">
              קמפוסים חדשים מצטרפים לפלטפורמה בקרוב.
            </p>
          </div>
        ) : (
          <div
            className={`mt-10 grid gap-6 ${
              liveCampuses.length === 1
                ? 'grid-cols-1'
                : liveCampuses.length === 2
                  ? 'grid-cols-1 md:grid-cols-2'
                  : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
            }`}
          >
            {liveCampuses.map((campus) => (
              <article
                key={campus.id}
                id={`landing-campus-card-${campus.id}`}
                className="group relative overflow-hidden rounded-3xl bg-[#13111C] p-6 text-white shadow-lg transition-transform duration-200 hover:-translate-y-0.5 sm:p-7"
                style={{
                  backgroundImage: campus.banner_image_url
                    ? `linear-gradient(135deg, #13111CEB 0%, ${campus.primary_color}DD 65%, ${campus.secondary_color}CC 100%), url(${resolveMediaUrl(campus.banner_image_url)})`
                    : `linear-gradient(135deg, #13111C 0%, ${campus.primary_color} 68%, ${campus.secondary_color} 100%)`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                }}
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-10 -left-10 h-32 w-44 -rotate-12 rounded-3xl opacity-20"
                  style={{ backgroundColor: accentColor }}
                />
                <div className="relative z-10 flex h-full flex-col justify-between gap-5">
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-black text-white backdrop-blur-xs">
                        <span
                          className="h-2.5 w-2.5 rounded-full border border-white/50"
                          style={{ backgroundColor: campus.primary_color }}
                        />
                        <span>פעיל להרשמה</span>
                      </span>
                      <span dir="ltr" className="font-mono text-[11px] font-bold uppercase text-white/75">
                        {campus.code}
                      </span>
                    </div>
                    <h3 className="text-xl font-black leading-snug text-white sm:text-2xl">
                      {campus.name}
                    </h3>
                    <p className="text-sm leading-relaxed text-white/85">
                      {campus.banner_subtitle || campus.banner_title}
                    </p>
                  </div>

                  <div className="pt-1">
                    <Link
                      to={
                        isPreview
                          ? '#'
                          : isAuthenticated
                            ? dashboardHref
                            : `/register?campus=${campus.id}`
                      }
                      onClick={isPreview ? (e) => e.preventDefault() : undefined}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#C8FF00] px-5 py-2 text-xs font-black text-[#0F0F17] transition-transform group-hover:translate-x-[-2px]"
                    >
                      <span>
                        {isAuthenticated && !isPreview
                          ? dashboardLabel
                          : 'הצטרפות לפורטל הקמפוס'}
                      </span>
                      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );

  const sectionRenderers: Record<LandingSectionKey, () => ReactNode> = {
    hero: renderHeroBand,
    marquee: renderMarqueeBand,
    how_it_works: renderHowItWorksBand,
    live_pulse: renderLivePulseBand,
    campus_hub: renderCampusHubBand,
    active_campuses: renderActiveCampusesBand,
    faq: renderFaqAndClosingBand,
  };

  return (
    <div
      style={scopedThemeStyle}
      className="min-h-[100dvh] w-full overflow-x-clip text-[#0F0F17]"
    >
      {/* Translucent Editorial Sticky Navbar */}
      <header
        className="sticky top-0 z-40 border-b border-[#DCD6CC]/80 backdrop-blur-md"
        style={{ backgroundColor: `${canvasColor}EB` }}
      >
        <div className="mx-auto flex min-h-[72px] max-w-7xl items-center justify-between gap-2 px-3 py-2 sm:gap-3 sm:px-6 lg:px-8">
          <Link
            to={isPreview ? '#' : '/'}
            onClick={isPreview ? (e) => e.preventDefault() : undefined}
            className="min-w-0 shrink"
          >
            <BrandLogo size="sm" subtitle="פלטפורמת הסטודנטים" />
          </Link>

          {!isMobilePreview && (
            <nav
              aria-label="ניווט ראשי"
              className="hidden items-center gap-7 text-sm font-bold text-[#4B4B5E] md:flex"
            >
              <a
                href={isPreview ? undefined : '#how-it-works'}
                onClick={isPreview ? (e) => e.preventDefault() : undefined}
                className="transition-colors hover:text-[var(--sp-primary)]"
              >
                איך זה עובד
              </a>
              <a
                href={isPreview ? undefined : '#campus-pulse'}
                onClick={isPreview ? (e) => e.preventDefault() : undefined}
                className="transition-colors hover:text-[var(--sp-primary)]"
              >
                מה קורה בפלטפורמה
              </a>
              <a
                href={isPreview ? undefined : '#active-campuses'}
                onClick={isPreview ? (e) => e.preventDefault() : undefined}
                className="transition-colors hover:text-[var(--sp-primary)]"
              >
                קמפוסים פעילים
              </a>
              <a
                href={isPreview ? undefined : '#faq'}
                onClick={isPreview ? (e) => e.preventDefault() : undefined}
                className="transition-colors hover:text-[var(--sp-primary)]"
              >
                שאלות נפוצות
              </a>
            </nav>
          )}

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            {isAuthenticated && !isPreview ? (
              <Link
                id="landing-dashboard-btn"
                to={dashboardHref}
                className="sp-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs sm:px-5 sm:text-sm"
              >
                <span>{dashboardLabel}</span>
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              </Link>
            ) : (
              <>
                <Link
                  id="landing-login-btn"
                  to={isPreview ? '#' : '/login'}
                  onClick={isPreview ? (e) => e.preventDefault() : undefined}
                  className="inline-flex min-h-[44px] items-center rounded-full px-2.5 text-xs font-extrabold text-[#0F0F17] transition-colors hover:text-[var(--sp-primary)] sm:px-4 sm:text-sm"
                >
                  כניסה
                </Link>
                <Link
                  id="landing-register-btn"
                  to={isPreview ? '#' : '/register'}
                  onClick={isPreview ? (e) => e.preventDefault() : undefined}
                  className="sp-btn-dark inline-flex items-center gap-1 px-3 py-2.5 text-xs sm:gap-1.5 sm:px-5 sm:text-sm"
                >
                  <span>הצטרפות</span>
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main
        id={isPreview ? undefined : 'main-content'}
        tabIndex={isPreview ? undefined : -1}
        className="w-full outline-none"
      >
        {theme.section_order
          .filter((key) => isSectionVisible(key))
          .map((key) => sectionRenderers[key]())}
      </main>

      {/* Open Editorial Footer */}
      <footer
        className="w-full border-t border-[#DCD6CC] py-10 sp-safe-bottom"
        style={{ backgroundColor: canvasColor }}
      >
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-5 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <BrandLogo size="sm" subtitle={landing.footer_tagline} />
          <div className="flex flex-wrap items-center gap-4 text-sm font-bold text-[#4B4B5E]">
            <Link
              to={isPreview ? '#' : '/accessibility'}
              onClick={isPreview ? (e) => e.preventDefault() : undefined}
              className="inline-flex min-h-[44px] items-center px-1 hover:text-[var(--sp-primary)]"
            >
              הצהרת נגישות
            </Link>
            <Link
              to={isPreview ? '#' : '/terms'}
              onClick={isPreview ? (e) => e.preventDefault() : undefined}
              className="inline-flex min-h-[44px] items-center px-1 hover:text-[var(--sp-primary)]"
            >
              תקנון ותנאי שימוש
            </Link>
            <Link
              to={isPreview ? '#' : '/privacy'}
              onClick={isPreview ? (e) => e.preventDefault() : undefined}
              className="inline-flex min-h-[44px] items-center px-1 hover:text-[var(--sp-primary)]"
            >
              מדיניות פרטיות
            </Link>
            {isAuthenticated && !isPreview ? (
              <Link
                to={dashboardHref}
                className="inline-flex min-h-[44px] items-center px-1 hover:text-[var(--sp-primary)]"
              >
                {dashboardLabel}
              </Link>
            ) : (
              <>
                <Link
                  to={isPreview ? '#' : '/login'}
                  onClick={isPreview ? (e) => e.preventDefault() : undefined}
                  className="inline-flex min-h-[44px] items-center px-1 hover:text-[var(--sp-primary)]"
                >
                  כניסה
                </Link>
                <Link
                  to={isPreview ? '#' : '/register'}
                  onClick={isPreview ? (e) => e.preventDefault() : undefined}
                  className="inline-flex min-h-[44px] items-center px-1 hover:text-[var(--sp-primary)]"
                >
                  הצטרפות
                </Link>
              </>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}

export function LandingPage() {
  const { config } = useSiteConfig();
  const [publicStats, setPublicStats] = useState<PublicStats | null>(null);
  const [liveCampaigns, setLiveCampaigns] = useState<Campaign[]>([]);
  const [liveBenefits, setLiveBenefits] = useState<Benefit[]>([]);
  const [liveCampuses, setLiveCampuses] = useState<Campus[]>([]);
  const [loadingLive, setLoadingLive] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      fetchPublicStats(),
      listCampaigns(),
      listBenefits(),
      listCampuses(),
    ]).then(([statsRes, campaignsRes, benefitsRes, campusesRes]) => {
      if (!active) return;
      if (statsRes.status === 'fulfilled') {
        setPublicStats(statsRes.value);
      }
      if (campaignsRes.status === 'fulfilled') {
        setLiveCampaigns(campaignsRes.value.items.slice(0, 4));
      }
      if (benefitsRes.status === 'fulfilled') {
        setLiveBenefits(benefitsRes.value.slice(0, 4));
      }
      if (campusesRes.status === 'fulfilled') {
        setLiveCampuses(campusesRes.value);
      }
      setLoadingLive(false);
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <LandingPageView
      config={config}
      liveStats={publicStats}
      liveCampaigns={liveCampaigns}
      liveBenefits={liveBenefits}
      liveCampuses={liveCampuses}
      loadingLive={loadingLive}
    />
  );
}

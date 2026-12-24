import { useCallback, useEffect, useState, type MouseEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  Loader2,
  MapPin,
  RefreshCw,
  Sparkles,
  Tag,
  Wallet,
  X,
} from 'lucide-react';
import { joinCampaign, listCampaigns } from '../../api/campaigns';
import { CAMPAIGN_STATUS_META } from '../../constants/categories';
import { useAuth } from '../../context/authContextStore';
import type { Campaign } from '../../types';
import { fireConfettiFromElement } from '../../utils/confetti';
import { Reveal } from './Reveal';

const FALLBACK_PREVIEW_CAMPAIGNS: Campaign[] = [
  {
    id: -1,
    title: 'מנוי לחדר כושר ליד המכללה האקדמית תל אביב-יפו - יעד עד 100 ₪ לחודש',
    category: 'חדר כושר',
    location: 'סביבת המכללה האקדמית תל אביב-יפו',
    target_budget: 100,
    target_threshold: 100,
    status: 'Collecting Demand',
    description:
      'מנוי חודשי גמיש ללא התחייבות שנתית, במרחק הליכה או נסיעה קצרה מהקמפוס ביפו.',
    created_at: new Date().toISOString(),
    interested_count: 68,
    progress_percentage: 68,
    is_joined: false,
  },
  {
    id: -2,
    title: 'רכישה קבוצתית של מחשבים ניידים לסטודנטים למדעי המחשב',
    category: 'ציוד טכנולוגי',
    location: 'המכללה האקדמית תל אביב-יפו',
    target_budget: 3200,
    target_threshold: 40,
    status: 'Qualified',
    description:
      'לפטופ 14 אינץ׳ קל משקל עם 16GB RAM ואחריות יבואן רשמי ל-3 שנים.',
    created_at: new Date().toISOString(),
    interested_count: 43,
    progress_percentage: 100,
    is_joined: false,
  },
  {
    id: -3,
    title: 'כרטיסיית ארוחות צהריים מוזלות סביב הקמפוס ביפו',
    category: 'מזון',
    location: 'אזור יפו והקמפוס, תל אביב-יפו',
    target_budget: 35,
    target_threshold: 80,
    status: 'Researching',
    description:
      'כרטיסייה של 10 ארוחות חמות ומאוזנות (כולל אופציות צמחוניות וטבעוניות) סמוך לקמפוס.',
    created_at: new Date().toISOString(),
    interested_count: 85,
    progress_percentage: 100,
    is_joined: false,
  },
  {
    id: -4,
    title: 'קורס הכנה מרוכז לראיונות עבודה בהייטק (אלגוריתמים ו-System Design)',
    category: 'קורסים',
    location: 'המכללה האקדמית תל אביב-יפו / אונליין',
    target_budget: 450,
    target_threshold: 30,
    status: 'Collecting Demand',
    description:
      'סדנה מעשית של 6 מפגשים עם מהנדסים בכירים וסימולציות ראיונות לקראת משרות סטודנט.',
    created_at: new Date().toISOString(),
    interested_count: 19,
    progress_percentage: 63.3,
    is_joined: false,
  },
];

export function LiveCampaignsSection() {
  const { isAuthenticated } = useAuth();

  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [usingFallback, setUsingFallback] = useState<boolean>(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [signupPromptCampaign, setSignupPromptCampaign] =
    useState<Campaign | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadLiveCampaigns = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await listCampaigns();
      if (res.items.length > 0) {
        setCampaigns(res.items.slice(0, 4));
        setUsingFallback(false);
      } else {
        setCampaigns(FALLBACK_PREVIEW_CAMPAIGNS);
        setUsingFallback(true);
      }
    } catch {
      setCampaigns(FALLBACK_PREVIEW_CAMPAIGNS);
      setUsingFallback(true);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    listCampaigns()
      .then((res) => {
        if (!active) return;
        if (res.items.length > 0) {
          setCampaigns(res.items.slice(0, 4));
          setUsingFallback(false);
        } else {
          setCampaigns(FALLBACK_PREVIEW_CAMPAIGNS);
          setUsingFallback(true);
        }
      })
      .catch(() => {
        if (!active) return;
        setCampaigns(FALLBACK_PREVIEW_CAMPAIGNS);
        setUsingFallback(true);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  const handleExpressInterest = async (
    campaign: Campaign,
    event: MouseEvent<HTMLButtonElement>,
  ) => {
    fireConfettiFromElement(event.currentTarget);

    if (!isAuthenticated) {
      setSignupPromptCampaign(campaign);
      return;
    }

    if (usingFallback || campaign.id < 0) {
      setFeedback('השרת מתעורר כרגע — לחצו על "לכל הקמפיינים הפעילים" להשלמת ההצטרפות.');
      return;
    }

    if (campaign.is_joined) return;

    setBusyId(campaign.id);
    setFeedback(null);
    try {
      const updated = await joinCampaign(campaign.id);
      setCampaigns((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item)),
      );
      setFeedback(`+1 נרשם בהצלחה ב"${updated.title}" (ללא התחייבות לרכישה).`);
    } catch (err) {
      setFeedback(
        err instanceof Error ? err.message : 'לא ניתן היה להצטרף לקמפיין כרגע',
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section
      id="live-campaigns"
      className="scroll-mt-20 border-b-2 border-[#111111] bg-[#F3EFE6] py-16 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div className="max-w-2xl space-y-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-block rounded-lg border-2 border-[#111111] bg-[#C8FF00] px-3 py-1 text-xs font-extrabold text-[#111111]">
                  קמפיינים חיים מהקמפוס
                </span>
                {usingFallback && !isLoading && (
                  <button
                    type="button"
                    onClick={() => void loadLiveCampaigns()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#111111]/30 bg-white px-2.5 py-1 text-xs font-semibold text-[#111111]/75 hover:bg-[#FBF9F5] cursor-pointer"
                  >
                    <RefreshCw className="h-3 w-3" />
                    <span>תצוגה מקדימה (השרת מתעורר)</span>
                  </button>
                )}
              </div>
              <h2 className="font-display text-3xl font-black leading-tight text-[#111111] sm:text-4xl lg:text-5xl">
                הצטרפו לקמפיינים שמתחממים עכשיו
              </h2>
              <p className="text-base leading-relaxed text-[#111111]/75 sm:text-lg">
                כל הבעת עניין מגדילה את כוח המיקוח של הקבוצה. לחצו{' '}
                <strong className="font-extrabold text-[#111111]">
                  +1 הבע עניין
                </strong>{' '}
                והצטרפו בלי שום התחייבות.
              </p>
            </div>

            <Link
              id="landing-all-campaigns-link"
              to="/campaigns"
              className="ed-btn-ink inline-flex items-center gap-2 self-start rounded-full px-6 py-3 text-sm font-extrabold sm:self-auto"
            >
              <span>לכל הקמפיינים הפעילים</span>
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </div>
        </Reveal>

        {feedback && (
          <div
            role="status"
            className="mt-6 flex items-center justify-between gap-3 rounded-2xl border-2 border-[#111111] bg-[#C8FF00] px-4 py-3 text-sm font-extrabold text-[#111111] shadow-[4px_4px_0_#111111]"
          >
            <span className="inline-flex items-center gap-2">
              <Sparkles className="h-4 w-4 shrink-0" />
              {feedback}
            </span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              aria-label="סגור הודעה"
              className="rounded-lg p-1 hover:bg-[#111111]/10 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Campaigns Grid */}
        {isLoading ? (
          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
            {[1, 2, 3, 4].map((skeleton) => (
              <div
                key={skeleton}
                className="ed-card h-64 animate-pulse bg-white/80 p-6"
              />
            ))}
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
            {campaigns.map((campaign, idx) => {
              const statusMeta = CAMPAIGN_STATUS_META[campaign.status];
              const pct = Math.min(100, Math.max(0, Math.round(campaign.progress_percentage)));
              const isBusy = busyId === campaign.id;

              return (
                <Reveal key={campaign.id} delayMs={idx * 75}>
                  <article
                    id={`landing-campaign-${campaign.id}`}
                    className="ed-card ed-card-hover flex h-full flex-col justify-between bg-white p-6"
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-lg border-2 border-[#111111] bg-[#FBF9F5] px-2.5 py-0.5 text-xs font-extrabold text-[#111111]">
                          <Tag className="h-3.5 w-3.5" />
                          {campaign.category}
                        </span>
                        <span
                          className={`inline-flex items-center rounded-full border-2 border-[#111111] px-3 py-0.5 text-xs font-extrabold ${
                            campaign.status === 'Qualified'
                              ? 'bg-[#C8FF00] text-[#111111]'
                              : campaign.status === 'Researching'
                                ? 'bg-[#2563EB] text-white'
                                : 'bg-[#F3EFE6] text-[#111111]'
                          }`}
                        >
                          {statusMeta.labelHe}
                        </span>
                      </div>

                      <h3 className="mt-4 font-display text-xl font-black leading-snug text-[#111111]">
                        {campaign.title}
                      </h3>

                      {campaign.description && (
                        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[#111111]/70">
                          {campaign.description}
                        </p>
                      )}

                      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-semibold text-[#111111]/80">
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="h-4 w-4 text-[#FF5A5F]" />
                          {campaign.location}
                        </span>
                        <span className="inline-flex items-center gap-1.5 font-extrabold text-[#111111]">
                          <Wallet className="h-4 w-4 text-[#2563EB]" />
                          יעד עד ₪{campaign.target_budget.toLocaleString('he-IL')}
                        </span>
                      </div>

                      {/* Editorial Progress Bar */}
                      <div className="mt-5 space-y-2 border-t-2 border-[#111111]/10 pt-4">
                        <div className="flex items-baseline justify-between text-sm">
                          <span className="font-extrabold text-[#111111]">
                            {campaign.interested_count.toLocaleString('he-IL')}{' '}
                            <span className="font-medium text-[#111111]/65">
                              מתוך {campaign.target_threshold.toLocaleString('he-IL')} סטודנטים
                            </span>
                          </span>
                          <span className="font-display text-xs font-black text-[#2563EB]">
                            {pct}%
                          </span>
                        </div>
                        <div className="h-3 w-full overflow-hidden rounded-full border-2 border-[#111111] bg-[#F3EFE6]">
                          <div
                            className={`h-full transition-all duration-500 ${
                              campaign.status === 'Qualified'
                                ? 'bg-[#C8FF00]'
                                : campaign.status === 'Researching'
                                  ? 'bg-[#2563EB]'
                                  : 'bg-[#111111]'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    {/* +1 Express Interest Action */}
                    <div className="mt-6 flex items-center justify-between gap-3">
                      {campaign.is_joined ? (
                        <div className="inline-flex flex-1 items-center justify-center gap-2 rounded-full border-2 border-[#111111] bg-emerald-100 px-4 py-2.5 text-sm font-extrabold text-emerald-950">
                          <Check className="h-4 w-4" strokeWidth={3} />
                          <span>הצטרפת לקמפיין</span>
                        </div>
                      ) : (
                        <button
                          id={`landing-join-btn-${campaign.id}`}
                          type="button"
                          disabled={isBusy}
                          onClick={(e) => void handleExpressInterest(campaign, e)}
                          className="ed-btn-primary inline-flex flex-1 items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-extrabold disabled:opacity-60 cursor-pointer"
                        >
                          {isBusy ? (
                            <>
                              <Loader2 className="h-4 w-4 animate-spin" />
                              <span>שומר...</span>
                            </>
                          ) : (
                            <span>+1 הבע עניין</span>
                          )}
                        </button>
                      )}
                    </div>
                  </article>
                </Reveal>
              );
            })}
          </div>
        )}
      </div>

      {/* Quick Sign-up Prompt Modal for Guests */}
      {signupPromptCampaign && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="quick-signup-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#111111]/60 p-4 backdrop-blur-[2px]"
        >
          <div className="ed-card w-full max-w-md bg-[#FBF9F5] p-6 sm:p-7">
            <div className="flex items-start justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-lg border-2 border-[#111111] bg-[#C8FF00] px-2.5 py-1 text-xs font-extrabold text-[#111111]">
                <Sparkles className="h-3.5 w-3.5" />
                <span>+1 כוח קנייה בדרך!</span>
              </span>
              <button
                type="button"
                onClick={() => setSignupPromptCampaign(null)}
                aria-label="סגור חלון"
                className="rounded-lg border-2 border-[#111111] bg-white p-1 text-[#111111] hover:bg-[#F3EFE6] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <h3
              id="quick-signup-title"
              className="mt-4 font-display text-2xl font-black text-[#111111]"
            >
              רוצים שהקול שלכם ייספר?
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#111111]/80">
              כדי להצטרף לקמפיין <strong>{signupPromptCampaign.title}</strong>{' '}
              ולקבל עדכון כשההצעה הקבוצתית מוכנה, פתחו חשבון סטודנט בחינם תוך 20
              שניות. <strong>ללא כרטיס אשראי וללא התחייבות לרכישה.</strong>
            </p>

            <div className="mt-6 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <Link
                id="modal-quick-register-btn"
                to="/register"
                state={{ from: '/campaigns' }}
                className="ed-btn-primary rounded-full px-5 py-2.5 text-center text-sm font-extrabold"
              >
                הצטרפו חינם
              </Link>
              <Link
                id="modal-quick-login-btn"
                to="/login"
                state={{ from: '/campaigns' }}
                className="ed-btn-outline rounded-full px-5 py-2.5 text-center text-sm font-bold"
              >
                כבר יש לי חשבון
              </Link>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

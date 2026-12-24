import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import {
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Gift,
  Home,
  Loader2,
  MapPin,
  Megaphone,
  Pin,
  PlusCircle,
  QrCode,
  Search,
  ShoppingBag,
  Store,
  Ticket,
  Users,
  Wallet,
} from 'lucide-react';
import { joinCampaign, leaveCampaign, listCampaigns } from '../api/campaigns';
import {
  claimBenefit,
  listAnnouncements,
  listBenefits,
  listEvents,
  listMyRedemptions,
} from '../api/portal';
import { NonBindingNotice } from '../components/common/NonBindingNotice';
import { ProgressBar } from '../components/common/ProgressBar';
import { StatusBadge } from '../components/common/StatusBadge';
import {
  PortalLayout,
  type SidebarNavItem,
} from '../components/layout/PortalLayout';
import { DigitalVoucherModal } from '../components/portal/DigitalVoucherModal';
import { useAuth } from '../context/authContextStore';
import type {
  Announcement,
  Benefit,
  Campaign,
  CampusEvent,
  VoucherRedemption,
} from '../types';

type PortalTab =
  | 'home'
  | 'benefits'
  | 'orders'
  | 'campaigns'
  | 'announcements'
  | 'events';

export function StudentPortalPage() {
  const { student, isAuthenticated, isLoading: authLoading } = useAuth();

  const [activeTab, setActiveTab] = useState<PortalTab>('home');
  const [searchQuery, setSearchQuery] = useState('');

  const [benefits, setBenefits] = useState<Benefit[]>([]);
  const [redemptions, setRedemptions] = useState<VoucherRedemption[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [events, setEvents] = useState<CampusEvent[]>([]);

  const [isLoadingData, setIsLoadingData] = useState(true);
  const [claimingBenefitId, setClaimingBenefitId] = useState<number | null>(null);
  const [busyCampaignId, setBusyCampaignId] = useState<number | null>(null);
  const [activeVoucherModal, setActiveVoucherModal] =
    useState<VoucherRedemption | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const campus = student?.campus_info;
  const primaryColor = campus?.primary_color || '#6C3DFF';
  const secondaryColor = campus?.secondary_color || '#A855F7';

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 4000);
  }, []);

  useEffect(() => {
    if (!isAuthenticated || !student) return;
    let active = true;
    const campusId = student.campus_id ?? undefined;

    Promise.all([
      listBenefits(campusId),
      listMyRedemptions(),
      listCampaigns(),
      listAnnouncements(campusId),
      listEvents(campusId),
    ])
      .then(([ben, red, camp, ann, ev]) => {
        if (!active) return;
        setBenefits(ben);
        setRedemptions(red);
        setCampaigns(camp.items);
        setAnnouncements(ann);
        setEvents(ev);
      })
      .catch(() => {
        if (!active) return;
      })
      .finally(() => {
        if (active) setIsLoadingData(false);
      });

    return () => {
      active = false;
    };
  }, [isAuthenticated, student]);

  const query = searchQuery.trim().toLowerCase();

  const filteredBenefits = useMemo(() => {
    if (!query) return benefits;
    return benefits.filter(
      (b) =>
        b.title.toLowerCase().includes(query) ||
        b.merchant_name.toLowerCase().includes(query) ||
        b.description.toLowerCase().includes(query),
    );
  }, [benefits, query]);

  const filteredCampaigns = useMemo(() => {
    if (!query) return campaigns;
    return campaigns.filter(
      (c) =>
        c.title.toLowerCase().includes(query) ||
        c.category.toLowerCase().includes(query) ||
        c.location.toLowerCase().includes(query),
    );
  }, [campaigns, query]);

  const filteredAnnouncements = useMemo(() => {
    if (!query) return announcements;
    return announcements.filter(
      (a) =>
        a.title.toLowerCase().includes(query) ||
        a.body.toLowerCase().includes(query) ||
        a.tag.toLowerCase().includes(query),
    );
  }, [announcements, query]);

  const filteredEvents = useMemo(() => {
    if (!query) return events;
    return events.filter(
      (e) =>
        e.title.toLowerCase().includes(query) ||
        e.location.toLowerCase().includes(query),
    );
  }, [events, query]);

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8F6F3] text-slate-500">
        <Loader2 className="ml-2 h-5 w-5 animate-spin text-[#6C3DFF]" />
        <span>טוען את הפורטל...</span>
      </div>
    );
  }

  if (!isAuthenticated || !student) {
    return <Navigate to="/login" state={{ from: '/portal' }} replace />;
  }

  const activeVouchersCount = redemptions.filter((r) => r.status === 'active').length;

  const navItems: SidebarNavItem[] = [
    { id: 'home', label: 'דף הבית', icon: <Home className="h-4 w-4" /> },
    {
      id: 'benefits',
      label: 'הטבות',
      badge: benefits.length,
      icon: <Gift className="h-4 w-4" />,
    },
    {
      id: 'orders',
      label: 'ההזמנות שלי (QR)',
      badge: activeVouchersCount,
      icon: <QrCode className="h-4 w-4" />,
    },
    {
      id: 'campaigns',
      label: 'רכישות קבוצתיות',
      badge: campaigns.length,
      icon: <ShoppingBag className="h-4 w-4" />,
    },
    {
      id: 'announcements',
      label: 'לוח הודעות האגודה',
      badge: announcements.length,
      icon: <Megaphone className="h-4 w-4" />,
    },
    {
      id: 'events',
      label: 'אירועים ועדכונים',
      badge: events.length,
      icon: <Calendar className="h-4 w-4" />,
    },
  ];

  const handleClaimBenefit = async (benefit: Benefit) => {
    setClaimingBenefitId(benefit.id);
    try {
      const voucher = await claimBenefit(benefit.id);
      setRedemptions((prev) => [voucher, ...prev]);
      setActiveVoucherModal(voucher);
      showToast(`שובר דיגיטלי ${voucher.order_code} הופק בהצלחה!`);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'לא ניתן היה להפיק את השובר כרגע',
      );
    } finally {
      setClaimingBenefitId(null);
    }
  };

  const handleToggleCampaign = async (campaign: Campaign) => {
    setBusyCampaignId(campaign.id);
    try {
      const updated = campaign.is_joined
        ? await leaveCampaign(campaign.id)
        : await joinCampaign(campaign.id);
      setCampaigns((prev) =>
        prev.map((c) => (c.id === updated.id ? updated : c)),
      );
      showToast(
        updated.is_joined
          ? `הצטרפת לקמפיין "${updated.title}" (ללא התחייבות)`
          : 'הבעת העניין הוסרה מהקמפיין',
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'שגיאה בעדכון הקמפיין',
      );
    } finally {
      setBusyCampaignId(null);
    }
  };

  const renderBenefitCard = (benefit: Benefit) => {
    const isClaiming = claimingBenefitId === benefit.id;
    return (
      <article
        key={benefit.id}
        id={`benefit-card-${benefit.id}`}
        className="sp-card flex flex-col justify-between overflow-hidden"
      >
        <div>
          <div className="relative h-40 overflow-hidden bg-[#EDE7FF]">
            {benefit.image_url ? (
              <img
                src={benefit.image_url}
                alt={benefit.title}
                className="h-full w-full object-cover"
              />
            ) : (
              <div
                className="flex h-full w-full items-center justify-center text-white"
                style={{
                  background: `linear-gradient(135deg, ${primaryColor}, ${secondaryColor})`,
                }}
              >
                <Gift className="h-10 w-10 opacity-85" />
              </div>
            )}
            <span className="absolute right-3 top-3 rounded-full bg-white/95 px-3 py-1 text-xs font-extrabold text-[#6C3DFF] shadow-xs">
              {benefit.discount_label}
            </span>
            {benefit.campus_id === null && (
              <span className="absolute left-3 top-3 rounded-full bg-[#0F0F17]/75 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-xs">
                ארצי
              </span>
            )}
          </div>

          <div className="p-5">
            <p className="inline-flex items-center gap-1 text-xs font-bold text-[#6C3DFF]">
              <Store className="h-3.5 w-3.5" />
              <span>{benefit.merchant_name}</span>
            </p>
            <h3 className="mt-1.5 text-base font-extrabold leading-snug text-[#0F0F17]">
              {benefit.title}
            </h3>
            <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600">
              {benefit.description}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-[#EAE6DF] px-5 py-4">
          <div className="flex items-baseline gap-2">
            <span className="text-xl font-black text-[#0F0F17]">
              {benefit.price === 0 ? 'חינם' : `₪${benefit.price}`}
            </span>
            {benefit.original_price > benefit.price && (
              <span className="text-xs font-semibold text-slate-400 line-through">
                ₪{benefit.original_price}
              </span>
            )}
          </div>
          <button
            id={`claim-benefit-btn-${benefit.id}`}
            type="button"
            disabled={isClaiming}
            onClick={() => void handleClaimBenefit(benefit)}
            className="sp-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs disabled:opacity-60 cursor-pointer"
          >
            {isClaiming ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Ticket className="h-3.5 w-3.5" />
            )}
            <span>ממש הטבה / הזמן עכשיו</span>
          </button>
        </div>
      </article>
    );
  };

  const renderCampaignCard = (campaign: Campaign) => {
    const isBusy = busyCampaignId === campaign.id;
    return (
      <article
        key={campaign.id}
        id={`portal-campaign-${campaign.id}`}
        className="sp-card flex flex-col justify-between p-5"
      >
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="rounded-full bg-[#EDE7FF] px-3 py-1 text-xs font-extrabold text-[#6C3DFF]">
              {campaign.category}
            </span>
            <StatusBadge status={campaign.status} />
          </div>

          <h3 className="mt-3 text-base font-extrabold leading-snug text-[#0F0F17]">
            {campaign.title}
          </h3>

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-semibold text-slate-600">
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5 text-slate-400" />
              {campaign.location}
            </span>
            <span className="inline-flex items-center gap-1 font-bold text-[#0F0F17]">
              <Wallet className="h-3.5 w-3.5 text-[#6C3DFF]" />
              יעד עד ₪{campaign.target_budget.toLocaleString('he-IL')}
            </span>
          </div>

          <div className="mt-4 border-t border-[#EAE6DF] pt-3.5">
            <ProgressBar
              current={campaign.interested_count}
              target={campaign.target_threshold}
              percentage={campaign.progress_percentage}
              status={campaign.status}
            />
          </div>
        </div>

        <button
          id={`portal-campaign-btn-${campaign.id}`}
          type="button"
          disabled={isBusy}
          onClick={() => void handleToggleCampaign(campaign)}
          className={`mt-4 flex w-full items-center justify-center gap-1.5 rounded-2xl px-4 py-2.5 text-xs font-extrabold transition-all cursor-pointer ${
            campaign.is_joined
              ? 'border border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
              : 'sp-btn-primary'
          }`}
        >
          {isBusy ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : campaign.is_joined ? (
            <>
              <Check className="h-3.5 w-3.5" />
              <span>הצטרפת (לחצו לביטול עניין)</span>
            </>
          ) : (
            <span>הבע עניין / הצטרף לקמפיין</span>
          )}
        </button>
      </article>
    );
  };

  return (
    <PortalLayout
      workspaceLabel="פורטל הסטודנט"
      navItems={navItems}
      activeNavId={activeTab}
      onSelectNav={(id) => setActiveTab(id as PortalTab)}
      topBarContent={
        <div className="flex items-center justify-between gap-3">
          <div className="relative max-w-md flex-1">
            <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="portal-search-input"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="חיפוש הטבות, רכישות קבוצתיות, הודעות ואירועים..."
              className="sp-input pr-10 text-sm"
            />
          </div>
          <Link
            to="/submit"
            className="sp-btn-primary hidden items-center gap-1.5 px-4 py-2.5 text-xs sm:inline-flex"
          >
            <PlusCircle className="h-4 w-4" />
            <span>פתיחת קמפיין חדש</span>
          </Link>
        </div>
      }
    >
      <div className="space-y-7">
        {/* Toast feedback */}
        {toast && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-2xl border border-[#DDD6FE] bg-[#EDE7FF] px-4 py-3 text-sm font-bold text-[#6C3DFF]"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{toast}</span>
          </div>
        )}

        {/* Dynamic Diagonal Multi-Campus Hero Banner (shown on Home) */}
        {activeTab === 'home' && (
          <section
            id="campus-hero-banner"
            className="relative overflow-hidden rounded-3xl border border-[#EAE6DF] p-7 text-white shadow-lg sm:p-9"
            style={{
              backgroundImage: campus?.banner_image_url
                ? `linear-gradient(125deg, ${primaryColor}EE 0%, ${secondaryColor}D9 62%, ${primaryColor}99 100%), url(${campus.banner_image_url})`
                : `linear-gradient(125deg, ${primaryColor} 0%, ${secondaryColor} 100%)`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }}
          >
            <div className="relative z-10 max-w-2xl space-y-3">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3.5 py-1 text-xs font-extrabold backdrop-blur-sm">
                <span>{student.campus}</span>
              </span>
              <h1 className="text-2xl font-black leading-tight sm:text-4xl">
                {campus?.banner_title || `שלום ${student.full_name}!`}
              </h1>
              <p className="text-sm leading-relaxed text-white/90 sm:text-base">
                {campus?.banner_subtitle ||
                  'כל ההטבות, הרכישות הקבוצתיות ועדכוני האגודה בקמפוס שלך.'}
              </p>
              <div className="flex flex-wrap items-center gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('benefits')}
                  className="rounded-xl bg-white px-4 py-2.5 text-xs font-extrabold shadow-sm transition-transform hover:-translate-y-0.5 cursor-pointer"
                  style={{ color: primaryColor }}
                >
                  לכל ההטבות והשוברים
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('orders')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white/20 px-4 py-2.5 text-xs font-extrabold text-white backdrop-blur-sm transition-colors hover:bg-white/30 cursor-pointer"
                >
                  <QrCode className="h-4 w-4" />
                  <span>ההזמנות שלי ({activeVouchersCount})</span>
                </button>
              </div>
            </div>
          </section>
        )}

        {/* 4 Quick Category Cards on Home */}
        {activeTab === 'home' && (
          <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[
              {
                tab: 'benefits' as PortalTab,
                title: 'הטבות ושוברי QR',
                count: `${benefits.length} זמינות`,
                icon: <Gift className="h-5 w-5" />,
              },
              {
                tab: 'orders' as PortalTab,
                title: 'ההזמנות שלי',
                count: `${activeVouchersCount} בתוקף`,
                icon: <QrCode className="h-5 w-5" />,
              },
              {
                tab: 'campaigns' as PortalTab,
                title: 'רכישות קבוצתיות',
                count: `${campaigns.length} פעילים`,
                icon: <Users className="h-5 w-5" />,
              },
              {
                tab: 'announcements' as PortalTab,
                title: 'לוח הודעות האגודה',
                count: `${announcements.length} עדכונים`,
                icon: <Megaphone className="h-5 w-5" />,
              },
            ].map((card) => (
              <button
                key={card.tab}
                type="button"
                onClick={() => setActiveTab(card.tab)}
                className="sp-card flex items-center gap-3.5 p-4 text-right cursor-pointer"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#EDE7FF] text-[#6C3DFF]">
                  {card.icon}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-extrabold text-[#0F0F17]">
                    {card.title}
                  </p>
                  <p className="text-xs font-semibold text-slate-500">
                    {card.count}
                  </p>
                </div>
              </button>
            ))}
          </section>
        )}

        {isLoadingData ? (
          <div className="flex items-center justify-center rounded-3xl border border-[#EAE6DF] bg-white py-16 text-slate-500">
            <Loader2 className="ml-2 h-5 w-5 animate-spin text-[#6C3DFF]" />
            <span>טוען נתונים מהקמפוס...</span>
          </div>
        ) : (
          <>
            {/* HOME OVERVIEW: Benefits + Notice Board + Group Purchases */}
            {activeTab === 'home' && (
              <div className="space-y-8">
                {/* Claimable Benefits */}
                <section className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-xl font-black text-[#0F0F17]">
                      הטבות חמות למימוש מיידי (QR)
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('benefits')}
                      className="text-xs font-extrabold text-[#6C3DFF] hover:underline cursor-pointer"
                    >
                      הצג הכל
                    </button>
                  </div>
                  <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {filteredBenefits.slice(0, 3).map(renderBenefitCard)}
                  </div>
                </section>

                {/* Union Notice Board */}
                <section className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-xl font-black text-[#0F0F17]">
                      לוח הודעות אגודת הסטודנטים
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('announcements')}
                      className="text-xs font-extrabold text-[#6C3DFF] hover:underline cursor-pointer"
                    >
                      כל ההודעות
                    </button>
                  </div>
                  <div className="grid gap-4 md:grid-cols-2">
                    {filteredAnnouncements.slice(0, 4).map((ann) => (
                      <article
                        key={ann.id}
                        className="sp-card flex flex-col justify-between p-5"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="rounded-full bg-[#EDE7FF] px-3 py-0.5 text-xs font-extrabold text-[#6C3DFF]">
                              {ann.tag}
                            </span>
                            {ann.pinned && (
                              <span className="inline-flex items-center gap-1 text-xs font-bold text-[#6C3DFF]">
                                <Pin className="h-3.5 w-3.5" />
                                <span>נעוץ</span>
                              </span>
                            )}
                          </div>
                          <h3 className="mt-3 text-base font-extrabold text-[#0F0F17]">
                            {ann.title}
                          </h3>
                          <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                            {ann.body}
                          </p>
                        </div>
                      </article>
                    ))}
                  </div>
                </section>

                {/* Group Purchases Preview */}
                <section className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-xl font-black text-[#0F0F17]">
                      רכישות קבוצתיות פעילות
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('campaigns')}
                      className="text-xs font-extrabold text-[#6C3DFF] hover:underline cursor-pointer"
                    >
                      לכל הקמפיינים
                    </button>
                  </div>
                  <NonBindingNotice compact />
                  <div className="grid gap-5 md:grid-cols-2">
                    {filteredCampaigns.slice(0, 2).map(renderCampaignCard)}
                  </div>
                </section>
              </div>
            )}

            {/* BENEFITS TAB */}
            {activeTab === 'benefits' && (
              <section className="space-y-5">
                <div>
                  <h1 className="text-2xl font-black text-[#0F0F17]">
                    הטבות סטודנטים ושוברי QR
                  </h1>
                  <p className="mt-1 text-sm text-slate-600">
                    מזמינים הטבה בקליק ומקבלים כרטיס דיגיטלי אישי למימוש מיידי
                    בקופה.
                  </p>
                </div>
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredBenefits.map(renderBenefitCard)}
                </div>
              </section>
            )}

            {/* MY ORDERS / QR VOUCHERS TAB */}
            {activeTab === 'orders' && (
              <section className="space-y-5">
                <div>
                  <h1 className="text-2xl font-black text-[#0F0F17]">
                    ההזמנות שלי — שוברי QR דיגיטליים
                  </h1>
                  <p className="mt-1 text-sm text-slate-600">
                    כל השוברים שהפקת שמורים כאן וזמינים להצגה וסריקה בכל רגע.
                  </p>
                </div>

                {redemptions.length === 0 ? (
                  <div className="sp-card p-10 text-center">
                    <QrCode className="mx-auto h-10 w-10 text-[#6C3DFF]" />
                    <p className="mt-3 text-base font-extrabold text-[#0F0F17]">
                      עדיין אין לך שוברים פעילים
                    </p>
                    <p className="mt-1 text-sm text-slate-500">
                      בחרו הטבה מהרשימה כדי להפיק את כרטיס ה-QR הראשון שלכם.
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveTab('benefits')}
                      className="sp-btn-primary mt-5 px-5 py-2.5 text-sm cursor-pointer"
                    >
                      לצפייה בהטבות הזמינות
                    </button>
                  </div>
                ) : (
                  <div className="grid gap-5 md:grid-cols-2">
                    {redemptions.map((v) => {
                      const isActive = v.status === 'active';
                      return (
                        <article
                          key={v.id}
                          id={`my-voucher-card-${v.id}`}
                          className="sp-card flex items-center justify-between gap-4 p-5"
                        >
                          <div className="min-w-0 space-y-2">
                            <div className="flex flex-wrap items-center gap-2">
                              {isActive ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-extrabold text-emerald-700">
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  <span>בתוקף למימוש</span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-extrabold text-slate-600">
                                  <Clock className="h-3.5 w-3.5" />
                                  <span>מומש</span>
                                </span>
                              )}
                              <span
                                dir="ltr"
                                className="rounded-lg bg-[#F8F6F3] px-2 py-0.5 font-mono text-xs font-black text-[#0F0F17]"
                              >
                                {v.order_code}
                              </span>
                            </div>

                            <h3 className="truncate text-base font-extrabold text-[#0F0F17]">
                              {v.benefit_title}
                            </h3>
                            <p className="text-xs font-semibold text-slate-500">
                              {v.merchant_name} • {v.discount_label}
                            </p>

                            <button
                              id={`open-voucher-btn-${v.id}`}
                              type="button"
                              onClick={() => setActiveVoucherModal(v)}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-[#EDE7FF] px-3.5 py-2 text-xs font-extrabold text-[#6C3DFF] transition-colors hover:bg-[#6C3DFF] hover:text-white cursor-pointer"
                            >
                              <QrCode className="h-3.5 w-3.5" />
                              <span>הצג כרטיס QR</span>
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => setActiveVoucherModal(v)}
                            aria-label={`הגדל קוד QR עבור ${v.benefit_title}`}
                            className={`shrink-0 rounded-2xl border border-[#EAE6DF] bg-[#F8F6F3] p-2.5 transition-transform hover:scale-105 cursor-pointer ${
                              !isActive ? 'opacity-45 grayscale' : ''
                            }`}
                          >
                            <QRCodeSVG
                              value={v.qr_token}
                              size={74}
                              bgColor="#F8F6F3"
                              fgColor="#0F0F17"
                            />
                          </button>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {/* GROUP PURCHASES TAB */}
            {activeTab === 'campaigns' && (
              <section className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h1 className="text-2xl font-black text-[#0F0F17]">
                      רכישות קבוצתיות פעילות
                    </h1>
                    <p className="mt-1 text-sm text-slate-600">
                      הצטרפו לקמפיינים קיימים בקליק או פתחו בקשת ביקוש חדשה.
                    </p>
                  </div>
                  <Link
                    to="/submit"
                    className="sp-btn-primary inline-flex items-center gap-1.5 px-4 py-2.5 text-xs"
                  >
                    <PlusCircle className="h-4 w-4" />
                    <span>בקשת ביקוש חדשה</span>
                  </Link>
                </div>
                <NonBindingNotice compact />
                <div className="grid gap-5 md:grid-cols-2">
                  {filteredCampaigns.map(renderCampaignCard)}
                </div>
              </section>
            )}

            {/* UNION NOTICE BOARD TAB */}
            {activeTab === 'announcements' && (
              <section className="space-y-5">
                <div>
                  <h1 className="text-2xl font-black text-[#0F0F17]">
                    לוח הודעות אגודת הסטודנטים
                  </h1>
                  <p className="mt-1 text-sm text-slate-600">
                    עדכונים שוטפים, מלגות ושירותים בקמפוס {student.campus}.
                  </p>
                </div>
                <div className="space-y-4">
                  {filteredAnnouncements.map((ann) => (
                    <article key={ann.id} className="sp-card overflow-hidden p-6">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="rounded-full bg-[#EDE7FF] px-3 py-1 text-xs font-extrabold text-[#6C3DFF]">
                          {ann.tag}
                        </span>
                        {ann.pinned && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-800">
                            <Pin className="h-3.5 w-3.5" />
                            <span>הודעה נעוצה</span>
                          </span>
                        )}
                      </div>
                      <h3 className="mt-3 text-lg font-extrabold text-[#0F0F17]">
                        {ann.title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-slate-600">
                        {ann.body}
                      </p>
                      {ann.image_url && (
                        <img
                          src={ann.image_url}
                          alt={ann.title}
                          className="mt-4 max-h-64 w-full rounded-2xl object-cover"
                        />
                      )}
                    </article>
                  ))}
                </div>
              </section>
            )}

            {/* EVENTS TAB */}
            {activeTab === 'events' && (
              <section className="space-y-5">
                <div>
                  <h1 className="text-2xl font-black text-[#0F0F17]">
                    אירועים ועדכונים בקמפוס
                  </h1>
                  <p className="mt-1 text-sm text-slate-600">
                    כל הפעילויות, הירידים והערבים החברתיים של האגודה.
                  </p>
                </div>
                <div className="grid gap-5 md:grid-cols-2">
                  {filteredEvents.map((ev) => (
                    <article
                      key={ev.id}
                      className="sp-card overflow-hidden"
                    >
                      {ev.image_url && (
                        <img
                          src={ev.image_url}
                          alt={ev.title}
                          className="h-44 w-full object-cover"
                        />
                      )}
                      <div className="p-5">
                        <p className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#6C3DFF]">
                          <Calendar className="h-3.5 w-3.5" />
                          <span>{ev.date_text}</span>
                        </p>
                        <h3 className="mt-2 text-lg font-extrabold text-[#0F0F17]">
                          {ev.title}
                        </h3>
                        <p className="mt-1.5 inline-flex items-center gap-1.5 text-sm text-slate-600">
                          <MapPin className="h-4 w-4 text-slate-400" />
                          <span>{ev.location}</span>
                        </p>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </div>

      {activeVoucherModal && (
        <DigitalVoucherModal
          voucher={activeVoucherModal}
          primaryColor={primaryColor}
          secondaryColor={secondaryColor}
          onClose={() => setActiveVoucherModal(null)}
        />
      )}
    </PortalLayout>
  );
}

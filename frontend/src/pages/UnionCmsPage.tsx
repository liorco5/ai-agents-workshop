import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  BarChart3,
  Calendar,
  Download,
  Edit3,
  Gift,
  Home,
  Image as ImageIcon,
  Megaphone,
  PauseCircle,
  Pin,
  PinOff,
  PlayCircle,
  Plus,
  QrCode,
  Save,
  Shield,
  ShoppingBag,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { listCampaigns } from '../api/campaigns';
import { resolveMediaUrl } from '../api/client';
import {
  createAnnouncement,
  createBenefit,
  createEvent,
  deleteAnnouncement,
  deleteBenefit,
  deleteEvent,
  downloadCsvExport,
  fetchUnionStats,
  getCampus,
  listAnnouncements,
  listBenefits,
  listCampuses,
  listEvents,
  listRedemptions,
  updateAnnouncement,
  updateBenefit,
  updateCampus,
  updateEvent,
  verifyVoucher,
} from '../api/portal';
import { ConfirmModal } from '../components/common/ConfirmModal';
import { ImageUploader } from '../components/common/ImageUploader';
import { ProgressBar } from '../components/common/ProgressBar';
import { CardGridSkeleton, EmptyState } from '../components/common/Skeleton';
import { StatusBadge } from '../components/common/StatusBadge';
import {
  PortalLayout,
  type SidebarNavItem,
} from '../components/layout/PortalLayout';
import { SuperAdminCampusRibbon } from '../components/layout/SuperAdminCampusRibbon';
import { VoucherStatusBadge } from '../components/portal/DigitalVoucherModal';
import { QrCameraScanner } from '../components/portal/QrCameraScanner';
import { useAuth } from '../context/authContextStore';
import { useToast } from '../context/toastStore';
import type {
  Announcement,
  Benefit,
  Campaign,
  Campus,
  CampusEvent,
  UnionStats,
  VoucherRedemption,
  VoucherVerifyResponse,
} from '../types';

type UnionSection =
  | 'overview'
  | 'announcements'
  | 'banner'
  | 'benefits'
  | 'events'
  | 'campaigns'
  | 'verify';

const VALID_SECTIONS = new Set<UnionSection>([
  'overview',
  'announcements',
  'banner',
  'benefits',
  'events',
  'campaigns',
  'verify',
]);

export function UnionCmsPage() {
  const { student, refreshProfile } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const { section } = useParams<{ section?: string }>();
  const [searchParams] = useSearchParams();

  const isSuperAdmin = student?.role === 'super_admin';
  const rawCampusParam = isSuperAdmin ? searchParams.get('campus_id') : null;
  const parsedCampusParam =
    rawCampusParam && /^\d+$/.test(rawCampusParam)
      ? Number(rawCampusParam)
      : null;

  const [inspectedCampus, setInspectedCampus] = useState<Campus | null>(null);
  const [fallbackCampusId, setFallbackCampusId] = useState<number | null>(null);

  const campusId: number | undefined = isSuperAdmin
    ? (parsedCampusParam ??
      student?.campus_id ??
      fallbackCampusId ??
      undefined)
    : (student?.campus_id ?? undefined);

  const activeTab: UnionSection =
    section && VALID_SECTIONS.has(section as UnionSection)
      ? (section as UnionSection)
      : 'overview';

  const setActiveTab = (next: UnionSection) => {
    const base = next === 'overview' ? '/union' : `/union/${next}`;
    if (isSuperAdmin && campusId) {
      navigate(`${base}?campus_id=${campusId}`);
    } else {
      navigate(base);
    }
  };

  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [events, setEvents] = useState<CampusEvent[]>([]);
  const [benefits, setBenefits] = useState<Benefit[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [redemptions, setRedemptions] = useState<VoucherRedemption[]>([]);
  const [unionStats, setUnionStats] = useState<UnionStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  // Confirm delete modal state
  const [confirmState, setConfirmState] = useState<{
    title: string;
    description: string;
    onConfirm: () => Promise<void>;
  } | null>(null);

  // Announcement Form (create / edit)
  const [editingAnnId, setEditingAnnId] = useState<number | null>(null);
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');
  const [annTag, setAnnTag] = useState('עדכון אגודה');
  const [annImageUrl, setAnnImageUrl] = useState('');
  const [annPinned, setAnnPinned] = useState(false);

  // Banner Editor (nullable drafts derive live campus values)
  const [bannerTitleDraft, setBannerTitleDraft] = useState<string | null>(null);
  const [bannerSubtitleDraft, setBannerSubtitleDraft] = useState<string | null>(null);
  const [bannerImageDraft, setBannerImageDraft] = useState<string | null>(null);

  // Event Form (create / edit)
  const [editingEventId, setEditingEventId] = useState<number | null>(null);
  const [evTitle, setEvTitle] = useState('');
  const [evDesc, setEvDesc] = useState('');
  const [evDateText, setEvDateText] = useState('');
  const [evLocation, setEvLocation] = useState('');
  const [evImageUrl, setEvImageUrl] = useState('');

  // Local Benefit Form (create / edit)
  const [editingBenefitId, setEditingBenefitId] = useState<number | null>(null);
  const [benTitle, setBenTitle] = useState('');
  const [benMerchant, setBenMerchant] = useState('');
  const [benCategory, setBenCategory] = useState('אוכל וקפה');
  const [benDiscount, setBenDiscount] = useState('');
  const [benPrice, setBenPrice] = useState('0');
  const [benOriginalPrice, setBenOriginalPrice] = useState('0');
  const [benMaxClaims, setBenMaxClaims] = useState('');
  const [benMaxPerUser, setBenMaxPerUser] = useState('1');
  const [benExpiresAt, setBenExpiresAt] = useState('');
  const [benDesc, setBenDesc] = useState('');
  const [benImageUrl, setBenImageUrl] = useState('');

  // QR Verify
  const [verifyCode, setVerifyCode] = useState('');
  const [verifyResult, setVerifyResult] = useState<VoucherVerifyResponse | null>(null);

  // Resolve target campus for super_admin if no campus_id is attached to account or URL
  useEffect(() => {
    if (!isSuperAdmin || parsedCampusParam || student?.campus_id) return;
    let active = true;
    listCampuses(true)
      .then((list) => {
        if (!active || list.length === 0) return;
        const firstActive = list.find((c) => c.is_active) ?? list[0];
        setFallbackCampusId(firstActive.id);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isSuperAdmin, parsedCampusParam, student?.campus_id]);

  // Fetch inspected campus metadata whenever super_admin switches target campus
  useEffect(() => {
    if (!isSuperAdmin || !campusId) return;
    let active = true;
    getCampus(campusId)
      .then((c) => {
        if (!active) return;
        setInspectedCampus(c);
        setBannerTitleDraft(null);
        setBannerSubtitleDraft(null);
        setBannerImageDraft(null);
        setVerifyResult(null);
      })
      .catch(() => {
        if (active) toast.error('הקמפוס המבוקש לא נמצא');
      });
    return () => {
      active = false;
    };
  }, [isSuperAdmin, campusId, toast]);

  const campus =
    isSuperAdmin && inspectedCampus && inspectedCampus.id === campusId
      ? inspectedCampus
      : (student?.campus_info ?? null);
  const primaryColor = campus?.primary_color || '#6C3DFF';
  const secondaryColor = campus?.secondary_color || '#A855F7';

  const bannerTitle = bannerTitleDraft ?? campus?.banner_title ?? '';
  const bannerSubtitle = bannerSubtitleDraft ?? campus?.banner_subtitle ?? '';
  const bannerImageUrl = bannerImageDraft ?? campus?.banner_image_url ?? '';

  useEffect(() => {
    if (!student || !campusId) return;
    let active = true;

    Promise.all([
      listAnnouncements(campusId),
      listEvents(campusId),
      listBenefits(campusId, true),
      listCampaigns(),
      listRedemptions({ campus_id: campusId }),
      fetchUnionStats(campusId),
    ])
      .then(([ann, ev, ben, camp, red, stats]) => {
        if (!active) return;
        setAnnouncements(ann);
        setEvents(ev);
        setBenefits(ben.filter((b) => b.campus_id === campusId));
        setCampaigns(camp.items);
        setRedemptions(red);
        setUnionStats(stats);
      })
      .catch(() => {
        if (active) toast.error('שגיאה בטעינת נתוני האגודה');
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [student, campusId, toast]);

  if (!student) return null;

  const navItems: SidebarNavItem[] = [
    { id: 'overview', label: 'סקירה כללית', icon: <BarChart3 className="h-4 w-4" /> },
    {
      id: 'announcements',
      label: 'לוח הודעות האגודה',
      badge: announcements.length,
      icon: <Megaphone className="h-4 w-4" />,
    },
    {
      id: 'banner',
      label: 'באנר ומיתוג קמפוס',
      icon: <ImageIcon className="h-4 w-4" />,
    },
    {
      id: 'benefits',
      label: 'הטבות מקומיות',
      badge: benefits.length,
      icon: <Gift className="h-4 w-4" />,
    },
    {
      id: 'events',
      label: 'אירועים',
      badge: events.length,
      icon: <Calendar className="h-4 w-4" />,
    },
    {
      id: 'campaigns',
      label: 'קמפיינים בקמפוס',
      badge: campaigns.length,
      icon: <ShoppingBag className="h-4 w-4" />,
    },
    {
      id: 'verify',
      label: 'אימות שוברי QR',
      badge: redemptions.filter((r) => r.status === 'active').length,
      icon: <QrCode className="h-4 w-4" />,
    },
  ];

  // --- Announcements CRUD ---
  const resetAnnForm = () => {
    setEditingAnnId(null);
    setAnnTitle('');
    setAnnBody('');
    setAnnTag('עדכון אגודה');
    setAnnImageUrl('');
    setAnnPinned(false);
  };

  const handleSubmitAnnouncement = async (e: FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      if (editingAnnId) {
        const updated = await updateAnnouncement(editingAnnId, {
          title: annTitle,
          body: annBody,
          tag: annTag,
          pinned: annPinned,
          image_url: annImageUrl || null,
        });
        setAnnouncements((prev) =>
          prev
            .map((a) => (a.id === updated.id ? updated : a))
            .sort((a, b) => Number(b.pinned) - Number(a.pinned)),
        );
        toast.success('ההודעה עודכנה בהצלחה');
      } else {
        const created = await createAnnouncement({
          title: annTitle,
          body: annBody,
          tag: annTag,
          pinned: annPinned,
          image_url: annImageUrl || undefined,
          campus_id: campusId,
        });
        setAnnouncements((prev) =>
          [created, ...prev].sort((a, b) => Number(b.pinned) - Number(a.pinned)),
        );
        toast.success('ההודעה פורסמה בלוח האגודה');
      }
      resetAnnForm();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'שגיאה בשמירת ההודעה');
    } finally {
      setIsSaving(false);
    }
  };

  const handleTogglePin = async (ann: Announcement) => {
    try {
      const updated = await updateAnnouncement(ann.id, { pinned: !ann.pinned });
      setAnnouncements((prev) =>
        prev
          .map((item) => (item.id === updated.id ? updated : item))
          .sort((a, b) => Number(b.pinned) - Number(a.pinned)),
      );
      toast.success(updated.pinned ? 'ההודעה ננעצה בראש הלוח' : 'הנעיצה הוסרה');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'שגיאה בעדכון הנעיצה');
    }
  };

  // --- Banner Save ---
  const handleSaveBanner = async (e: FormEvent) => {
    e.preventDefault();
    if (!campusId) return;
    setIsSaving(true);
    try {
      const updated = await updateCampus(campusId, {
        banner_title: bannerTitle,
        banner_subtitle: bannerSubtitle,
        banner_image_url: bannerImageUrl || null,
      });
      if (isSuperAdmin) {
        setInspectedCampus(updated);
      }
      setBannerTitleDraft(null);
      setBannerSubtitleDraft(null);
      setBannerImageDraft(null);
      await refreshProfile();
      toast.success('באנר הקמפוס עודכן בהצלחה');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'שגיאה בשמירת הבאנר');
    } finally {
      setIsSaving(false);
    }
  };

  // --- Events CRUD ---
  const resetEventForm = () => {
    setEditingEventId(null);
    setEvTitle('');
    setEvDesc('');
    setEvDateText('');
    setEvLocation('');
    setEvImageUrl('');
  };

  const handleSubmitEvent = async (e: FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      if (editingEventId) {
        const updated = await updateEvent(editingEventId, {
          title: evTitle,
          description: evDesc,
          date_text: evDateText,
          location: evLocation,
          image_url: evImageUrl || null,
        });
        setEvents((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
        toast.success('האירוע עודכן בהצלחה');
      } else {
        const created = await createEvent({
          title: evTitle,
          description: evDesc,
          date_text: evDateText,
          location: evLocation,
          image_url: evImageUrl || undefined,
          campus_id: campusId,
        });
        setEvents((prev) => [created, ...prev]);
        toast.success('האירוע נוסף ללוח הקמפוס');
      }
      resetEventForm();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'שגיאה בשמירת האירוע');
    } finally {
      setIsSaving(false);
    }
  };

  // --- Local Benefits CRUD ---
  const resetBenefitForm = () => {
    setEditingBenefitId(null);
    setBenTitle('');
    setBenMerchant('');
    setBenCategory('אוכל וקפה');
    setBenDiscount('');
    setBenPrice('0');
    setBenOriginalPrice('0');
    setBenMaxClaims('');
    setBenMaxPerUser('1');
    setBenExpiresAt('');
    setBenDesc('');
    setBenImageUrl('');
  };

  const handleSubmitBenefit = async (e: FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const payload = {
        title: benTitle,
        merchant_name: benMerchant,
        category: benCategory,
        discount_label: benDiscount,
        price: Number(benPrice) || 0,
        original_price: Number(benOriginalPrice) || 0,
        description: benDesc,
        image_url: benImageUrl || undefined,
        max_claims: benMaxClaims ? Number(benMaxClaims) : null,
        max_per_user: Math.max(1, Number(benMaxPerUser) || 1),
        expires_at: benExpiresAt ? new Date(benExpiresAt).toISOString() : null,
        campus_id: campusId,
      };

      if (editingBenefitId) {
        const updated = await updateBenefit(editingBenefitId, payload);
        setBenefits((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
        toast.success('ההטבה עודכנה בהצלחה');
      } else {
        const created = await createBenefit(payload);
        setBenefits((prev) => [created, ...prev]);
        toast.success('ההטבה המקומית נוספה וזמינה לסטודנטים');
      }
      resetBenefitForm();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'שגיאה בשמירת ההטבה');
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleBenefitActive = async (b: Benefit) => {
    try {
      const updated = await updateBenefit(b.id, { is_active: !b.is_active });
      setBenefits((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
      toast.success(updated.is_active ? 'ההטבה הופעלה' : 'ההטבה הושהתה');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'שגיאה בעדכון סטטוס ההטבה');
    }
  };

  // --- QR Verification & CSV Export ---
  const handleVerifyVoucher = async (markRedeemed: boolean, overrideCode?: string) => {
    const rawCode = (overrideCode ?? verifyCode).trim();
    if (!rawCode) return;
    if (overrideCode) setVerifyCode(rawCode);
    setIsSaving(true);
    try {
      const payload = rawCode.startsWith('SPV1.')
        ? { qr_token: rawCode, mark_redeemed: markRedeemed }
        : { order_code: rawCode.toUpperCase(), mark_redeemed: markRedeemed };
      const res = await verifyVoucher(payload, campusId);
      setVerifyResult(res);
      if (res.valid) {
        toast.success(res.message);
        if (markRedeemed && res.redemption) {
          setRedemptions((prev) =>
            prev.map((r) => (r.id === res.redemption!.id ? res.redemption! : r)),
          );
        }
      } else {
        toast.error(res.message);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'שגיאה באימות השובר');
    } finally {
      setIsSaving(false);
    }
  };

  const handleExportCsv = async (kind: 'campaigns' | 'redemptions') => {
    try {
      await downloadCsvExport(kind, campusId);
      toast.success('קובץ ה-CSV הורד בהצלחה (מוכן לפתיחה ב-Excel)');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'שגיאה בייצוא הנתונים');
    }
  };

  const campusDisplayName = campus?.name || student.campus;

  return (
    <PortalLayout
      workspaceLabel="מערכת ניהול אגודה"
      roleLabel={isSuperAdmin ? 'מנהל מערכת' : 'מנהל אגודה'}
      navItems={navItems}
      activeNavId={activeTab}
      onSelectNav={(id) => setActiveTab(id as UnionSection)}
      topBanner={
        isSuperAdmin ? (
          <SuperAdminCampusRibbon
            mode="union"
            activeCampusId={campusId ?? null}
            activeCampus={campus}
            onSelectCampus={(id) =>
              navigate(
                `${activeTab === 'overview' ? '/union' : `/union/${activeTab}`}?campus_id=${id}`,
              )
            }
          />
        ) : undefined
      }
      managementSwitch={
        isSuperAdmin
          ? {
              label: 'קונסולת ניהול מערכת',
              description: 'חזרה לניהול כלל המוסדות',
              to: '/admin/campuses',
              icon: <Shield className="h-4 w-4" />,
            }
          : {
              label: 'תצוגת פורטל סטודנט',
              description: 'צפייה כחבר קמפוס',
              to: '/portal',
              icon: <Home className="h-4 w-4" />,
            }
      }
      topBarContent={
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="truncate text-base font-black text-[#0F0F17] sm:text-xl">
              ניהול אגודת הסטודנטים — {campusDisplayName}
            </h1>
            <p className="truncate text-xs text-[#525266]">
              {isSuperAdmin
                ? 'עריכה ישירה של תכני הקמפוס הנבחר בהרשאת מנהל מערכת'
                : 'ניהול מלא ומאובטח של תוכן הקמפוס שלך בלבד'}
            </p>
          </div>
          <span
            className="hidden shrink-0 rounded-full px-3.5 py-1 text-xs font-extrabold text-white sm:inline-block"
            style={{ backgroundColor: primaryColor }}
          >
            {campus?.code?.toUpperCase() || 'CAMPUS'}
          </span>
        </div>
      }
    >
      <div className="space-y-6">
        {isLoading ? (
          <CardGridSkeleton count={3} />
        ) : (
          <>
            {/* OVERVIEW */}
            {activeTab === 'overview' && (
              <div className="space-y-8">
                {/* Open Hairline-Divided Campus KPI Strip */}
                <div className="grid grid-cols-2 divide-x divide-x-reverse divide-[#EAE6DF] border-y border-[#EAE6DF] lg:grid-cols-5">
                  <div className="px-4 py-5 text-right">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-extrabold text-[#525266]">סטודנטים בקמפוס</p>
                      <Users className="h-4 w-4 text-[#6C3DFF]" />
                    </div>
                    <p className="mt-2 text-3xl font-black text-[#0F0F17] tabular-nums">
                      {unionStats?.student_count ?? 0}
                    </p>
                  </div>
                  {[
                    {
                      label: 'הודעות בלוח האגודה',
                      val: announcements.length,
                      tab: 'announcements' as UnionSection,
                    },
                    {
                      label: 'הטבות מקומיות',
                      val: benefits.length,
                      tab: 'benefits' as UnionSection,
                    },
                    {
                      label: 'אירועים קרובים',
                      val: events.length,
                      tab: 'events' as UnionSection,
                    },
                    {
                      label: 'שוברי QR (מומשו / סה״כ)',
                      val: `${unionStats?.redeemed_vouchers_count ?? redemptions.filter((r) => r.status === 'redeemed').length} / ${unionStats?.total_vouchers_count ?? redemptions.length}`,
                      tab: 'verify' as UnionSection,
                    },
                  ].map((kpi, idx) => (
                    <button
                      key={kpi.label}
                      type="button"
                      onClick={() => setActiveTab(kpi.tab)}
                      className={`px-4 py-5 text-right transition-colors hover:bg-white/75 cursor-pointer ${
                        idx >= 1 ? 'border-t border-[#EAE6DF] lg:border-t-0' : ''
                      } ${idx === 3 ? 'col-span-2 lg:col-span-1' : ''}`}
                    >
                      <p className="text-xs font-extrabold text-[#525266]">{kpi.label}</p>
                      <p
                        dir="ltr"
                        className="mt-2 inline-block text-2xl font-black text-[#5B2EE6] tabular-nums sm:text-3xl"
                      >
                        {kpi.val}
                      </p>
                    </button>
                  ))}
                </div>

                <div
                  className="rounded-[2rem] bg-[#13111C] p-7 text-white shadow-xl sm:p-9"
                  style={{
                    backgroundImage: bannerImageUrl
                      ? `linear-gradient(125deg, #13111CF0 0%, ${primaryColor}DD 60%, ${secondaryColor}BB 100%), url(${resolveMediaUrl(bannerImageUrl)})`
                      : `linear-gradient(125deg, #13111C 0%, ${primaryColor} 65%, ${secondaryColor} 100%)`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                  }}
                >
                  <span className="inline-block rounded-full bg-[#C8FF00] px-3 py-0.5 text-xs font-black text-[#0F0F17]">
                    באנר הקמפוס הנוכחי
                  </span>
                  <h2 className="mt-3 text-2xl font-black tracking-tight sm:text-3xl">
                    {bannerTitle}
                  </h2>
                  <p className="mt-1.5 max-w-2xl text-sm text-white/90">
                    {bannerSubtitle}
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('banner')}
                    className="sp-btn-lime mt-5 inline-flex items-center px-5 py-2.5 text-xs cursor-pointer"
                  >
                    ערוך באנר קמפוס
                  </button>
                </div>
              </div>
            )}

            {/* ANNOUNCEMENTS CRUD */}
            {activeTab === 'announcements' && (
              <div className="grid gap-6 lg:grid-cols-12">
                <form
                  onSubmit={handleSubmitAnnouncement}
                  className="sp-card space-y-4 p-6 lg:col-span-5"
                >
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-black text-[#0F0F17]">
                      {editingAnnId ? 'עריכת הודעה' : 'פרסום הודעה חדשה'}
                    </h2>
                    {editingAnnId && (
                      <button
                        type="button"
                        onClick={resetAnnForm}
                        className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 hover:text-[#0F0F17] cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                        ביטול עריכה
                      </button>
                    )}
                  </div>
                  <input
                    id="union-ann-title"
                    required
                    value={annTitle}
                    onChange={(e) => setAnnTitle(e.target.value)}
                    placeholder="כותרת ההודעה *"
                    className="sp-input"
                  />
                  <input
                    id="union-ann-tag"
                    required
                    value={annTag}
                    onChange={(e) => setAnnTag(e.target.value)}
                    placeholder="תגית (עדכון אגודה / מלגות / מבחנים)"
                    className="sp-input"
                  />
                  <textarea
                    id="union-ann-body"
                    required
                    rows={4}
                    value={annBody}
                    onChange={(e) => setAnnBody(e.target.value)}
                    placeholder="תוכן ההודעה *"
                    className="sp-input resize-none"
                  />
                  <ImageUploader
                    value={annImageUrl}
                    onChange={setAnnImageUrl}
                    label="תמונה מצורפת (אופציונלי)"
                  />
                  <label className="flex items-center gap-2 text-sm font-bold text-[#0F0F17] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={annPinned}
                      onChange={(e) => setAnnPinned(e.target.checked)}
                      className="h-4 w-4 accent-[#6C3DFF]"
                    />
                    <span>נעץ הודעה בראש הלוח</span>
                  </label>
                  <button
                    id="union-ann-submit"
                    type="submit"
                    disabled={isSaving}
                    className="sp-btn-primary flex w-full items-center justify-center gap-2 py-3 text-sm cursor-pointer"
                  >
                    {editingAnnId ? <Save className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                    <span>{editingAnnId ? 'שמור עדכון' : 'פרסם הודעה'}</span>
                  </button>
                </form>

                <div className="space-y-3.5 lg:col-span-7">
                  <h2 className="text-lg font-black text-[#0F0F17]">
                    הודעות הקמפוס ({announcements.length})
                  </h2>
                  {announcements.length === 0 ? (
                    <EmptyState
                      icon={<Megaphone className="h-6 w-6" />}
                      title="אין הודעות בלוח"
                      description="פרסמו את העדכון הראשון לסטודנטים בקמפוס."
                    />
                  ) : (
                    announcements.map((ann) => (
                      <article
                        key={ann.id}
                        className="sp-card flex items-start justify-between gap-4 p-5"
                      >
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-full bg-[#EDE7FF] px-2.5 py-0.5 text-xs font-extrabold text-[#6C3DFF]">
                              {ann.tag}
                            </span>
                            {ann.pinned && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-[#F59E0B]">
                                <Pin className="h-3 w-3" />
                                נעוץ
                              </span>
                            )}
                          </div>
                          <h3 className="text-base font-extrabold text-[#0F0F17]">
                            {ann.title}
                          </h3>
                          <p className="text-sm text-slate-600">{ann.body}</p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingAnnId(ann.id);
                              setAnnTitle(ann.title);
                              setAnnBody(ann.body);
                              setAnnTag(ann.tag);
                              setAnnPinned(ann.pinned);
                              setAnnImageUrl(ann.image_url || '');
                            }}
                            title="עריכה"
                            className="rounded-xl border border-[#EAE6DF] bg-[#F8F6F3] p-2 text-slate-600 hover:text-[#6C3DFF] cursor-pointer"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleTogglePin(ann)}
                            title={ann.pinned ? 'בטל נעיצה' : 'נעץ'}
                            className="rounded-xl border border-[#EAE6DF] bg-[#F8F6F3] p-2 text-slate-600 hover:text-[#6C3DFF] cursor-pointer"
                          >
                            {ann.pinned ? (
                              <PinOff className="h-4 w-4" />
                            ) : (
                              <Pin className="h-4 w-4" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmState({
                                title: 'מחיקת הודעה מלוח האגודה',
                                description: `האם למחוק לצמיתות את ההודעה "${ann.title}"?`,
                                onConfirm: async () => {
                                  await deleteAnnouncement(ann.id);
                                  setAnnouncements((prev) =>
                                    prev.filter((item) => item.id !== ann.id),
                                  );
                                  toast.success('ההודעה נמחקה');
                                },
                              })
                            }
                            title="מחק"
                            className="rounded-xl border border-[#EAE6DF] bg-[#F8F6F3] p-2 text-slate-600 hover:bg-red-50 hover:text-[#EF4444] cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </article>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* CAMPUS BANNER EDITOR */}
            {activeTab === 'banner' && (
              <div className="space-y-6">
                <div>
                  <p className="mb-2 text-xs font-extrabold text-slate-500">
                    תצוגה מקדימה חיה של באנר הקמפוס:
                  </p>
                  <div
                    className="relative overflow-hidden rounded-3xl border border-[#EAE6DF] p-8 text-white shadow-lg"
                    style={{
                      backgroundImage: bannerImageUrl
                        ? `linear-gradient(125deg, ${primaryColor}EE 0%, ${secondaryColor}D9 62%, ${primaryColor}99 100%), url(${resolveMediaUrl(bannerImageUrl)})`
                        : `linear-gradient(125deg, ${primaryColor} 0%, ${secondaryColor} 100%)`,
                      backgroundSize: 'cover',
                      backgroundPosition: 'center',
                    }}
                  >
                    <span className="inline-block rounded-full bg-white/20 px-3 py-1 text-xs font-bold backdrop-blur-sm">
                      {student.campus}
                    </span>
                    <h2 className="mt-3 text-2xl font-black sm:text-3xl">
                      {bannerTitle || 'כותרת הבאנר'}
                    </h2>
                    <p className="mt-2 max-w-2xl text-sm text-white/90 sm:text-base">
                      {bannerSubtitle || 'כותרת משנה לבאנר הקמפוס.'}
                    </p>
                  </div>
                </div>

                <form
                  onSubmit={handleSaveBanner}
                  className="sp-card max-w-2xl space-y-4 p-6"
                >
                  <h2 className="text-lg font-black text-[#0F0F17]">
                    עריכת פרטי באנר הקמפוס
                  </h2>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">
                      כותרת ראשית *
                    </label>
                    <input
                      id="union-banner-title"
                      required
                      value={bannerTitle}
                      onChange={(e) => setBannerTitleDraft(e.target.value)}
                      className="sp-input"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">
                      כותרת משנה *
                    </label>
                    <textarea
                      id="union-banner-subtitle"
                      required
                      rows={3}
                      value={bannerSubtitle}
                      onChange={(e) => setBannerSubtitleDraft(e.target.value)}
                      className="sp-input resize-none"
                    />
                  </div>
                  <ImageUploader
                    label="תמונת רקע לבאנר (העלאת קובץ או URL)"
                    value={bannerImageUrl}
                    onChange={(url) => setBannerImageDraft(url)}
                  />
                  <button
                    id="union-banner-save"
                    type="submit"
                    disabled={isSaving}
                    className="sp-btn-primary inline-flex items-center gap-2 px-6 py-3 text-sm cursor-pointer"
                  >
                    <Save className="h-4 w-4" />
                    <span>שמור שינויים בבאנר</span>
                  </button>
                </form>
              </div>
            )}

            {/* LOCAL BENEFITS CRUD */}
            {activeTab === 'benefits' && (
              <div className="grid gap-6 lg:grid-cols-12">
                <form
                  onSubmit={handleSubmitBenefit}
                  className="sp-card space-y-3.5 p-6 lg:col-span-5"
                >
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-black text-[#0F0F17]">
                      {editingBenefitId ? 'עריכת הטבה מקומית' : 'יצירת הטבה מקומית'}
                    </h2>
                    {editingBenefitId && (
                      <button
                        type="button"
                        onClick={resetBenefitForm}
                        className="text-xs font-bold text-slate-500 cursor-pointer"
                      >
                        ביטול
                      </button>
                    )}
                  </div>
                  <input
                    required
                    value={benTitle}
                    onChange={(e) => setBenTitle(e.target.value)}
                    placeholder="שם ההטבה *"
                    className="sp-input"
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      required
                      value={benMerchant}
                      onChange={(e) => setBenMerchant(e.target.value)}
                      placeholder="שם בית העסק *"
                      className="sp-input"
                    />
                    <input
                      required
                      value={benCategory}
                      onChange={(e) => setBenCategory(e.target.value)}
                      placeholder="קטגוריה *"
                      className="sp-input"
                    />
                  </div>
                  <input
                    required
                    value={benDiscount}
                    onChange={(e) => setBenDiscount(e.target.value)}
                    placeholder="תווית הנחה (לדוגמה: 50% הנחה) *"
                    className="sp-input"
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="number"
                      min={0}
                      required
                      value={benPrice}
                      onChange={(e) => setBenPrice(e.target.value)}
                      placeholder="מחיר הטבה (₪)"
                      className="sp-input"
                    />
                    <input
                      type="number"
                      min={0}
                      required
                      value={benOriginalPrice}
                      onChange={(e) => setBenOriginalPrice(e.target.value)}
                      placeholder="מחיר רגיל (₪)"
                      className="sp-input"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="number"
                      min={1}
                      value={benMaxClaims}
                      onChange={(e) => setBenMaxClaims(e.target.value)}
                      placeholder="מלאי כולל (אופציונלי)"
                      className="sp-input"
                    />
                    <input
                      type="number"
                      min={1}
                      max={50}
                      value={benMaxPerUser}
                      onChange={(e) => setBenMaxPerUser(e.target.value)}
                      placeholder="מגבלה לסטודנט"
                      className="sp-input"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-600">
                      תאריך תפוגה (אופציונלי)
                    </label>
                    <input
                      type="date"
                      value={benExpiresAt}
                      onChange={(e) => setBenExpiresAt(e.target.value)}
                      className="sp-input"
                    />
                  </div>
                  <textarea
                    rows={3}
                    value={benDesc}
                    onChange={(e) => setBenDesc(e.target.value)}
                    placeholder="תיאור ותנאי מימוש"
                    className="sp-input resize-none"
                  />
                  <ImageUploader
                    label="תמונת ההטבה"
                    value={benImageUrl}
                    onChange={setBenImageUrl}
                  />
                  <button
                    type="submit"
                    disabled={isSaving}
                    className="sp-btn-primary flex w-full items-center justify-center gap-2 py-3 text-sm cursor-pointer"
                  >
                    {editingBenefitId ? <Save className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                    <span>{editingBenefitId ? 'שמור שינויים' : 'הוסף הטבה לקמפוס'}</span>
                  </button>
                </form>

                <div className="space-y-3.5 lg:col-span-7">
                  <h2 className="text-lg font-black text-[#0F0F17]">
                    הטבות מקומיות ({benefits.length})
                  </h2>
                  {benefits.length === 0 ? (
                    <EmptyState
                      icon={<Gift className="h-6 w-6" />}
                      title="אין עדיין הטבות מקומיות"
                      description="הוסיפו הטבה מקומית חדשה עם קוד QR לסטודנטים בקמפוס."
                    />
                  ) : (
                    benefits.map((b) => (
                      <article
                        key={b.id}
                        className="sp-card flex items-center justify-between gap-4 p-5"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-full bg-[#EDE7FF] px-2.5 py-0.5 text-xs font-extrabold text-[#6C3DFF]">
                              {b.discount_label}
                            </span>
                            {!b.is_active && (
                              <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-[#F59E0B]">
                                מושהה
                              </span>
                            )}
                          </div>
                          <h3 className="text-base font-extrabold text-[#0F0F17]">
                            {b.title}
                          </h3>
                          <p className="text-xs text-slate-500">
                            {b.merchant_name} • {b.price === 0 ? 'חינם' : `₪${b.price}`} •
                            הוזמנו: {b.claimed_count}
                            {b.max_claims ? ` / ${b.max_claims}` : ''}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingBenefitId(b.id);
                              setBenTitle(b.title);
                              setBenMerchant(b.merchant_name);
                              setBenCategory(b.category);
                              setBenDiscount(b.discount_label);
                              setBenPrice(String(b.price));
                              setBenOriginalPrice(String(b.original_price));
                              setBenMaxClaims(b.max_claims ? String(b.max_claims) : '');
                              setBenMaxPerUser(String(b.max_per_user));
                              setBenExpiresAt(
                                b.expires_at ? b.expires_at.slice(0, 10) : '',
                              );
                              setBenDesc(b.description);
                              setBenImageUrl(b.image_url || '');
                            }}
                            title="עריכה"
                            className="rounded-xl border border-[#EAE6DF] bg-[#F8F6F3] p-2 text-slate-600 hover:text-[#6C3DFF] cursor-pointer"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleToggleBenefitActive(b)}
                            title={b.is_active ? 'השהה' : 'הפעל'}
                            className="rounded-xl border border-[#EAE6DF] bg-[#F8F6F3] p-2 text-slate-600 hover:text-[#F59E0B] cursor-pointer"
                          >
                            {b.is_active ? (
                              <PauseCircle className="h-4 w-4" />
                            ) : (
                              <PlayCircle className="h-4 w-4" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmState({
                                title: 'מחיקת הטבה מקומית',
                                description: `האם למחוק את ההטבה "${b.title}"?`,
                                onConfirm: async () => {
                                  await deleteBenefit(b.id);
                                  setBenefits((prev) =>
                                    prev.filter((item) => item.id !== b.id),
                                  );
                                  toast.success('ההטבה נמחקה');
                                },
                              })
                            }
                            title="מחק"
                            className="rounded-xl border border-[#EAE6DF] bg-[#F8F6F3] p-2 text-slate-600 hover:bg-red-50 hover:text-[#EF4444] cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </article>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* EVENTS CRUD */}
            {activeTab === 'events' && (
              <div className="grid gap-6 lg:grid-cols-12">
                <form
                  onSubmit={handleSubmitEvent}
                  className="sp-card space-y-4 p-6 lg:col-span-5"
                >
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-black text-[#0F0F17]">
                      {editingEventId ? 'עריכת אירוע' : 'הוספת אירוע חדש'}
                    </h2>
                    {editingEventId && (
                      <button
                        type="button"
                        onClick={resetEventForm}
                        className="text-xs font-bold text-slate-500 cursor-pointer"
                      >
                        ביטול
                      </button>
                    )}
                  </div>
                  <input
                    required
                    value={evTitle}
                    onChange={(e) => setEvTitle(e.target.value)}
                    placeholder="שם האירוע *"
                    className="sp-input"
                  />
                  <textarea
                    rows={3}
                    value={evDesc}
                    onChange={(e) => setEvDesc(e.target.value)}
                    placeholder="תיאור האירוע"
                    className="sp-input resize-none"
                  />
                  <input
                    required
                    value={evDateText}
                    onChange={(e) => setEvDateText(e.target.value)}
                    placeholder="תאריך ושעה *"
                    className="sp-input"
                  />
                  <input
                    required
                    value={evLocation}
                    onChange={(e) => setEvLocation(e.target.value)}
                    placeholder="מיקום בקמפוס *"
                    className="sp-input"
                  />
                  <ImageUploader
                    label="תמונת האירוע"
                    value={evImageUrl}
                    onChange={setEvImageUrl}
                  />
                  <button
                    type="submit"
                    disabled={isSaving}
                    className="sp-btn-primary flex w-full items-center justify-center gap-2 py-3 text-sm cursor-pointer"
                  >
                    {editingEventId ? <Save className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                    <span>{editingEventId ? 'שמור אירוע' : 'פרסם אירוע'}</span>
                  </button>
                </form>

                <div className="space-y-3.5 lg:col-span-7">
                  <h2 className="text-lg font-black text-[#0F0F17]">
                    אירועי הקמפוס ({events.length})
                  </h2>
                  {events.length === 0 ? (
                    <EmptyState
                      icon={<Calendar className="h-6 w-6" />}
                      title="אין אירועים מתוכננים"
                      description="הוסיפו את האירוע הקרוב של האגודה."
                    />
                  ) : (
                    events.map((ev) => (
                      <article
                        key={ev.id}
                        className="sp-card flex items-center justify-between gap-4 p-5"
                      >
                        <div>
                          <p className="text-xs font-extrabold text-[#6C3DFF]">
                            {ev.date_text}
                          </p>
                          <h3 className="mt-1 text-base font-extrabold text-[#0F0F17]">
                            {ev.title}
                          </h3>
                          <p className="text-xs text-slate-500">{ev.location}</p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingEventId(ev.id);
                              setEvTitle(ev.title);
                              setEvDesc(ev.description);
                              setEvDateText(ev.date_text);
                              setEvLocation(ev.location);
                              setEvImageUrl(ev.image_url || '');
                            }}
                            className="rounded-xl border border-[#EAE6DF] bg-[#F8F6F3] p-2 text-slate-600 hover:text-[#6C3DFF] cursor-pointer"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmState({
                                title: 'מחיקת אירוע',
                                description: `האם למחוק את האירוע "${ev.title}"?`,
                                onConfirm: async () => {
                                  await deleteEvent(ev.id);
                                  setEvents((prev) =>
                                    prev.filter((item) => item.id !== ev.id),
                                  );
                                  toast.success('האירוע הוסר');
                                },
                              })
                            }
                            className="rounded-xl border border-[#EAE6DF] bg-[#F8F6F3] p-2 text-slate-600 hover:bg-red-50 hover:text-[#EF4444] cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </article>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* CAMPUS CAMPAIGNS */}
            {activeTab === 'campaigns' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-xl font-black text-[#0F0F17]">
                    מעקב קמפיינים וביקוש סטודנטיאלי ({campaigns.length})
                  </h2>
                  <button
                    id="union-export-campaigns-csv"
                    type="button"
                    onClick={() => void handleExportCsv('campaigns')}
                    className="sp-btn-secondary inline-flex items-center gap-2 px-4 py-2 text-xs cursor-pointer"
                  >
                    <Download className="h-4 w-4 text-[#6C3DFF]" />
                    <span>ייצוא משתתפי קמפיינים (CSV)</span>
                  </button>
                </div>
                <div className="grid gap-5 md:grid-cols-2">
                  {campaigns.map((c) => (
                    <article key={c.id} className="sp-card p-5 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full bg-[#EDE7FF] px-3 py-0.5 text-xs font-extrabold text-[#5B2EE6]">
                          {c.category}
                        </span>
                        <StatusBadge status={c.status} />
                      </div>
                      <h3 className="text-base font-extrabold text-[#0F0F17]">
                        {c.title}
                      </h3>
                      <ProgressBar
                        current={c.interested_count}
                        target={c.target_threshold}
                        percentage={c.progress_percentage}
                        status={c.status}
                      />
                    </article>
                  ))}
                </div>
              </div>
            )}

            {/* CAMPUS QR VERIFICATION PANEL */}
            {activeTab === 'verify' && (
              <div className="space-y-6">
                <div className="sp-card space-y-4 p-5 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <QrCode className="h-5 w-5 text-[#6C3DFF]" aria-hidden="true" />
                        <h2 className="text-lg font-black text-[#0F0F17]">
                          אימות ומימוש שוברי QR — {campusDisplayName}
                        </h2>
                      </div>
                      <p className="mt-1 text-xs text-[#525266]">
                        סרקו שובר QR ישירות ממצלמת הטלפון או הזינו קוד הזמנה ידנית לבדיקת
                        תוקף ומימוש מיידי.
                      </p>
                    </div>
                  </div>

                  {/* Live Camera QR Scanner */}
                  <QrCameraScanner
                    disabled={isSaving}
                    onScan={(decoded) => {
                      void handleVerifyVoucher(false, decoded);
                    }}
                  />

                  <div className="flex flex-col gap-2.5 pt-1 sm:flex-row sm:flex-wrap sm:items-center">
                    <input
                      id="union-verify-input"
                      dir="ltr"
                      aria-label="קוד הזמנה או טוקן QR"
                      value={verifyCode}
                      onChange={(e) => setVerifyCode(e.target.value)}
                      placeholder="SP-XXXX-XX or SPV1...."
                      className="sp-input text-left font-mono sm:max-w-sm"
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={() => void handleVerifyVoucher(false)}
                        className="sp-btn-secondary min-h-[44px] flex-1 px-4 py-2.5 text-xs sm:flex-none cursor-pointer"
                      >
                        בדיקת תוקף
                      </button>
                      <button
                        id="union-redeem-btn"
                        type="button"
                        disabled={isSaving}
                        onClick={() => void handleVerifyVoucher(true)}
                        className="sp-btn-primary min-h-[44px] flex-1 px-5 py-2.5 text-xs sm:flex-none cursor-pointer"
                      >
                        אמת וסמן כמומש
                      </button>
                    </div>
                  </div>
                  {verifyResult && (
                    <div
                      role="status"
                      className={`rounded-2xl border p-4 text-sm font-bold ${
                        verifyResult.valid
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                          : 'border-red-200 bg-red-50 text-[#DC2626]'
                      }`}
                    >
                      <p>{verifyResult.message}</p>
                      {verifyResult.redemption && (
                        <p className="mt-1 text-xs font-medium">
                          {verifyResult.redemption.benefit_title} •{' '}
                          {verifyResult.redemption.student_name} •{' '}
                          <span dir="ltr" className="font-mono">
                            {verifyResult.redemption.order_code}
                          </span>
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {/* Recent Campus Vouchers (Desktop Table + Mobile Cards) */}
                <div className="sp-card overflow-hidden">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EAE6DF] px-5 py-4 sm:px-6">
                    <h3 className="text-base font-black text-[#0F0F17]">
                      שוברי הקמפוס ({redemptions.length})
                    </h3>
                    <button
                      id="union-export-redemptions-csv"
                      type="button"
                      onClick={() => void handleExportCsv('redemptions')}
                      className="sp-btn-secondary inline-flex min-h-[44px] items-center gap-2 px-4 py-2 text-xs cursor-pointer"
                    >
                      <Download className="h-4 w-4 text-[#6C3DFF]" aria-hidden="true" />
                      <span>ייצוא יומן שוברים (CSV)</span>
                    </button>
                  </div>
                  {redemptions.length === 0 ? (
                    <div className="p-8 text-center text-sm text-[#525266]">
                      עדיין לא הוזמנו שוברים בקמפוס זה.
                    </div>
                  ) : (
                    <>
                      {/* Mobile Cards */}
                      <div className="divide-y divide-[#EAE6DF] md:hidden">
                        {redemptions.map((r) => (
                          <article key={r.id} className="space-y-2 p-4">
                            <div className="flex items-center justify-between gap-2">
                              <span dir="ltr" className="font-mono text-xs font-black text-[#0F0F17]">
                                {r.order_code}
                              </span>
                              <VoucherStatusBadge status={r.status} />
                            </div>
                            <p className="text-sm font-extrabold text-[#0F0F17]">
                              {r.student_name}
                            </p>
                            <p className="text-xs text-[#525266]">{r.benefit_title}</p>
                          </article>
                        ))}
                      </div>

                      {/* Desktop Table */}
                      <div className="hidden overflow-x-auto md:block">
                        <table className="w-full text-right text-sm">
                          <thead className="bg-[#F8F6F3] text-xs font-extrabold text-[#525266]">
                            <tr>
                              <th className="px-5 py-3">קוד הזמנה</th>
                              <th className="px-5 py-3">סטודנט</th>
                              <th className="px-5 py-3">הטבה</th>
                              <th className="px-5 py-3">סטטוס</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#EAE6DF]">
                            {redemptions.map((r) => (
                              <tr key={r.id}>
                                <td dir="ltr" className="px-5 py-3 text-right font-mono text-xs font-black">
                                  {r.order_code}
                                </td>
                                <td className="px-5 py-3 font-bold text-[#0F0F17]">
                                  {r.student_name}
                                </td>
                                <td className="px-5 py-3 text-xs text-[#525266]">
                                  {r.benefit_title}
                                </td>
                                <td className="px-5 py-3">
                                  <VoucherStatusBadge status={r.status} />
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {confirmState && (
        <ConfirmModal
          title={confirmState.title}
          description={confirmState.description}
          confirmLabel="מחק לצמיתות"
          isBusy={isSaving}
          onConfirm={async () => {
            setIsSaving(true);
            try {
              await confirmState.onConfirm();
              setConfirmState(null);
            } catch (err) {
              toast.error(err instanceof Error ? err.message : 'שגיאה בביצוע הפעולה');
            } finally {
              setIsSaving(false);
            }
          }}
          onCancel={() => setConfirmState(null)}
        />
      )}
    </PortalLayout>
  );
}

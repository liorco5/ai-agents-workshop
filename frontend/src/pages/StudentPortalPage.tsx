import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import {
  AlertTriangle,
  BadgeCheck,
  Building2,
  Calendar,
  Check,
  Gift,
  Home,
  KeyRound,
  Loader2,
  MapPin,
  Megaphone,
  Pin,
  PlusCircle,
  QrCode,
  Save,
  Search,
  Share2,
  Shield,
  ShoppingBag,
  Store,
  Ticket,
  Trash2,
  User,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import {
  changeOwnPassword,
  deleteOwnAccount,
  updateOwnProfile,
} from '../api/auth';
import { resolveMediaUrl } from '../api/client';
import {
  createDemandCampaign,
  joinCampaign,
  leaveCampaign,
  listCampaigns,
} from '../api/campaigns';
import {
  claimBenefit,
  getCampus,
  listAnnouncements,
  listBenefits,
  listCampuses,
  listEvents,
  listMyRedemptions,
} from '../api/portal';
import { NonBindingNotice } from '../components/common/NonBindingNotice';
import { ProgressBar } from '../components/common/ProgressBar';
import { CardGridSkeleton, EmptyState } from '../components/common/Skeleton';
import { StatusBadge } from '../components/common/StatusBadge';
import {
  PortalLayout,
  type SidebarNavItem,
} from '../components/layout/PortalLayout';
import { SuperAdminCampusRibbon } from '../components/layout/SuperAdminCampusRibbon';
import {
  DigitalVoucherModal,
  VoucherStatusBadge,
} from '../components/portal/DigitalVoucherModal';
import { CATEGORIES } from '../constants/categories';
import { useAuth } from '../context/authContextStore';
import { useSiteConfig } from '../context/siteConfigStore';
import { useToast } from '../context/toastStore';
import { useFocusTrap } from '../hooks/useFocusTrap';
import type {
  Announcement,
  Benefit,
  Campaign,
  Campus,
  CampusEvent,
  VoucherRedemption,
} from '../types';

type StudentSection =
  | 'home'
  | 'benefits'
  | 'orders'
  | 'campaigns'
  | 'announcements'
  | 'events'
  | 'profile';

const VALID_SECTIONS = new Set<StudentSection>([
  'home',
  'benefits',
  'orders',
  'campaigns',
  'announcements',
  'events',
  'profile',
]);

export function StudentPortalPage() {
  const { student, refreshProfile, logout } = useAuth();
  const { config } = useSiteConfig();
  const portalCopy = config.pages.portal;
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

  const scopedCampusId: number | undefined = isSuperAdmin
    ? (parsedCampusParam ??
      student?.campus_id ??
      fallbackCampusId ??
      undefined)
    : (student?.campus_id ?? undefined);

  const activeTab: StudentSection =
    section && VALID_SECTIONS.has(section as StudentSection)
      ? (section as StudentSection)
      : 'home';

  const setActiveTab = (next: StudentSection) => {
    const base = next === 'home' ? '/portal' : `/portal/${next}`;
    if (isSuperAdmin && scopedCampusId) {
      navigate(`${base}?campus_id=${scopedCampusId}`);
    } else {
      navigate(base);
    }
  };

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

  // Create Demand Modal inside Student Portal
  const [demandModalOpen, setDemandModalOpen] = useState(false);
  const [demandTitle, setDemandTitle] = useState('');
  // Self-Delete Account Modal (Israeli Privacy Law)
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);
  const demandModalRef = useFocusTrap<HTMLDivElement>(demandModalOpen, () =>
    setDemandModalOpen(false),
  );
  const deleteModalRef = useFocusTrap<HTMLDivElement>(deleteModalOpen, () => {
    if (!deletingAccount) {
      setDeleteModalOpen(false);
      setDeletePassword('');
    }
  });
  const [demandCategory, setDemandCategory] = useState<string>(CATEGORIES[0]);
  const [demandBudget, setDemandBudget] = useState('');
  const [demandThreshold, setDemandThreshold] = useState('50');
  const [demandNotes, setDemandNotes] = useState('');
  const [creatingDemand, setCreatingDemand] = useState(false);

  // Profile & Password Edit State
  const [profileNameDraft, setProfileNameDraft] = useState<string | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);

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

  // Fetch inspected campus metadata when super_admin switches campus
  useEffect(() => {
    if (!isSuperAdmin || !scopedCampusId) return;
    let active = true;
    getCampus(scopedCampusId)
      .then((c) => {
        if (active) setInspectedCampus(c);
      })
      .catch(() => {
        if (active) toast.error('הקמפוס המבוקש לא נמצא');
      });
    return () => {
      active = false;
    };
  }, [isSuperAdmin, scopedCampusId, toast]);

  const campus =
    isSuperAdmin && inspectedCampus && inspectedCampus.id === scopedCampusId
      ? inspectedCampus
      : (student?.campus_info ?? null);
  const primaryColor = campus?.primary_color || '#6C3DFF';
  const secondaryColor = campus?.secondary_color || '#A855F7';
  const profileName = profileNameDraft ?? student?.full_name ?? '';

  useEffect(() => {
    if (!student) return;
    let active = true;

    Promise.all([
      listBenefits(scopedCampusId),
      listMyRedemptions(),
      listCampaigns(),
      listAnnouncements(scopedCampusId),
      listEvents(scopedCampusId),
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
        if (active) toast.error('שגיאה בטעינת נתוני הפורטל');
      })
      .finally(() => {
        if (active) setIsLoadingData(false);
      });

    return () => {
      active = false;
    };
  }, [student, scopedCampusId, toast]);

  const query = searchQuery.trim().toLowerCase();

  const filteredBenefits = useMemo(() => {
    if (!query) return benefits;
    return benefits.filter(
      (b) =>
        b.title.toLowerCase().includes(query) ||
        b.merchant_name.toLowerCase().includes(query) ||
        b.category.toLowerCase().includes(query),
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

  if (!student) return null;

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
      label: 'אירועים בקמפוס',
      badge: events.length,
      icon: <Calendar className="h-4 w-4" />,
    },
    { id: 'profile', label: 'הפרופיל שלי', icon: <User className="h-4 w-4" /> },
  ];

  const handleClaimBenefit = async (benefit: Benefit) => {
    setClaimingBenefitId(benefit.id);
    try {
      const voucher = await claimBenefit(benefit.id);
      setRedemptions((prev) => [voucher, ...prev]);
      setBenefits((prev) =>
        prev.map((b) =>
          b.id === benefit.id ? { ...b, claimed_count: b.claimed_count + 1 } : b,
        ),
      );
      setActiveVoucherModal(voucher);
      toast.success(`שובר דיגיטלי ${voucher.order_code} הופק בהצלחה!`);
    } catch (err) {
      toast.error(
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
      toast.success(
        updated.is_joined
          ? `הבעת העניין שלך ב"${updated.title}" נרשמה (ללא התחייבות)`
          : 'הבעת העניין הוסרה מהקמפיין',
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'שגיאה בעדכון הקמפיין');
    } finally {
      setBusyCampaignId(null);
    }
  };

  const handleCreateDemand = async (e: FormEvent) => {
    e.preventDefault();
    const budget = Number(demandBudget);
    const threshold = Number(demandThreshold);
    if (!Number.isFinite(budget) || budget <= 0) {
      toast.error('יש להזין תקציב יעד חיובי בש״ח');
      return;
    }

    setCreatingDemand(true);
    try {
      const created = await createDemandCampaign({
        title: demandTitle.trim(),
        category: demandCategory,
        location: campus?.name || student.campus,
        target_budget: Math.round(budget),
        target_threshold: Math.max(5, Math.round(threshold || 50)),
        notes: demandNotes.trim() || undefined,
      });
      setCampaigns((prev) => [created, ...prev]);
      setDemandModalOpen(false);
      setDemandTitle('');
      setDemandBudget('');
      setDemandNotes('');
      toast.success('בקשת הביקוש נפתחה כקמפיין פעיל!');
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'שגיאה בפתיחת בקשת הביקוש',
      );
    } finally {
      setCreatingDemand(false);
    }
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (profileName.trim().length < 2) {
      toast.error('יש להזין שם מלא תקין');
      return;
    }
    setSavingProfile(true);
    try {
      await updateOwnProfile(profileName.trim());
      await refreshProfile();
      setProfileNameDraft(null);
      toast.success('הפרופיל שלך עודכן בהצלחה');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'שגיאה בעדכון הפרופיל');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    if (
      newPassword.length < 8 ||
      !/[A-Za-z\u0590-\u05FF]/.test(newPassword) ||
      !/\d/.test(newPassword)
    ) {
      toast.error(
        'הסיסמה החדשה חייבת להכיל לפחות 8 תווים, כולל אות אחת וספרה אחת לפחות',
      );
      return;
    }
    if (newPassword !== confirmNewPassword) {
      toast.error('אימות הסיסמה החדשה אינו תואם');
      return;
    }
    setChangingPassword(true);
    try {
      await changeOwnPassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      toast.success('הסיסמה עודכנה בהצלחה. מטעמי אבטחה יש להתחבר מחדש.');
      logout();
      navigate('/login', { replace: true });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'שגיאה בעדכון הסיסמה');
    } finally {
      setChangingPassword(false);
    }
  };

  const handleDeleteOwnAccount = async (e: FormEvent) => {
    e.preventDefault();
    if (!deletePassword) {
      toast.error('יש להזין את הסיסמה הנוכחית לאישור מחיקת החשבון');
      return;
    }
    setDeletingAccount(true);
    try {
      await deleteOwnAccount(deletePassword);
      setDeleteModalOpen(false);
      setDeletePassword('');
      toast.success('החשבון שלך נמחק לצמיתות ופרטיך האישיים הוסרו.');
      logout();
      navigate('/', { replace: true });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'שגיאה במחיקת החשבון');
    } finally {
      setDeletingAccount(false);
    }
  };

  const buildWhatsAppShareUrl = (text: string) =>
    `https://wa.me/?text=${encodeURIComponent(text)}`;

  const renderBenefitCard = (benefit: Benefit) => {
    const isClaiming = claimingBenefitId === benefit.id;
    const isSoldOut =
      benefit.max_claims !== null && benefit.claimed_count >= benefit.max_claims;
    const shareText = `מצאתי הטבת סטודנטים שווה ב-Student Power: ${benefit.title} אצל ${benefit.merchant_name} (${benefit.discount_label})! מצטרפים חינם ומקבלים שובר QR:\n${window.location.origin}/register`;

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
                src={resolveMediaUrl(benefit.image_url)}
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
            <span className="absolute left-3 top-3 rounded-full bg-[#0F0F17]/75 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-xs">
              {benefit.campus_id === null ? 'ארצי' : benefit.category}
            </span>
          </div>

          <div className="p-5">
            <p className="inline-flex items-center gap-1 text-xs font-bold text-[#6C3DFF]">
              <Store className="h-3.5 w-3.5" />
              <span>{benefit.merchant_name}</span>
            </p>
            <h3 className="mt-1.5 text-base font-extrabold leading-snug text-[#0F0F17]">
              {benefit.title}
            </h3>
            <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#525266]">
              {benefit.description}
            </p>
            {benefit.max_claims !== null && (
              <p className="mt-2 text-[11px] font-semibold text-[#525266] tabular-nums">
                נותרו {Math.max(0, benefit.max_claims - benefit.claimed_count)} שוברים
                במלאי • עד {benefit.max_per_user} לסטודנט
              </p>
            )}
          </div>
        </div>

        <div className="space-y-2.5 border-t border-[#EAE6DF] px-5 py-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-baseline gap-2 tabular-nums">
              <span className="text-xl font-black text-[#0F0F17]">
                {benefit.price === 0 ? 'חינם' : `₪${benefit.price.toLocaleString('he-IL')}`}
              </span>
              {benefit.original_price > benefit.price && (
                <span className="text-xs font-semibold text-[#525266] line-through">
                  ₪{benefit.original_price.toLocaleString('he-IL')}
                </span>
              )}
            </div>
            <a
              href={buildWhatsAppShareUrl(shareText)}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`שתף בוואטסאפ את ההטבה ${benefit.title}`}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-extrabold text-[#047857] transition-colors hover:bg-emerald-100"
            >
              <Share2 className="h-3.5 w-3.5" />
              <span>שתף בוואטסאפ</span>
            </a>
          </div>
          <button
            id={`claim-benefit-btn-${benefit.id}`}
            type="button"
            disabled={isClaiming || isSoldOut}
            onClick={() => void handleClaimBenefit(benefit)}
            className="sp-btn-primary inline-flex w-full items-center justify-center gap-1.5 px-4 py-2 text-xs disabled:opacity-50 cursor-pointer"
          >
            {isClaiming ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Ticket className="h-3.5 w-3.5" />
            )}
            <span>{isSoldOut ? 'אזל המלאי' : 'ממש הטבה / הזמן עכשיו'}</span>
          </button>
        </div>
      </article>
    );
  };

  const renderCampaignCard = (campaign: Campaign) => {
    const isBusy = busyCampaignId === campaign.id;
    const shareText = `בואו נאגד כוח קנייה ב-Student Power! קמפיין: "${campaign.title}" (יעד עד ₪${campaign.target_budget.toLocaleString('he-IL')}). הבעת עניין בקליק ללא התחייבות:\n${window.location.origin}/register`;

    return (
      <article
        key={campaign.id}
        id={`portal-campaign-${campaign.id}`}
        className="sp-card flex flex-col justify-between p-5"
      >
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="rounded-full bg-[#EDE7FF] px-3 py-1 text-xs font-extrabold text-[#5B2EE6]">
              {campaign.category}
            </span>
            <StatusBadge status={campaign.status} />
          </div>
          <h3 className="mt-3 text-base font-extrabold leading-snug text-[#0F0F17]">
            {campaign.title}
          </h3>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-semibold text-[#525266]">
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5 text-[#525266]" />
              {campaign.location}
            </span>
            <span className="inline-flex items-center gap-1 font-bold text-[#0F0F17] tabular-nums">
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

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button
            id={`portal-campaign-btn-${campaign.id}`}
            type="button"
            disabled={isBusy}
            onClick={() => void handleToggleCampaign(campaign)}
            className={`flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-2xl px-4 py-2.5 text-xs font-extrabold transition-all cursor-pointer ${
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
              <span>+1 הצטרף ללא התחייבות</span>
            )}
          </button>
          <a
            href={buildWhatsAppShareUrl(shareText)}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`שתף בוואטסאפ את הקמפיין ${campaign.title}`}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-extrabold text-[#047857] transition-colors hover:bg-emerald-100"
          >
            <Share2 className="h-3.5 w-3.5" />
            <span>שתף בוואטסאפ</span>
          </a>
        </div>
      </article>
    );
  };

  // Account-bound management link: ONLY rendered for union_manager or super_admin.
  // Regular students NEVER see any mention of union or admin management.
  const managementSwitch =
    student.role === 'super_admin'
      ? {
          label: 'קונסולת ניהול מערכת',
          description: 'גישת מנהל מערכת',
          to: '/admin',
          icon: <Shield className="h-4 w-4" />,
        }
      : student.role === 'union_manager'
        ? {
            label: 'ניהול אגודת הסטודנטים',
            description: student.campus,
            to: '/union',
            icon: <Building2 className="h-4 w-4" />,
          }
        : undefined;

  const accountRoleLabel =
    student.role === 'super_admin'
      ? 'מנהל מערכת'
      : student.role === 'union_manager'
        ? 'מנהל אגודה'
        : 'סטודנט/ית';

  return (
    <PortalLayout
      workspaceLabel={portalCopy.welcome_kicker}
      roleLabel={accountRoleLabel}
      navItems={navItems}
      activeNavId={activeTab}
      onSelectNav={(id) => setActiveTab(id as StudentSection)}
      managementSwitch={managementSwitch}
      topBanner={
        isSuperAdmin ? (
          <SuperAdminCampusRibbon
            mode="portal"
            activeCampusId={scopedCampusId ?? null}
            activeCampus={campus}
            onSelectCampus={(id) =>
              navigate(
                `${activeTab === 'home' ? '/portal' : `/portal/${activeTab}`}?campus_id=${id}`,
              )
            }
          />
        ) : undefined
      }
      topBarContent={
        <div className="flex items-center justify-between gap-2 sm:gap-3">
          <div className="relative max-w-md flex-1">
            <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#525266]" />
            <input
              id="portal-search-input"
              type="search"
              aria-label="חיפוש בפורטל הסטודנט"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="חיפוש הטבות, קמפיינים ואירועים..."
              className="sp-input pr-10 text-sm"
            />
          </div>
          <button
            id="portal-open-demand-btn"
            type="button"
            aria-label="בקשת ביקוש חדשה"
            onClick={() => setDemandModalOpen(true)}
            className="sp-btn-primary inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 px-3 py-2 text-xs sm:px-4 sm:py-2.5 cursor-pointer"
          >
            <PlusCircle className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">בקשת ביקוש חדשה</span>
          </button>
        </div>
      }
    >
      <div className="space-y-7">
        {/* Dynamic Diagonal Editorial Campus Hero Banner */}
        {activeTab === 'home' && (
          <section
            id="campus-hero-banner"
            className="relative overflow-hidden rounded-[2rem] bg-[#13111C] p-6 text-white shadow-xl sm:p-10"
            style={{
              backgroundImage: campus?.banner_image_url
                ? `linear-gradient(125deg, #13111CF2 0%, ${primaryColor}DF 58%, ${secondaryColor}BB 100%), url(${resolveMediaUrl(campus.banner_image_url)})`
                : `linear-gradient(125deg, #13111C 0%, ${primaryColor} 65%, ${secondaryColor} 100%)`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }}
          >
            <div className="relative z-10 max-w-2xl space-y-3.5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#C8FF00] px-3.5 py-1 text-xs font-black text-[#0F0F17]">
                <span>{campus?.name || student.campus}</span>
              </span>
              <h1 className="text-2xl font-black leading-[1.12] tracking-tight sm:text-4xl">
                {campus?.banner_title || `שלום ${student.full_name}`}
              </h1>
              <p className="text-sm leading-relaxed text-white/90 sm:text-base">
                {campus?.banner_subtitle ||
                  'כל ההטבות, הרכישות הקבוצתיות ועדכוני האגודה בקמפוס שלך.'}
              </p>
              <div className="flex flex-wrap items-center gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('benefits')}
                  className="sp-btn-lime inline-flex items-center px-5 py-2.5 text-xs cursor-pointer"
                >
                  לכל ההטבות והשוברים
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('orders')}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-white/25 bg-white/12 px-5 py-2.5 text-xs font-extrabold text-white backdrop-blur-sm transition-colors hover:bg-white/20 cursor-pointer tabular-nums"
                >
                  <QrCode className="h-4 w-4 text-[#C8FF00]" />
                  <span>ההזמנות שלי ({activeVouchersCount})</span>
                </button>
              </div>
            </div>
          </section>
        )}

        {/* Open Hairline-Divided Campus Summary Strip (replaces boxy stat grid) */}
        {activeTab === 'home' && (
          <section
            aria-label="סיכום מהיר"
            className="grid grid-cols-2 divide-x divide-x-reverse divide-[#EAE6DF] border-y border-[#EAE6DF] lg:grid-cols-4"
          >
            {[
              {
                tab: 'benefits' as StudentSection,
                title: 'הטבות ושוברי QR',
                value: benefits.length,
                unit: 'זמינות',
                icon: <Gift className="h-4 w-4 text-[#6C3DFF]" />,
              },
              {
                tab: 'orders' as StudentSection,
                title: 'ההזמנות שלי',
                value: activeVouchersCount,
                unit: 'בתוקף',
                icon: <QrCode className="h-4 w-4 text-[#6C3DFF]" />,
              },
              {
                tab: 'campaigns' as StudentSection,
                title: 'רכישות קבוצתיות',
                value: campaigns.length,
                unit: 'פעילים',
                icon: <Users className="h-4 w-4 text-[#6C3DFF]" />,
              },
              {
                tab: 'announcements' as StudentSection,
                title: 'לוח הודעות האגודה',
                value: announcements.length,
                unit: 'עדכונים',
                icon: <Megaphone className="h-4 w-4 text-[#6C3DFF]" />,
              },
            ].map((item, idx) => (
              <button
                key={item.tab}
                type="button"
                onClick={() => setActiveTab(item.tab)}
                className={`group flex flex-col items-start justify-between gap-2 px-3 py-4 text-right transition-colors hover:bg-white/75 sm:px-5 cursor-pointer ${
                  idx >= 2 ? 'border-t border-[#EAE6DF] lg:border-t-0' : ''
                }`}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="text-xs font-extrabold leading-snug text-[#525266] group-hover:text-[#0F0F17]">
                    {item.title}
                  </span>
                  {item.icon}
                </div>
                <p className="flex items-baseline gap-1.5 tabular-nums">
                  <span className="text-2xl font-black text-[#0F0F17]">
                    {item.value}
                  </span>
                  <span className="text-xs font-bold text-[#525266]">
                    {item.unit}
                  </span>
                </p>
              </button>
            ))}
          </section>
        )}

        {isLoadingData ? (
          <CardGridSkeleton count={3} />
        ) : (
          <>
            {/* HOME */}
            {activeTab === 'home' && (
              <div className="space-y-10">
                <section className="space-y-4">
                  <div className="flex items-baseline justify-between border-b border-[#EAE6DF] pb-3">
                    <h2 className="text-xl font-black tracking-tight text-[#0F0F17]">
                      הטבות חמות למימוש מיידי (QR)
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('benefits')}
                      className="min-h-[36px] text-xs font-extrabold text-[#5B2EE6] hover:underline cursor-pointer"
                    >
                      הצג הכל
                    </button>
                  </div>
                  {filteredBenefits.length === 0 ? (
                    <EmptyState
                      icon={<Gift className="h-6 w-6" />}
                      title={portalCopy.empty_benefits_title}
                      description={portalCopy.empty_benefits_description}
                    />
                  ) : (
                    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                      {filteredBenefits.slice(0, 3).map(renderBenefitCard)}
                    </div>
                  )}
                </section>

                {/* Open Editorial Union Notice Bulletin (Hairline rows instead of nested boxes) */}
                <section className="space-y-3">
                  <div className="flex items-baseline justify-between border-b border-[#EAE6DF] pb-3">
                    <h2 className="text-xl font-black tracking-tight text-[#0F0F17]">
                      לוח הודעות אגודת הסטודנטים
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('announcements')}
                      className="min-h-[36px] text-xs font-extrabold text-[#5B2EE6] hover:underline cursor-pointer"
                    >
                      כל ההודעות
                    </button>
                  </div>
                  {filteredAnnouncements.length === 0 ? (
                    <EmptyState
                      icon={<Megaphone className="h-6 w-6" />}
                      title="אין הודעות חדשות"
                      description="הודעות מאגודת הסטודנטים שלך יופיעו כאן."
                    />
                  ) : (
                    <div className="divide-y divide-[#EAE6DF] border-b border-[#EAE6DF]">
                      {filteredAnnouncements.slice(0, 4).map((ann) => (
                        <article
                          key={ann.id}
                          className="grid gap-2 py-5 transition-colors hover:bg-white/60 sm:grid-cols-12 sm:items-start sm:gap-5 sm:px-3"
                        >
                          <div className="flex flex-wrap items-center gap-2 sm:col-span-3 sm:flex-col sm:items-start">
                            <span className="rounded-full bg-[#EDE7FF] px-3 py-0.5 text-xs font-extrabold text-[#5B2EE6]">
                              {ann.tag}
                            </span>
                            {ann.pinned && (
                              <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#C2410C]">
                                <Pin className="h-3.5 w-3.5" aria-hidden="true" />
                                הודעה נעוצה
                              </span>
                            )}
                          </div>
                          <div className="space-y-1 sm:col-span-9">
                            <h3 className="text-base font-black text-[#0F0F17]">
                              {ann.title}
                            </h3>
                            <p className="text-sm leading-relaxed text-[#525266]">
                              {ann.body}
                            </p>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </section>

                <section className="space-y-4">
                  <div className="flex items-baseline justify-between border-b border-[#EAE6DF] pb-3">
                    <h2 className="text-xl font-black tracking-tight text-[#0F0F17]">
                      רכישות קבוצתיות פעילות
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('campaigns')}
                      className="min-h-[36px] text-xs font-extrabold text-[#5B2EE6] hover:underline cursor-pointer"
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

            {/* BENEFITS */}
            {activeTab === 'benefits' && (
              <section className="space-y-5">
                <div>
                  <h1 className="text-2xl font-black text-[#0F0F17]">
                    הטבות סטודנטים ושוברי QR
                  </h1>
                  <p className="mt-1 text-sm text-slate-600">
                    מזמינים הטבה בקליק ומקבלים כרטיס דיגיטלי אישי למימוש מיידי.
                  </p>
                </div>
                {filteredBenefits.length === 0 ? (
                  <EmptyState
                    icon={<Gift className="h-6 w-6" />}
                    title="לא נמצאו הטבות תואמות"
                    description="נסו לשנות את מילות החיפוש או חזרו מאוחר יותר."
                  />
                ) : (
                  <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {filteredBenefits.map(renderBenefitCard)}
                  </div>
                )}
              </section>
            )}

            {/* MY ORDERS / QR */}
            {activeTab === 'orders' && (
              <section className="space-y-5">
                <div>
                  <h1 className="text-2xl font-black text-[#0F0F17]">
                    ההזמנות שלי (QR)
                  </h1>
                  <p className="mt-1 text-sm text-slate-600">
                    כל השוברים שהפקת שמורים כאן באופן קבוע וזמינים לסריקה בקופה.
                  </p>
                </div>
                {redemptions.length === 0 ? (
                  <EmptyState
                    icon={<QrCode className="h-6 w-6" />}
                    title="עדיין לא הפקת שוברי הטבה"
                    description="בחרו הטבה זמינה כדי להפיק את כרטיס ה-QR הדיגיטלי הראשון שלכם."
                    action={
                      <button
                        type="button"
                        onClick={() => setActiveTab('benefits')}
                        className="sp-btn-primary px-5 py-2.5 text-sm cursor-pointer"
                      >
                        לצפייה בהטבות
                      </button>
                    }
                  />
                ) : (
                  <div className="grid gap-5 md:grid-cols-2">
                    {redemptions.map((v) => {
                      const isActive = v.status === 'active';
                      return (
                        <article
                          key={v.id}
                          id={`my-voucher-card-${v.id}`}
                          className="sp-card flex min-w-0 flex-col justify-between gap-4 overflow-hidden p-4 sm:flex-row sm:items-center sm:p-5"
                        >
                          <div className="min-w-0 flex-1 space-y-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <VoucherStatusBadge status={v.status} />
                              <span
                                dir="ltr"
                                className="rounded-lg bg-[#F8F6F3] px-2 py-0.5 font-mono text-xs font-black text-[#0F0F17] tabular-nums"
                              >
                                {v.order_code}
                              </span>
                            </div>
                            <h3 className="break-words text-base font-extrabold leading-snug text-[#0F0F17] sm:truncate">
                              {v.benefit_title}
                            </h3>
                            <p className="text-xs font-semibold text-[#525266]">
                              {v.merchant_name} • {v.discount_label}
                            </p>
                            <button
                              id={`open-voucher-btn-${v.id}`}
                              type="button"
                              onClick={() => setActiveVoucherModal(v)}
                              className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-[#EDE7FF] px-3.5 py-2 text-xs font-extrabold text-[#5B2EE6] transition-colors hover:bg-[#6C3DFF] hover:text-white sm:w-auto cursor-pointer"
                            >
                              <QrCode className="h-3.5 w-3.5" />
                              <span>הצג כרטיס QR</span>
                            </button>
                          </div>

                          <button
                            type="button"
                            aria-label={`הצג קוד QR עבור ${v.benefit_title}`}
                            onClick={() => setActiveVoucherModal(v)}
                            className={`self-center shrink-0 rounded-2xl border border-[#EAE6DF] bg-[#F8F6F3] p-2.5 sm:self-auto cursor-pointer ${
                              !isActive ? 'opacity-40 grayscale' : ''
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

            {/* GROUP CAMPAIGNS */}
            {activeTab === 'campaigns' && (
              <section className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h1 className="text-2xl font-black text-[#0F0F17]">
                      רכישות קבוצתיות פעילות
                    </h1>
                    <p className="mt-1 text-sm text-[#525266]">
                      הצטרפו בקליק לקמפיינים קיימים או פתחו בקשת ביקוש חדשה.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDemandModalOpen(true)}
                    className="sp-btn-primary inline-flex items-center gap-1.5 px-4 py-2.5 text-xs cursor-pointer"
                  >
                    <PlusCircle className="h-4 w-4" />
                    <span>פתיחת בקשת ביקוש חדשה</span>
                  </button>
                </div>
                <NonBindingNotice compact />
                {filteredCampaigns.length === 0 ? (
                  <EmptyState
                    icon={<ShoppingBag className="h-6 w-6" />}
                    title={portalCopy.empty_campaigns_title}
                    description={portalCopy.empty_campaigns_description}
                  />
                ) : (
                  <div className="grid gap-5 md:grid-cols-2">
                    {filteredCampaigns.map(renderCampaignCard)}
                  </div>
                )}
              </section>
            )}

            {/* ANNOUNCEMENTS */}
            {activeTab === 'announcements' && (
              <section className="space-y-5">
                <div>
                  <h1 className="text-2xl font-black text-[#0F0F17]">
                    לוח הודעות אגודת הסטודנטים
                  </h1>
                  <p className="mt-1 text-sm text-[#525266]">
                    כל ההודעות והעדכונים הרשמיים בקמפוס {student.campus}.
                  </p>
                </div>
                {filteredAnnouncements.length === 0 ? (
                  <EmptyState
                    icon={<Megaphone className="h-6 w-6" />}
                    title="אין הודעות בלוח כרגע"
                    description="עדכוני אגודת הסטודנטים יופיעו כאן ברגע שיפורסמו."
                  />
                ) : (
                  <div className="space-y-4">
                    {filteredAnnouncements.map((ann) => (
                      <article key={ann.id} className="sp-card overflow-hidden p-6">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="rounded-full bg-[#EDE7FF] px-3 py-1 text-xs font-extrabold text-[#5B2EE6]">
                            {ann.tag}
                          </span>
                          {ann.pinned && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-[#B45309]">
                              <Pin className="h-3.5 w-3.5" />
                              הודעה נעוצה
                            </span>
                          )}
                        </div>
                        <h3 className="mt-3 text-lg font-extrabold text-[#0F0F17]">
                          {ann.title}
                        </h3>
                        <p className="mt-2 text-sm leading-relaxed text-[#525266]">
                          {ann.body}
                        </p>
                        {ann.image_url && (
                          <img
                            src={resolveMediaUrl(ann.image_url)}
                            alt={ann.title}
                            className="mt-4 max-h-64 w-full rounded-2xl object-cover"
                          />
                        )}
                      </article>
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* EVENTS */}
            {activeTab === 'events' && (
              <section className="space-y-5">
                <div>
                  <h1 className="text-2xl font-black text-[#0F0F17]">
                    אירועים בקמפוס
                  </h1>
                  <p className="mt-1 text-sm text-[#525266]">
                    ירידים, הופעות, סדנאות ומפגשים בקמפוס {student.campus}.
                  </p>
                </div>
                {filteredEvents.length === 0 ? (
                  <EmptyState
                    icon={<Calendar className="h-6 w-6" />}
                    title="אין אירועים קרובים כרגע"
                    description="אירועי האגודה הקרובים יתפרסמו כאן בקרוב."
                  />
                ) : (
                  <div className="grid gap-5 md:grid-cols-2">
                    {filteredEvents.map((ev) => (
                      <article key={ev.id} className="sp-card overflow-hidden">
                        {ev.image_url && (
                          <img
                            src={resolveMediaUrl(ev.image_url)}
                            alt={ev.title}
                            className="h-44 w-full object-cover"
                          />
                        )}
                        <div className="p-5">
                          <p className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#5B2EE6]">
                            <Calendar className="h-3.5 w-3.5" />
                            <span>{ev.date_text}</span>
                          </p>
                          <h3 className="mt-2 text-lg font-extrabold text-[#0F0F17]">
                            {ev.title}
                          </h3>
                          {ev.description && (
                            <p className="mt-1.5 text-sm leading-relaxed text-[#525266]">
                              {ev.description}
                            </p>
                          )}
                          <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold text-[#525266]">
                            <MapPin className="h-4 w-4 text-[#525266]" />
                            <span>{ev.location}</span>
                          </p>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* PROFILE */}
            {activeTab === 'profile' && (
              <section className="max-w-2xl space-y-6">
                <div>
                  <h1 className="text-2xl font-black text-[#0F0F17]">
                    הפרופיל שלי
                  </h1>
                  <p className="mt-1 text-sm text-[#525266]">
                    פרטי חשבון הסטודנט, סטטוס אימות אקדמי, שינוי שם והחלפת סיסמה.
                  </p>
                </div>

                <div className="sp-card p-6 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EAE6DF] pb-4">
                    <div>
                      <p className="text-lg font-black text-[#0F0F17]">
                        {student.full_name}
                      </p>
                      <p dir="ltr" className="text-right text-xs text-[#525266]">
                        {student.email}
                      </p>
                    </div>
                    {student.is_verified ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-extrabold text-[#047857]">
                        <BadgeCheck className="h-4 w-4" />
                        סטודנט מאומת
                      </span>
                    ) : (
                      <span className="rounded-full bg-[#F8F6F3] px-3 py-1 text-xs font-bold text-[#525266]">
                        חשבון סטודנט פעיל
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="rounded-2xl bg-[#F8F6F3] p-3.5">
                      <p className="text-[11px] font-bold text-[#525266]">מוסד לימודים</p>
                      <p className="mt-1 text-xs font-extrabold text-[#0F0F17]">
                        {student.campus}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-[#EDE7FF]/70 p-3.5">
                      <p className="text-[11px] font-bold text-[#5B2EE6]">שוברים שהופקו</p>
                      <p className="mt-1 text-xl font-black text-[#5B2EE6] tabular-nums">
                        {redemptions.length}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-emerald-50 p-3.5">
                      <p className="text-[11px] font-bold text-[#047857]">קמפיינים שלי</p>
                      <p className="mt-1 text-xl font-black text-[#047857] tabular-nums">
                        {campaigns.filter((c) => c.is_joined).length}
                      </p>
                    </div>
                  </div>

                  <form onSubmit={handleSaveProfile} className="space-y-4 pt-2">
                    <div>
                      <label
                        htmlFor="profile-fullname-input"
                        className="mb-1.5 block text-xs font-bold text-[#0F0F17]"
                      >
                        שם מלא לתצוגה על שוברי QR
                      </label>
                      <input
                        id="profile-fullname-input"
                        required
                        minLength={2}
                        value={profileName}
                        onChange={(e) => setProfileNameDraft(e.target.value)}
                        className="sp-input"
                      />
                    </div>
                    <button
                      id="profile-save-btn"
                      type="submit"
                      disabled={savingProfile}
                      className="sp-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-xs cursor-pointer"
                    >
                      {savingProfile ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Save className="h-3.5 w-3.5" />
                      )}
                      <span>שמירת שינויים</span>
                    </button>
                  </form>
                </div>

                {/* Self-Service Password Change */}
                <div className="sp-card p-6 space-y-4">
                  <div className="flex items-center gap-2">
                    <KeyRound className="h-5 w-5 text-[#6C3DFF]" />
                    <h2 className="text-lg font-black text-[#0F0F17]">
                      אבטחה והחלפת סיסמה
                    </h2>
                  </div>
                  <p className="text-xs text-[#525266]">
                    הזינו את הסיסמה הנוכחית ואת הסיסמה החדשה (לפחות 8 תווים, כולל אות אחת וספרה אחת לפחות). לאחר העדכון תנותקו מכל המכשירים ותתבקשו להתחבר מחדש.
                  </p>
                  <form onSubmit={handleChangePassword} className="space-y-3.5">
                    <div>
                      <label
                        htmlFor="profile-current-password"
                        className="mb-1 block text-xs font-bold text-[#0F0F17]"
                      >
                        סיסמה נוכחית
                      </label>
                      <input
                        id="profile-current-password"
                        type="password"
                        required
                        autoComplete="current-password"
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        className="sp-input"
                      />
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="profile-new-password"
                          className="mb-1 block text-xs font-bold text-[#0F0F17]"
                        >
                          סיסמה חדשה
                        </label>
                        <input
                          id="profile-new-password"
                          type="password"
                          required
                          minLength={8}
                          autoComplete="new-password"
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          className="sp-input"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="profile-confirm-password"
                          className="mb-1 block text-xs font-bold text-[#0F0F17]"
                        >
                          אימות סיסמה חדשה
                        </label>
                        <input
                          id="profile-confirm-password"
                          type="password"
                          required
                          minLength={8}
                          autoComplete="new-password"
                          value={confirmNewPassword}
                          onChange={(e) => setConfirmNewPassword(e.target.value)}
                          className="sp-input"
                        />
                      </div>
                    </div>
                    <button
                      id="profile-change-password-btn"
                      type="submit"
                      disabled={changingPassword}
                      className="sp-btn-secondary inline-flex items-center gap-2 px-5 py-2.5 text-xs cursor-pointer"
                    >
                      {changingPassword ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>עדכון סיסמה</span>
                    </button>
                  </form>
                </div>

                {/* Right to Account Deletion (Israeli Privacy Law Amendment 13) */}
                <div className="rounded-3xl border border-red-200 bg-red-50/40 p-6 space-y-3">
                  <div className="flex items-center gap-2 text-[#B91C1C]">
                    <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden="true" />
                    <h2 className="text-lg font-black">מחיקת החשבון שלי</h2>
                  </div>
                  <p className="text-xs leading-relaxed text-[#525266]">
                    בהתאם לחוק הגנת הפרטיות, באפשרותך למחוק את חשבונך ואת פרטיך
                    האישיים (שם, אימייל, בקשות ביקוש ושוברי QR) מהמערכת לצמיתות.
                    פעולה זו בלתי הפיכה.
                  </p>
                  <button
                    id="profile-open-delete-btn"
                    type="button"
                    onClick={() => setDeleteModalOpen(true)}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-red-300 bg-white px-5 py-2 text-xs font-extrabold text-[#B91C1C] transition-colors hover:bg-red-50 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                    <span>מחיקת החשבון שלי לצמיתות</span>
                  </button>
                </div>
              </section>
            )}
          </>
        )}
      </div>

      {/* Create New Demand Request Modal */}
      {demandModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="demand-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F0F17]/60 p-3 sm:p-4 backdrop-blur-xs"
          onClick={() => setDemandModalOpen(false)}
        >
          <div
            ref={demandModalRef}
            tabIndex={-1}
            className="flex max-h-[90dvh] w-[calc(100%-0.5rem)] max-w-lg flex-col overflow-hidden rounded-3xl border border-[#EAE6DF] bg-white shadow-2xl focus:outline-none"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#EAE6DF] px-5 py-4 sm:px-6">
              <h2 id="demand-modal-title" className="text-lg font-black text-[#0F0F17]">
                פתיחת בקשת ביקוש חדשה
              </h2>
              <button
                type="button"
                aria-label="סגור חלון פתיחת בקשת ביקוש"
                onClick={() => setDemandModalOpen(false)}
                className="flex h-11 w-11 items-center justify-center rounded-xl text-[#525266] hover:bg-[#F8F6F3] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="overflow-y-auto px-5 py-4 sm:px-6">
              <NonBindingNotice compact />
              <form onSubmit={handleCreateDemand} className="mt-4 space-y-3.5">
                <input
                  required
                  minLength={3}
                  aria-label="שם המוצר או השירות המבוקש"
                  value={demandTitle}
                  onChange={(e) => setDemandTitle(e.target.value)}
                  placeholder="מה המוצר או השירות המבוקש? *"
                  className="sp-input"
                />
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <select
                    aria-label="קטגוריה"
                    value={demandCategory}
                    onChange={(e) => setDemandCategory(e.target.value)}
                    className="sp-input text-sm"
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    required
                    min={1}
                    aria-label="תקציב יעד בשקלים"
                    value={demandBudget}
                    onChange={(e) => setDemandBudget(e.target.value)}
                    placeholder="תקציב יעד (₪) *"
                    className="sp-input"
                  />
                </div>
                <input
                  type="number"
                  min={5}
                  max={5000}
                  aria-label="יעד סטודנטים מתעניינים"
                  value={demandThreshold}
                  onChange={(e) => setDemandThreshold(e.target.value)}
                  placeholder="יעד סטודנטים מתעניינים (ברירת מחדל 50)"
                  className="sp-input"
                />
                <textarea
                  rows={3}
                  aria-label="העדפות ודגשים"
                  value={demandNotes}
                  onChange={(e) => setDemandNotes(e.target.value)}
                  placeholder="העדפות ודגשים (אופציונלי)"
                  className="sp-input resize-none"
                />
                <div className="sp-safe-bottom flex flex-wrap justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setDemandModalOpen(false)}
                    className="sp-btn-secondary min-h-[44px] px-4 py-2 text-xs cursor-pointer"
                  >
                    ביטול
                  </button>
                  <button
                    type="submit"
                    disabled={creatingDemand}
                    className="sp-btn-primary inline-flex min-h-[44px] items-center gap-1.5 px-5 py-2 text-xs cursor-pointer"
                  >
                    {creatingDemand && (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    )}
                    <span>פתח קמפיין ביקוש</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Permanent Account Deletion Modal */}
      {deleteModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-account-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F0F17]/65 p-3 sm:p-4 backdrop-blur-xs"
          onClick={() => {
            if (!deletingAccount) {
              setDeleteModalOpen(false);
              setDeletePassword('');
            }
          }}
        >
          <div
            ref={deleteModalRef}
            tabIndex={-1}
            className="flex max-h-[90dvh] w-[calc(100%-0.5rem)] max-w-md flex-col overflow-hidden rounded-3xl border border-red-200 bg-white shadow-2xl focus:outline-none"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex shrink-0 items-start justify-between gap-3 border-b border-red-100 px-5 py-4 sm:px-6">
              <div className="flex items-center gap-2.5 text-[#B91C1C]">
                <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden="true" />
                <h2 id="delete-account-modal-title" className="text-lg font-black">
                  אישור מחיקת חשבון לצמיתות
                </h2>
              </div>
              <button
                type="button"
                aria-label="סגור חלון מחיקת חשבון"
                disabled={deletingAccount}
                onClick={() => {
                  setDeleteModalOpen(false);
                  setDeletePassword('');
                }}
                className="flex h-11 w-11 items-center justify-center rounded-xl text-[#525266] hover:bg-[#F8F6F3] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="space-y-4 overflow-y-auto px-5 py-4 sm:px-6">
              <p className="text-xs leading-relaxed text-[#525266]">
                פעולה זו תמחק לצמיתות את חשבונך ({student.email}), את בקשות הביקוש
                ואת כל שוברי ההטבה המשויכים אליו. הזינו את הסיסמה הנוכחית שלכם כדי
                לאשר.
              </p>
              <form onSubmit={handleDeleteOwnAccount} className="space-y-4">
                <div>
                  <label
                    htmlFor="delete-account-password"
                    className="mb-1 block text-xs font-bold text-[#0F0F17]"
                  >
                    סיסמה נוכחית לאימות
                  </label>
                  <input
                    id="delete-account-password"
                    type="password"
                    required
                    autoComplete="current-password"
                    value={deletePassword}
                    onChange={(e) => setDeletePassword(e.target.value)}
                    className="sp-input"
                  />
                </div>
                <div className="sp-safe-bottom flex flex-wrap justify-end gap-2">
                  <button
                    type="button"
                    disabled={deletingAccount}
                    onClick={() => {
                      setDeleteModalOpen(false);
                      setDeletePassword('');
                    }}
                    className="sp-btn-secondary min-h-[44px] px-4 py-2 text-xs cursor-pointer"
                  >
                    ביטול
                  </button>
                  <button
                    id="confirm-delete-account-btn"
                    type="submit"
                    disabled={deletingAccount || !deletePassword}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#B91C1C] px-5 py-2 text-xs font-extrabold text-white transition-colors hover:bg-[#991B1B] disabled:opacity-50 cursor-pointer"
                  >
                    {deletingAccount && (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    )}
                    <span>מחק חשבון לצמיתות</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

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

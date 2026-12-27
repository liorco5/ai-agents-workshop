import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Ban,
  BarChart3,
  Bot,
  Building2,
  CheckCircle2,
  ClipboardList,
  Copy,
  Download,
  Eye,
  Gift,
  Home,
  KeyRound,
  Palette,
  PauseCircle,
  Pencil,
  PlayCircle,
  Plus,
  QrCode,
  Save,
  Search,
  Settings,
  Shield,
  ShoppingBag,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { listCampaigns } from '../api/campaigns';
import {
  adminDeleteCampaign,
  adminUpdateCampaign,
  bulkDeleteUsers,
  createBenefit,
  createCampus,
  deleteBenefit,
  deleteCampusSafe,
  deleteUser,
  downloadCsvExport,
  fetchAdminOverview,
  fetchAuditLogs,
  listAllUsers,
  listBenefits,
  listCampuses,
  listRedemptions,
  resetUserPassword,
  revokeVoucher,
  updateBenefit,
  updateCampus,
  updateUserRole,
  updateUserStatus,
  verifyVoucher,
  type PasswordResetResult,
} from '../api/portal';
import { AiCommandCenter } from '../components/admin/AiCommandCenter';
import { SiteCmsEditor } from '../components/admin/SiteCmsEditor';
import { ConfirmModal } from '../components/common/ConfirmModal';
import { ImageUploader } from '../components/common/ImageUploader';
import { EmptyState, TableSkeleton } from '../components/common/Skeleton';
import { StatusBadge } from '../components/common/StatusBadge';
import {
  PortalLayout,
  type SidebarNavItem,
} from '../components/layout/PortalLayout';
import { VoucherStatusBadge } from '../components/portal/DigitalVoucherModal';
import { QrCameraScanner } from '../components/portal/QrCameraScanner';
import { useAuth } from '../context/authContextStore';
import { useToast } from '../context/toastStore';
import { useFocusTrap } from '../hooks/useFocusTrap';
import type {
  AdminOverview,
  AuditLogPage,
  Benefit,
  Campaign,
  CampaignStatus,
  Campus,
  Student,
  UserRole,
  VoucherRedemption,
  VoucherStatus,
  VoucherVerifyResponse,
} from '../types';

type AdminSection =
  | 'dashboard'
  | 'agents'
  | 'cms'
  | 'campuses'
  | 'users'
  | 'content'
  | 'vouchers'
  | 'audit'
  | 'settings';

const VALID_SECTIONS = new Set<AdminSection>([
  'dashboard',
  'agents',
  'cms',
  'campuses',
  'users',
  'content',
  'vouchers',
  'audit',
  'settings',
]);

export function AdminDashboardPage() {
  const { student, refreshProfile } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const { section } = useParams<{ section?: string }>();

  const activeTab: AdminSection =
    section && VALID_SECTIONS.has(section as AdminSection)
      ? (section as AdminSection)
      : 'dashboard';

  const setActiveTab = (next: AdminSection) => {
    navigate(next === 'dashboard' ? '/admin' : `/admin/${next}`);
  };

  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [campuses, setCampuses] = useState<Campus[]>([]);
  const [users, setUsers] = useState<Student[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [benefits, setBenefits] = useState<Benefit[]>([]);
  const [redemptions, setRedemptions] = useState<VoucherRedemption[]>([]);
  const [auditPage, setAuditPage] = useState<AuditLogPage | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  // Filters & Bulk Selection
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState<UserRole | ''>('');
  const [userCampusFilter, setUserCampusFilter] = useState<number | ''>('');
  const [selectedUserIds, setSelectedUserIds] = useState<number[]>([]);
  const selectAllRef = useRef<HTMLInputElement | null>(null);
  const mobileSelectAllRef = useRef<HTMLInputElement | null>(null);

  const [voucherSearch, setVoucherSearch] = useState('');
  const [voucherStatusFilter, setVoucherStatusFilter] = useState<VoucherStatus | ''>('');

  const [auditPageNum, setAuditPageNum] = useState(1);
  const [auditEntityFilter, setAuditEntityFilter] = useState('');
  const [auditActorFilter, setAuditActorFilter] = useState('');

  // Admin QR Verify & One-Time Password Reset Modal
  const [adminVerifyCode, setAdminVerifyCode] = useState('');
  const [adminVerifyResult, setAdminVerifyResult] =
    useState<VoucherVerifyResponse | null>(null);
  const [passwordResetModal, setPasswordResetModal] =
    useState<PasswordResetResult | null>(null);
  const tempPasswordModalRef = useFocusTrap<HTMLDivElement>(
    Boolean(passwordResetModal),
    () => setPasswordResetModal(null),
  );

  // Confirm Modal (supports typed match & reason)
  const [confirmModal, setConfirmModal] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    tone?: 'danger' | 'warning';
    confirmTextToMatch?: string;
    confirmInputLabel?: string;
    reasonPromptLabel?: string;
    onConfirm: (reason?: string) => Promise<void>;
  } | null>(null);

  // Create Campus Form
  const [newCampusName, setNewCampusName] = useState('');
  const [newCampusCode, setNewCampusCode] = useState('');
  const [newPrimary, setNewPrimary] = useState('#6C3DFF');
  const [newSecondary, setNewSecondary] = useState('#A855F7');
  const [newBannerTitle, setNewBannerTitle] = useState('');
  const [newBannerSubtitle, setNewBannerSubtitle] = useState('');
  const [newBannerImage, setNewBannerImage] = useState('');

  // Editable Campus Drafts
  const [campusDrafts, setCampusDrafts] = useState<
    Record<
      number,
      {
        name: string;
        code: string;
        primary_color: string;
        secondary_color: string;
        banner_title: string;
      }
    >
  >({});

  // Editable User Drafts
  const [roleDrafts, setRoleDrafts] = useState<
    Record<number, { role: UserRole; campus_id: number | null }>
  >({});

  // Create Global/Campus Benefit Form
  const [benTitle, setBenTitle] = useState('');
  const [benMerchant, setBenMerchant] = useState('');
  const [benCategory, setBenCategory] = useState('כללי');
  const [benDiscount, setBenDiscount] = useState('');
  const [benPrice, setBenPrice] = useState('0');
  const [benOrig, setBenOrig] = useState('0');
  const [benCampusId, setBenCampusId] = useState<string>('');
  const [benDesc, setBenDesc] = useState('');
  const [benImage, setBenImage] = useState('');

  const reloadCoreData = useCallback(async () => {
    const [ov, cmp, usr, camp, ben, red] = await Promise.all([
      fetchAdminOverview(),
      listCampuses(true),
      listAllUsers(),
      listCampaigns(),
      listBenefits(undefined, true),
      listRedemptions(),
    ]);
    setOverview(ov);
    setCampuses(cmp);
    setUsers(usr);
    setCampaigns(camp.items);
    setBenefits(ben);
    setRedemptions(red);

    const cDrafts: typeof campusDrafts = {};
    cmp.forEach((c) => {
      cDrafts[c.id] = {
        name: c.name,
        code: c.code,
        primary_color: c.primary_color,
        secondary_color: c.secondary_color,
        banner_title: c.banner_title,
      };
    });
    setCampusDrafts(cDrafts);

    const uDrafts: typeof roleDrafts = {};
    usr.forEach((u) => {
      uDrafts[u.id] = { role: u.role, campus_id: u.campus_id };
    });
    setRoleDrafts(uDrafts);
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchAdminOverview(),
      listCampuses(true),
      listAllUsers(),
      listCampaigns(),
      listBenefits(undefined, true),
      listRedemptions(),
    ])
      .then(([ov, cmp, usr, camp, ben, red]) => {
        if (!active) return;
        setOverview(ov);
        setCampuses(cmp);
        setUsers(usr);
        setCampaigns(camp.items);
        setBenefits(ben);
        setRedemptions(red);

        const cDrafts: Record<
          number,
          {
            name: string;
            code: string;
            primary_color: string;
            secondary_color: string;
            banner_title: string;
          }
        > = {};
        cmp.forEach((c) => {
          cDrafts[c.id] = {
            name: c.name,
            code: c.code,
            primary_color: c.primary_color,
            secondary_color: c.secondary_color,
            banner_title: c.banner_title,
          };
        });
        setCampusDrafts(cDrafts);

        const uDrafts: Record<number, { role: UserRole; campus_id: number | null }> =
          {};
        usr.forEach((u) => {
          uDrafts[u.id] = { role: u.role, campus_id: u.campus_id };
        });
        setRoleDrafts(uDrafts);
      })
      .catch(() => {
        if (active) toast.error('שגיאה בטעינת נתוני מערכת');
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [toast]);

  useEffect(() => {
    if (activeTab !== 'audit') return;
    let active = true;
    fetchAuditLogs({
      page: auditPageNum,
      page_size: 15,
      entity_type: auditEntityFilter || undefined,
      actor_email: auditActorFilter || undefined,
    })
      .then((res) => {
        if (active) setAuditPage(res);
      })
      .catch(() => {
        if (active) toast.error('שגיאה בטעינת יומן הפעילות');
      });
    return () => {
      active = false;
    };
  }, [activeTab, auditPageNum, auditEntityFilter, auditActorFilter, toast]);

  if (!student) return null;

  const navItems: SidebarNavItem[] = [
    {
      id: 'dashboard',
      label: 'דשבורד מערכת',
      icon: <BarChart3 className="h-4 w-4" />,
    },
    {
      id: 'agents',
      label: 'מרכז הסוכנים (AI)',
      icon: <Bot className="h-4 w-4" />,
    },
    {
      id: 'cms',
      label: 'עיצוב ותוכן האתר',
      icon: <Palette className="h-4 w-4" />,
    },
    {
      id: 'campuses',
      label: 'ניהול מוסדות אקדמיים',
      badge: campuses.length,
      icon: <Building2 className="h-4 w-4" />,
    },
    {
      id: 'users',
      label: 'משתמשים והרשאות',
      badge: users.length,
      icon: <Users className="h-4 w-4" />,
    },
    {
      id: 'content',
      label: 'הטבות וקמפיינים',
      badge: benefits.length + campaigns.length,
      icon: <Gift className="h-4 w-4" />,
    },
    {
      id: 'vouchers',
      label: 'שוברים ומימושים',
      badge: redemptions.length,
      icon: <QrCode className="h-4 w-4" />,
    },
    {
      id: 'audit',
      label: 'יומן פעילות (Audit Log)',
      icon: <ClipboardList className="h-4 w-4" />,
    },
    {
      id: 'settings',
      label: 'הגדרות מערכת',
      icon: <Settings className="h-4 w-4" />,
    },
  ];

  // Filtered Views
  const filteredUsers = users.filter((u) => {
    if (userRoleFilter && u.role !== userRoleFilter) return false;
    if (userCampusFilter && u.campus_id !== userCampusFilter) return false;
    if (userSearch.trim()) {
      const q = userSearch.trim().toLowerCase();
      if (
        !u.full_name.toLowerCase().includes(q) &&
        !u.email.toLowerCase().includes(q)
      ) {
        return false;
      }
    }
    return true;
  });

  const selectableFilteredUsers = filteredUsers.filter((u) => u.id !== student.id);
  const selectableIdSet = new Set(selectableFilteredUsers.map((u) => u.id));
  const selectedVisibleIds = selectedUserIds.filter((id) => selectableIdSet.has(id));
  const allVisibleSelected =
    selectableFilteredUsers.length > 0 &&
    selectedVisibleIds.length === selectableFilteredUsers.length;
  const someVisibleSelected =
    selectedVisibleIds.length > 0 && !allVisibleSelected;

  const setSelectAllInputRef = (node: HTMLInputElement | null) => {
    selectAllRef.current = node;
    if (node) node.indeterminate = someVisibleSelected;
  };
  const setMobileSelectAllInputRef = (node: HTMLInputElement | null) => {
    mobileSelectAllRef.current = node;
    if (node) node.indeterminate = someVisibleSelected;
  };

  const toggleSelectUser = (userId: number) => {
    if (userId === student.id) return;
    setSelectedUserIds((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId],
    );
  };

  const toggleSelectAllVisible = () => {
    if (allVisibleSelected) {
      setSelectedUserIds([]);
    } else {
      setSelectedUserIds(selectableFilteredUsers.map((u) => u.id));
    }
  };

  const openBulkDeleteModal = () => {
    if (selectedVisibleIds.length === 0) return;
    const selectedRows = users.filter((u) => selectedVisibleIds.includes(u.id));
    const sampleEmails = selectedRows
      .slice(0, 5)
      .map((u) => `• ${u.email}`)
      .join('\n');
    const extraCount = selectedRows.length - Math.min(selectedRows.length, 5);
    const summaryText =
      `האם למחוק לצמיתות ${selectedVisibleIds.length} משתמשים נבחרים?\n` +
      `פעולה זו תסיר את החשבונות, בקשות הביקוש ושוברי ה-QR המשויכים אליהם ואינה ניתנת לביטול.\n\n` +
      sampleEmails +
      (extraCount > 0 ? `\n...ועוד ${extraCount} משתמשים נוספים` : '');

    setConfirmModal({
      title: `מחיקת ${selectedVisibleIds.length} משתמשים לצמיתות`,
      description: summaryText,
      confirmLabel: `מחק ${selectedVisibleIds.length} משתמשים`,
      tone: 'danger',
      onConfirm: async () => {
        const res = await bulkDeleteUsers(selectedVisibleIds);
        const deletedSet = new Set(res.deleted_ids);
        setUsers((prev) => prev.filter((x) => !deletedSet.has(x.id)));
        setSelectedUserIds([]);
        await reloadCoreData();
        toast.success(`נמחקו ${res.deleted_count} משתמשים לצמיתות`);
      },
    });
  };

  const filteredVouchers = redemptions.filter((v) => {
    if (voucherStatusFilter && v.status !== voucherStatusFilter) return false;
    if (voucherSearch.trim()) {
      const q = voucherSearch.trim().toLowerCase();
      if (
        !v.order_code.toLowerCase().includes(q) &&
        !v.student_email.toLowerCase().includes(q) &&
        !v.student_name.toLowerCase().includes(q) &&
        !v.merchant_name.toLowerCase().includes(q)
      ) {
        return false;
      }
    }
    return true;
  });

  // --- Campus Actions ---
  const handleAddCampus = async (e: FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const created = await createCampus({
        name: newCampusName,
        code: newCampusCode,
        primary_color: newPrimary,
        secondary_color: newSecondary,
        banner_title: newBannerTitle || `קהילת הסטודנטים של ${newCampusName}`,
        banner_subtitle:
          newBannerSubtitle || 'הטבות בלעדיות, רכישות קבוצתיות ועדכוני האגודה.',
        banner_image_url: newBannerImage || undefined,
      });
      await reloadCoreData();
      setNewCampusName('');
      setNewCampusCode('');
      setNewBannerTitle('');
      setNewBannerSubtitle('');
      setNewBannerImage('');
      toast.success(`המוסד "${created.name}" נוסף בהצלחה`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'שגיאה ביצירת מוסד אקדמי');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveCampus = async (campusId: number) => {
    const draft = campusDrafts[campusId];
    if (!draft) return;
    setIsSaving(true);
    try {
      await updateCampus(campusId, draft);
      await reloadCoreData();
      await refreshProfile();
      toast.success('פרטי ומיתוג המוסד עודכנו');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'שגיאה בעדכון המוסד');
    } finally {
      setIsSaving(false);
    }
  };

  // --- User Actions ---
  const handleSaveUserRole = async (userId: number) => {
    const draft = roleDrafts[userId];
    if (!draft) return;
    setIsSaving(true);
    try {
      const updated = await updateUserRole(userId, {
        role: draft.role,
        campus_id: draft.campus_id ?? undefined,
      });
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      toast.success(`הרשאות ${updated.full_name} עודכנו בהצלחה`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'שגיאה בעדכון תפקיד');
    } finally {
      setIsSaving(false);
    }
  };

  // --- Benefit Actions ---
  const handleCreateBenefit = async (e: FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const created = await createBenefit({
        title: benTitle,
        merchant_name: benMerchant,
        category: benCategory,
        discount_label: benDiscount,
        price: Number(benPrice) || 0,
        original_price: Number(benOrig) || 0,
        description: benDesc,
        image_url: benImage || undefined,
        campus_id: benCampusId ? Number(benCampusId) : null,
      });
      setBenefits((prev) => [created, ...prev]);
      setBenTitle('');
      setBenMerchant('');
      setBenDiscount('');
      setBenPrice('0');
      setBenOrig('0');
      setBenDesc('');
      setBenImage('');
      toast.success('ההטבה פורסמה בהצלחה');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'שגיאה ביצירת ההטבה');
    } finally {
      setIsSaving(false);
    }
  };

  const handleAdminVerifyVoucher = async (
    markRedeemed: boolean,
    overrideCode?: string,
  ) => {
    const rawCode = (overrideCode ?? adminVerifyCode).trim();
    if (!rawCode) return;
    if (overrideCode) setAdminVerifyCode(rawCode);
    setIsSaving(true);
    try {
      const payload = rawCode.startsWith('SPV1.')
        ? { qr_token: rawCode, mark_redeemed: markRedeemed }
        : { order_code: rawCode.toUpperCase(), mark_redeemed: markRedeemed };
      const res = await verifyVoucher(payload);
      setAdminVerifyResult(res);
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
      await downloadCsvExport(kind);
      toast.success('קובץ ה-CSV הורד בהצלחה (מוכן לפתיחה ב-Excel)');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'שגיאה בייצוא הנתונים');
    }
  };

  return (
    <PortalLayout
      workspaceLabel="Super Admin Console"
      roleLabel="מנהל מערכת"
      sidebarTheme="executive"
      navItems={navItems}
      activeNavId={activeTab}
      onSelectNav={(id) => setActiveTab(id as AdminSection)}
      managementSwitch={{
        label: 'תצוגת פורטל סטודנט',
        description: 'מעבר לאזור הסטודנטים',
        to: '/portal',
        icon: <Home className="h-4 w-4" />,
      }}
      topBarContent={
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-black text-[#0F0F17] sm:text-xl">
              קונסולת ניהול ראשית — Student Power
            </h1>
            <p className="text-xs text-[#525266]">
              שליטה מרכזית במוסדות, הרשאות, שוברים, קמפיינים ויומן ביקורת
            </p>
          </div>
          <span className="hidden items-center gap-1.5 rounded-full bg-[#EDE7FF] px-3.5 py-1 text-xs font-extrabold text-[#5B2EE6] sm:inline-flex">
            <Shield className="h-3.5 w-3.5" />
            <span>Super Admin</span>
          </span>
        </div>
      }
    >
      <div className="space-y-6">
        {isLoading ? (
          <TableSkeleton rows={6} />
        ) : (
          <>
            {/* SYSTEM DASHBOARD KPIs */}
            {activeTab === 'dashboard' && overview && (
              <div className="space-y-8">
                {/* Open Hairline-Divided Executive KPI Strip */}
                <div className="grid grid-cols-2 divide-x divide-x-reverse divide-[#EAE6DF] border-y border-[#EAE6DF] lg:grid-cols-4">
                  {[
                    {
                      label: 'משתמשים פעילים / סה״כ',
                      value: `${overview.active_users} / ${overview.total_users}`,
                      icon: <Users className="h-4 w-4 text-[#6C3DFF]" />,
                    },
                    {
                      label: 'קמפוסים פעילים',
                      value: `${overview.active_campuses} / ${overview.total_campuses}`,
                      icon: <Building2 className="h-4 w-4 text-[#6C3DFF]" />,
                    },
                    {
                      label: 'קמפיינים וביקושים',
                      value: `${overview.total_campaigns} (${overview.total_demands})`,
                      icon: <ShoppingBag className="h-4 w-4 text-[#6C3DFF]" />,
                    },
                    {
                      label: 'שוברי QR (מומשו / סה״כ)',
                      value: `${overview.redeemed_vouchers} / ${overview.total_redemptions}`,
                      icon: <QrCode className="h-4 w-4 text-[#6C3DFF]" />,
                    },
                  ].map((kpi, idx) => (
                    <div
                      key={kpi.label}
                      className={`px-4 py-5 ${
                        idx >= 2 ? 'border-t border-[#EAE6DF] lg:border-t-0' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-extrabold text-[#525266]">
                          {kpi.label}
                        </p>
                        {kpi.icon}
                      </div>
                      <p
                        dir="ltr"
                        className="mt-2 inline-block text-2xl font-black text-[#0F0F17] tabular-nums"
                      >
                        {kpi.value}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Per-Campus Breakdown Table */}
                <div className="sp-card overflow-hidden">
                  <div className="border-b border-[#EAE6DF] px-6 py-4">
                    <h2 className="text-base font-black text-[#0F0F17]">
                      פילוח פעילות לפי מוסד אקדמי
                    </h2>
                  </div>
                  {/* Mobile Editorial Cards */}
                  <div className="divide-y divide-[#EAE6DF] md:hidden">
                    {overview.campus_breakdown.map((row) => (
                      <article key={row.campus_id} className="space-y-2.5 p-4">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex min-w-0 items-center gap-2 font-extrabold text-[#0F0F17]">
                            <span
                              aria-hidden="true"
                              className="h-3 w-3 shrink-0 rounded-full"
                              style={{ backgroundColor: row.primary_color }}
                            />
                            <span className="truncate text-sm">{row.campus_name}</span>
                          </span>
                          {row.is_active ? (
                            <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-extrabold text-[#047857]">
                              פעיל
                            </span>
                          ) : (
                            <span className="shrink-0 rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-extrabold text-[#B91C1C]">
                              מושעה
                            </span>
                          )}
                        </div>
                        <div className="grid grid-cols-3 gap-2 rounded-2xl bg-[#F8F6F3] p-2.5 text-center text-xs">
                          <div>
                            <p className="text-[11px] font-bold text-[#525266]">סטודנטים</p>
                            <p className="mt-0.5 font-black text-[#0F0F17] tabular-nums">{row.student_count}</p>
                          </div>
                          <div>
                            <p className="text-[11px] font-bold text-[#525266]">שוברים</p>
                            <p className="mt-0.5 font-black text-[#0F0F17] tabular-nums">{row.voucher_count}</p>
                          </div>
                          <div>
                            <p className="text-[11px] font-bold text-[#525266]">מומשו</p>
                            <p className="mt-0.5 font-black text-[#5B2EE6] tabular-nums">{row.redeemed_count}</p>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>

                  {/* Desktop Table */}
                  <div className="hidden overflow-x-auto md:block" tabIndex={0}>
                    <table className="w-full text-right text-sm">
                      <thead className="bg-[#F8F6F3] text-xs font-extrabold text-[#525266]">
                        <tr>
                          <th className="px-5 py-3.5">מוסד אקדמי</th>
                          <th className="px-5 py-3.5">קוד</th>
                          <th className="px-5 py-3.5">סטטוס</th>
                          <th className="px-5 py-3.5">סטודנטים</th>
                          <th className="px-5 py-3.5">שוברים שהופקו</th>
                          <th className="px-5 py-3.5">שוברים שמומשו</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EAE6DF]">
                        {overview.campus_breakdown.map((row) => (
                          <tr key={row.campus_id}>
                            <td className="px-5 py-3.5 font-bold text-[#0F0F17]">
                              <span className="inline-flex items-center gap-2">
                                <span
                                  aria-hidden="true"
                                  className="h-3 w-3 rounded-full"
                                  style={{ backgroundColor: row.primary_color }}
                                />
                                {row.campus_name}
                              </span>
                            </td>
                            <td dir="ltr" className="px-5 py-3.5 text-right font-mono text-xs text-[#525266]">
                              {row.code}
                            </td>
                            <td className="px-5 py-3.5">
                              {row.is_active ? (
                                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-extrabold text-[#047857]">
                                  פעיל
                                </span>
                              ) : (
                                <span className="rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-extrabold text-[#B91C1C]">
                                  מושעה
                                </span>
                              )}
                            </td>
                            <td className="px-5 py-3.5 font-bold tabular-nums">{row.student_count}</td>
                            <td className="px-5 py-3.5 font-bold tabular-nums">{row.voucher_count}</td>
                            <td className="px-5 py-3.5 font-bold text-[#5B2EE6] tabular-nums">
                              {row.redeemed_count}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* CAMPUS LIFECYCLE MANAGEMENT */}
            {activeTab === 'campuses' && (
              <div className="grid gap-6 lg:grid-cols-12">
                <form
                  onSubmit={handleAddCampus}
                  className="sp-card space-y-3.5 p-6 lg:col-span-5"
                >
                  <h2 className="text-lg font-black text-[#0F0F17]">
                    הוספת מוסד אקדמי חדש
                  </h2>
                  <input
                    id="admin-new-campus-name"
                    required
                    value={newCampusName}
                    onChange={(e) => setNewCampusName(e.target.value)}
                    placeholder="שם המוסד האקדמי *"
                    className="sp-input"
                  />
                  <input
                    id="admin-new-campus-code"
                    required
                    dir="ltr"
                    value={newCampusCode}
                    onChange={(e) => setNewCampusCode(e.target.value)}
                    placeholder="slug / code (e.g. technion) *"
                    className="sp-input text-left font-mono"
                  />
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="admin-new-campus-primary-hex"
                        className="mb-1 block text-xs font-bold text-[#525266]"
                      >
                        צבע ראשי
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          aria-label="בחירת צבע ראשי למוסד"
                          value={newPrimary}
                          onChange={(e) => setNewPrimary(e.target.value)}
                          className="h-11 w-11 shrink-0 cursor-pointer rounded-xl border border-[#EAE6DF]"
                        />
                        <input
                          id="admin-new-campus-primary-hex"
                          dir="ltr"
                          aria-label="קוד צבע ראשי (HEX)"
                          value={newPrimary}
                          onChange={(e) => setNewPrimary(e.target.value)}
                          className="sp-input text-left font-mono text-xs"
                        />
                      </div>
                    </div>
                    <div>
                      <label
                        htmlFor="admin-new-campus-secondary-hex"
                        className="mb-1 block text-xs font-bold text-[#525266]"
                      >
                        צבע משני
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          aria-label="בחירת צבע משני למוסד"
                          value={newSecondary}
                          onChange={(e) => setNewSecondary(e.target.value)}
                          className="h-11 w-11 shrink-0 cursor-pointer rounded-xl border border-[#EAE6DF]"
                        />
                        <input
                          id="admin-new-campus-secondary-hex"
                          dir="ltr"
                          aria-label="קוד צבע משני (HEX)"
                          value={newSecondary}
                          onChange={(e) => setNewSecondary(e.target.value)}
                          className="sp-input text-left font-mono text-xs"
                        />
                      </div>
                    </div>
                  </div>
                  <input
                    value={newBannerTitle}
                    onChange={(e) => setNewBannerTitle(e.target.value)}
                    placeholder="כותרת באנר ראשית"
                    className="sp-input"
                  />
                  <textarea
                    rows={2}
                    value={newBannerSubtitle}
                    onChange={(e) => setNewBannerSubtitle(e.target.value)}
                    placeholder="כותרת משנה לבאנר"
                    className="sp-input resize-none"
                  />
                  <ImageUploader
                    label="תמונת באנר (אופציונלי)"
                    value={newBannerImage}
                    onChange={setNewBannerImage}
                  />
                  <button
                    id="admin-create-campus-btn"
                    type="submit"
                    disabled={isSaving}
                    className="sp-btn-primary flex w-full items-center justify-center gap-2 py-3 text-sm cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                    <span>הוסף מוסד אקדמי</span>
                  </button>
                </form>

                <div className="space-y-4 lg:col-span-7">
                  <h2 className="text-lg font-black text-[#0F0F17]">
                    מוסדות אקדמיים קיימים ({campuses.length})
                  </h2>
                  {campuses.map((c) => {
                    const draft = campusDrafts[c.id] || {
                      name: c.name,
                      code: c.code,
                      primary_color: c.primary_color,
                      secondary_color: c.secondary_color,
                      banner_title: c.banner_title,
                    };
                    return (
                      <div key={c.id} className="sp-card overflow-hidden">
                        {/* Campus Brand Color Accent Strip */}
                        <div
                          className="h-2 w-full"
                          style={{
                            background: `linear-gradient(90deg, ${draft.primary_color}, ${draft.secondary_color})`,
                          }}
                        />
                        <div className="space-y-4 p-4 sm:p-5">
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="flex min-w-0 items-center gap-2.5">
                              <span
                                className="h-9 w-9 shrink-0 rounded-xl shadow-xs"
                                style={{
                                  background: `linear-gradient(135deg, ${draft.primary_color}, ${draft.secondary_color})`,
                                }}
                              />
                              <div className="min-w-0">
                                <h3 className="truncate text-base font-extrabold text-[#0F0F17]">
                                  {c.name}
                                </h3>
                                <span dir="ltr" className="text-xs font-mono text-[#525266]">
                                  {c.code}
                                </span>
                              </div>
                              {c.is_active ? (
                                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-extrabold text-[#047857]">
                                  פעיל
                                </span>
                              ) : (
                                <span className="rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-extrabold text-[#B91C1C]">
                                  מושעה
                                </span>
                              )}
                            </div>

                            {/* Super Admin Direct Campus Inspection & Editing */}
                            <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center">
                              <Link
                                id={`admin-view-campus-${c.id}`}
                                to={`/portal?campus_id=${c.id}`}
                                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-[#DDD6FE] bg-[#EDE7FF] px-3.5 py-2 text-xs font-extrabold text-[#5B2EE6] transition-colors hover:bg-[#6C3DFF] hover:text-white"
                              >
                                <Eye className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                <span>צפה כסטודנט</span>
                              </Link>
                              <Link
                                id={`admin-manage-campus-${c.id}`}
                                to={`/union?campus_id=${c.id}`}
                                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-[#13111C] px-3.5 py-2 text-xs font-extrabold text-white transition-colors hover:bg-[#231F36]"
                              >
                                <Pencil className="h-3.5 w-3.5 shrink-0 text-[#C8FF00]" aria-hidden="true" />
                                <span>נהל וערוך קמפוס</span>
                              </Link>
                            </div>
                          </div>

                          <div className="grid gap-3 sm:grid-cols-3">
                            <input
                              aria-label={`כותרת באנר עבור ${c.name}`}
                              value={draft.banner_title}
                              onChange={(e) =>
                                setCampusDrafts((prev) => ({
                                  ...prev,
                                  [c.id]: { ...draft, banner_title: e.target.value },
                                }))
                              }
                              placeholder="כותרת באנר"
                              className="sp-input py-1.5 text-xs"
                            />
                            <div className="flex items-center gap-1.5">
                              <input
                                type="color"
                                aria-label={`צבע ראשי עבור ${c.name}`}
                                value={draft.primary_color}
                                onChange={(e) =>
                                  setCampusDrafts((prev) => ({
                                    ...prev,
                                    [c.id]: { ...draft, primary_color: e.target.value },
                                  }))
                                }
                                className="h-11 w-11 shrink-0 cursor-pointer rounded-lg border border-[#EAE6DF]"
                              />
                              <input
                                dir="ltr"
                                aria-label={`קוד צבע ראשי עבור ${c.name}`}
                                value={draft.primary_color}
                                onChange={(e) =>
                                  setCampusDrafts((prev) => ({
                                    ...prev,
                                    [c.id]: { ...draft, primary_color: e.target.value },
                                  }))
                                }
                                className="sp-input py-1.5 text-left font-mono text-xs"
                              />
                            </div>
                            <div className="flex items-center gap-1.5">
                              <input
                                type="color"
                                aria-label={`צבע משני עבור ${c.name}`}
                                value={draft.secondary_color}
                                onChange={(e) =>
                                  setCampusDrafts((prev) => ({
                                    ...prev,
                                    [c.id]: { ...draft, secondary_color: e.target.value },
                                  }))
                                }
                                className="h-11 w-11 shrink-0 cursor-pointer rounded-lg border border-[#EAE6DF]"
                              />
                              <input
                                dir="ltr"
                                aria-label={`קוד צבע משני עבור ${c.name}`}
                                value={draft.secondary_color}
                                onChange={(e) =>
                                  setCampusDrafts((prev) => ({
                                    ...prev,
                                    [c.id]: { ...draft, secondary_color: e.target.value },
                                  }))
                                }
                                className="sp-input py-1.5 text-left font-mono text-xs"
                              />
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#EAE6DF] pt-3">
                            <button
                              type="button"
                              disabled={isSaving}
                              onClick={() => void handleSaveCampus(c.id)}
                              className="sp-btn-primary inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 px-4 py-2 text-xs sm:flex-initial cursor-pointer"
                            >
                              <Save className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>שמור</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmModal({
                                  title: c.is_active
                                    ? 'השעיית מוסד אקדמי'
                                    : 'הפעלת מוסד אקדמי מחדש',
                                  description: c.is_active
                                    ? `השעיית "${c.name}" תמנע כניסה של סטודנטים ומנהלי אגודה של מוסד זה מבלי למחוק נתונים.`
                                    : `הפעלת "${c.name}" תחזיר את הגישה המלאה לסטודנטים ולמנהלי האגודה.`,
                                  confirmLabel: c.is_active ? 'השעה מוסד' : 'הפעל מוסד',
                                  tone: c.is_active ? 'warning' : 'danger',
                                  onConfirm: async () => {
                                    await updateCampus(c.id, { is_active: !c.is_active });
                                    await reloadCoreData();
                                    toast.success(
                                      c.is_active ? 'המוסד הושעה' : 'המוסד הופעל מחדש',
                                    );
                                  },
                                })
                              }
                              className="sp-btn-secondary inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 px-4 py-2 text-xs sm:flex-initial cursor-pointer"
                            >
                              {c.is_active ? (
                                <>
                                  <PauseCircle className="h-3.5 w-3.5 text-[#D97706]" aria-hidden="true" />
                                  <span>השעה</span>
                                </>
                              ) : (
                                <>
                                  <PlayCircle className="h-3.5 w-3.5 text-[#047857]" aria-hidden="true" />
                                  <span>הפעל</span>
                                </>
                              )}
                            </button>
                            <button
                              id={`admin-delete-campus-${c.id}`}
                              type="button"
                              aria-label={`מחק את ${c.name}`}
                              onClick={() =>
                                setConfirmModal({
                                  title: 'מחיקה בטוחה של מוסד אקדמי',
                                  description:
                                    'פעולה זו תמחק את המוסד, תסיר את ההודעות והאירועים המקומיים ותנתק את המשתמשים המשויכים אליו. פעולה זו בלתי הפיכה.',
                                  confirmLabel: 'מחק מוסד לצמיתות',
                                  tone: 'danger',
                                  confirmTextToMatch: c.name,
                                  confirmInputLabel: 'הקלידו את שם המוסד המדויק לאישור:',
                                  onConfirm: async () => {
                                    await deleteCampusSafe(c.id, c.name);
                                    await reloadCoreData();
                                    toast.success(`המוסד "${c.name}" נמחק בהצלחה`);
                                  },
                                })
                              }
                              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-red-200 bg-red-50 px-3 text-[#B91C1C] hover:bg-red-100 cursor-pointer"
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* USER & ROLE MANAGEMENT (with Bulk Select & Delete + Mobile Editorial Cards) */}
            {activeTab === 'users' && (
              <div className="space-y-4 pb-24">
                <div className="sp-card grid gap-3 p-4 md:grid-cols-12">
                  <div className="relative md:col-span-5">
                    <Search
                      className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#525266]"
                      aria-hidden="true"
                    />
                    <input
                      aria-label="חיפוש משתמשים לפי שם או אימייל"
                      value={userSearch}
                      onChange={(e) => {
                        setUserSearch(e.target.value);
                        setSelectedUserIds([]);
                      }}
                      placeholder="חיפוש לפי שם או אימייל..."
                      className="sp-input pr-10 text-xs"
                    />
                  </div>
                  <select
                    aria-label="סינון לפי תפקיד"
                    value={userRoleFilter}
                    onChange={(e) => {
                      setUserRoleFilter(e.target.value as UserRole | '');
                      setSelectedUserIds([]);
                    }}
                    className="sp-input text-xs md:col-span-3"
                  >
                    <option value="">כל התפקידים</option>
                    <option value="student">סטודנט (student)</option>
                    <option value="union_manager">מנהל אגודה (union_manager)</option>
                    <option value="super_admin">מנהל מערכת (super_admin)</option>
                  </select>
                  <select
                    aria-label="סינון לפי מוסד אקדמי"
                    value={userCampusFilter}
                    onChange={(e) => {
                      setUserCampusFilter(e.target.value ? Number(e.target.value) : '');
                      setSelectedUserIds([]);
                    }}
                    className="sp-input text-xs md:col-span-4"
                  >
                    <option value="">כל המוסדות האקדמיים</option>
                    {campuses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Desktop Hairline Table (md+) */}
                <div className="sp-card hidden overflow-hidden md:block">
                  <div className="overflow-x-auto">
                    <table className="w-full text-right text-sm">
                      <thead className="bg-[#F8F6F3] text-xs font-extrabold text-[#525266]">
                        <tr>
                          <th className="w-12 px-4 py-3.5">
                            <input
                              id="admin-users-select-all"
                              ref={setSelectAllInputRef}
                              type="checkbox"
                              aria-label="בחר הכל"
                              disabled={selectableFilteredUsers.length === 0}
                              checked={allVisibleSelected}
                              onChange={toggleSelectAllVisible}
                              className="h-4 w-4 rounded accent-[#6C3DFF] cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                            />
                          </th>
                          <th className="px-4 py-3.5">משתמש</th>
                          <th className="px-4 py-3.5">סטטוס</th>
                          <th className="px-4 py-3.5">מוסד אקדמי</th>
                          <th className="px-4 py-3.5">תפקיד</th>
                          <th className="px-4 py-3.5">פעולות</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EAE6DF]">
                        {filteredUsers.map((u) => {
                          const isSelf = u.id === student.id;
                          const isSelected = selectedVisibleIds.includes(u.id);
                          const draft = roleDrafts[u.id] || {
                            role: u.role,
                            campus_id: u.campus_id,
                          };
                          return (
                            <tr
                              key={u.id}
                              className={
                                isSelected
                                  ? 'bg-[#EDE7FF]/45'
                                  : 'hover:bg-[#F8F6F3]/60'
                              }
                            >
                              <td className="px-4 py-3.5">
                                <input
                                  id={`admin-user-select-${u.id}`}
                                  type="checkbox"
                                  disabled={isSelf}
                                  checked={isSelected}
                                  onChange={() => toggleSelectUser(u.id)}
                                  aria-label={
                                    isSelf
                                      ? 'לא ניתן לבחור את החשבון האישי שלך'
                                      : `בחר את ${u.full_name} (${u.email})`
                                  }
                                  className="h-4 w-4 rounded accent-[#6C3DFF] cursor-pointer disabled:cursor-not-allowed disabled:opacity-35"
                                />
                              </td>
                              <td className="px-4 py-3.5">
                                <p className="font-bold text-[#0F0F17]">
                                  {u.full_name} {isSelf && '(את/ה)'}
                                </p>
                                <p dir="ltr" className="text-right text-xs text-[#525266]">
                                  {u.email}
                                </p>
                              </td>
                              <td className="px-4 py-3.5">
                                {u.is_active ? (
                                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-extrabold text-[#047857]">
                                    פעיל
                                  </span>
                                ) : (
                                  <span className="rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-extrabold text-[#B91C1C]">
                                    מושעה
                                  </span>
                                )}
                              </td>
                              <td className="px-4 py-3.5">
                                <select
                                  aria-label={`מוסד אקדמי עבור ${u.email}`}
                                  value={draft.campus_id ?? ''}
                                  onChange={(e) =>
                                    setRoleDrafts((prev) => ({
                                      ...prev,
                                      [u.id]: {
                                        ...draft,
                                        campus_id: e.target.value
                                          ? Number(e.target.value)
                                          : null,
                                      },
                                    }))
                                  }
                                  className="sp-input min-w-[190px] py-1.5 text-xs"
                                >
                                  <option value="">ללא שיוך</option>
                                  {campuses.map((c) => (
                                    <option key={c.id} value={c.id}>
                                      {c.name}
                                    </option>
                                  ))}
                                </select>
                              </td>
                              <td className="px-4 py-3.5">
                                <select
                                  aria-label={`תפקיד עבור ${u.email}`}
                                  disabled={isSelf}
                                  value={draft.role}
                                  onChange={(e) =>
                                    setRoleDrafts((prev) => ({
                                      ...prev,
                                      [u.id]: {
                                        ...draft,
                                        role: e.target.value as UserRole,
                                      },
                                    }))
                                  }
                                  className="sp-input min-w-[130px] py-1.5 text-xs font-bold disabled:opacity-60"
                                >
                                  <option value="student">student</option>
                                  <option value="union_manager">union_manager</option>
                                  <option value="super_admin">super_admin</option>
                                </select>
                              </td>
                              <td className="px-4 py-3.5">
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    disabled={isSaving}
                                    onClick={() => void handleSaveUserRole(u.id)}
                                    className="sp-btn-primary px-3 py-1.5 text-xs cursor-pointer"
                                  >
                                    שמור
                                  </button>
                                  {!isSelf && (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setConfirmModal({
                                            title: u.is_active
                                              ? 'השעיית משתמש'
                                              : 'הפעלת משתמש מחדש',
                                            description: u.is_active
                                              ? `השעיית ${u.email} תנתק ותחסום את הגישה למערכת.`
                                              : `הפעלת ${u.email} תחזיר את הגישה למערכת.`,
                                            confirmLabel: u.is_active ? 'השעה' : 'הפעל',
                                            tone: 'warning',
                                            onConfirm: async () => {
                                              const updated = await updateUserStatus(
                                                u.id,
                                                !u.is_active,
                                              );
                                              setUsers((prev) =>
                                                prev.map((x) =>
                                                  x.id === updated.id ? updated : x,
                                                ),
                                              );
                                              toast.success(
                                                updated.is_active
                                                  ? 'המשתמש הופעל'
                                                  : 'המשתמש הושעה',
                                              );
                                            },
                                          })
                                        }
                                        className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#EAE6DF] bg-[#F8F6F3] text-[#525266] hover:text-[#B45309] cursor-pointer"
                                        title={u.is_active ? 'השעה משתמש' : 'הפעל משתמש'}
                                        aria-label={
                                          u.is_active
                                            ? `השעה את ${u.email}`
                                            : `הפעל את ${u.email}`
                                        }
                                      >
                                        {u.is_active ? (
                                          <PauseCircle className="h-4 w-4" aria-hidden="true" />
                                        ) : (
                                          <PlayCircle className="h-4 w-4" aria-hidden="true" />
                                        )}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setConfirmModal({
                                            title: 'איפוס סיסמה חד-פעמי',
                                            description: `פעולה זו תחליף את הסיסמה של ${u.full_name} (${u.email}) בסיסמה זמנית חד-פעמית ותתועד ביומן הביקורת.`,
                                            confirmLabel: 'צור סיסמה זמנית',
                                            tone: 'warning',
                                            onConfirm: async () => {
                                              const resetRes = await resetUserPassword(u.id);
                                              setPasswordResetModal(resetRes);
                                              toast.success('נוצרה סיסמה זמנית חד-פעמית');
                                            },
                                          })
                                        }
                                        className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#DDD6FE] bg-[#EDE7FF]/70 text-[#5B2EE6] hover:bg-[#EDE7FF] cursor-pointer"
                                        title="איפוס סיסמה חד-פעמי"
                                        aria-label={`איפוס סיסמה חד-פעמי עבור ${u.email}`}
                                      >
                                        <KeyRound className="h-4 w-4" aria-hidden="true" />
                                      </button>
                                      <button
                                        id={`admin-delete-user-${u.id}`}
                                        type="button"
                                        onClick={() =>
                                          setConfirmModal({
                                            title: 'מחיקת משתמש לצמיתות',
                                            description: `האם למחוק לצמיתות את ${u.full_name} (${u.email})?`,
                                            confirmLabel: 'מחק משתמש',
                                            tone: 'danger',
                                            onConfirm: async () => {
                                              await deleteUser(u.id);
                                              setUsers((prev) =>
                                                prev.filter((x) => x.id !== u.id),
                                              );
                                              setSelectedUserIds((prev) =>
                                                prev.filter((id) => id !== u.id),
                                              );
                                              toast.success('המשתמש נמחק לצמיתות');
                                            },
                                          })
                                        }
                                        className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-red-200 bg-red-50 text-[#B91C1C] hover:bg-red-100 cursor-pointer"
                                        title="מחק משתמש"
                                        aria-label={`מחק את ${u.email}`}
                                      >
                                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                                      </button>
                                    </>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Mobile Editorial User Cards (< md) */}
                <div className="space-y-3 md:hidden">
                  <div className="flex items-center justify-between rounded-2xl border border-[#EAE6DF] bg-white px-4 py-3">
                    <label className="flex min-h-[44px] items-center gap-2.5 text-sm font-extrabold text-[#0F0F17] cursor-pointer">
                      <input
                        id="admin-users-mobile-select-all"
                        ref={setMobileSelectAllInputRef}
                        type="checkbox"
                        disabled={selectableFilteredUsers.length === 0}
                        checked={allVisibleSelected}
                        onChange={toggleSelectAllVisible}
                        className="h-5 w-5 rounded accent-[#6C3DFF] cursor-pointer"
                      />
                      <span>בחר הכל ({selectableFilteredUsers.length})</span>
                    </label>
                    <span className="text-xs font-bold text-[#525266] tabular-nums">
                      סה״כ {filteredUsers.length}
                    </span>
                  </div>

                  {filteredUsers.map((u) => {
                    const isSelf = u.id === student.id;
                    const isSelected = selectedVisibleIds.includes(u.id);
                    const draft = roleDrafts[u.id] || {
                      role: u.role,
                      campus_id: u.campus_id,
                    };
                    return (
                      <article
                        key={u.id}
                        className={`sp-card space-y-3.5 p-4 ${
                          isSelected ? 'border-[#6C3DFF] bg-[#EDE7FF]/25' : ''
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex min-w-0 items-start gap-3">
                            <input
                              type="checkbox"
                              disabled={isSelf}
                              checked={isSelected}
                              onChange={() => toggleSelectUser(u.id)}
                              aria-label={
                                isSelf
                                  ? 'לא ניתן לבחור את החשבון האישי שלך'
                                  : `בחר את ${u.full_name} (${u.email})`
                              }
                              className="mt-1 h-5 w-5 shrink-0 rounded accent-[#6C3DFF] cursor-pointer disabled:opacity-35"
                            />
                            <div className="min-w-0">
                              <p className="truncate text-sm font-black text-[#0F0F17]">
                                {u.full_name} {isSelf && '(את/ה)'}
                              </p>
                              <p dir="ltr" className="truncate text-right text-xs text-[#525266]">
                                {u.email}
                              </p>
                            </div>
                          </div>
                          {u.is_active ? (
                            <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-extrabold text-[#047857]">
                              פעיל
                            </span>
                          ) : (
                            <span className="shrink-0 rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-extrabold text-[#B91C1C]">
                              מושעה
                            </span>
                          )}
                        </div>

                        <div className="grid gap-2.5">
                          <select
                            aria-label={`מוסד אקדמי עבור ${u.email}`}
                            value={draft.campus_id ?? ''}
                            onChange={(e) =>
                              setRoleDrafts((prev) => ({
                                ...prev,
                                [u.id]: {
                                  ...draft,
                                  campus_id: e.target.value
                                    ? Number(e.target.value)
                                    : null,
                                },
                              }))
                            }
                            className="sp-input text-base"
                          >
                            <option value="">ללא שיוך מוסד</option>
                            {campuses.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.name}
                              </option>
                            ))}
                          </select>
                          <select
                            aria-label={`תפקיד עבור ${u.email}`}
                            disabled={isSelf}
                            value={draft.role}
                            onChange={(e) =>
                              setRoleDrafts((prev) => ({
                                ...prev,
                                [u.id]: {
                                  ...draft,
                                  role: e.target.value as UserRole,
                                },
                              }))
                            }
                            className="sp-input text-base font-bold disabled:opacity-60"
                          >
                            <option value="student">סטודנט (student)</option>
                            <option value="union_manager">מנהל אגודה (union_manager)</option>
                            <option value="super_admin">מנהל מערכת (super_admin)</option>
                          </select>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 border-t border-[#EAE6DF] pt-3">
                          <button
                            type="button"
                            disabled={isSaving}
                            onClick={() => void handleSaveUserRole(u.id)}
                            className="sp-btn-primary min-h-[44px] flex-1 px-4 py-2 text-xs cursor-pointer"
                          >
                            שמור שינויים
                          </button>
                          {!isSelf && (
                            <>
                              <button
                                type="button"
                                aria-label={
                                  u.is_active ? `השעה את ${u.email}` : `הפעל את ${u.email}`
                                }
                                onClick={() =>
                                  setConfirmModal({
                                    title: u.is_active
                                      ? 'השעיית משתמש'
                                      : 'הפעלת משתמש מחדש',
                                    description: u.is_active
                                      ? `השעיית ${u.email} תנתק ותחסום את הגישה למערכת.`
                                      : `הפעלת ${u.email} תחזיר את הגישה למערכת.`,
                                    confirmLabel: u.is_active ? 'השעה' : 'הפעל',
                                    tone: 'warning',
                                    onConfirm: async () => {
                                      const updated = await updateUserStatus(
                                        u.id,
                                        !u.is_active,
                                      );
                                      setUsers((prev) =>
                                        prev.map((x) =>
                                          x.id === updated.id ? updated : x,
                                        ),
                                      );
                                      toast.success(
                                        updated.is_active ? 'המשתמש הופעל' : 'המשתמש הושעה',
                                      );
                                    },
                                  })
                                }
                                className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#EAE6DF] bg-[#F8F6F3] text-[#525266] cursor-pointer"
                              >
                                {u.is_active ? (
                                  <PauseCircle className="h-4 w-4" aria-hidden="true" />
                                ) : (
                                  <PlayCircle className="h-4 w-4" aria-hidden="true" />
                                )}
                              </button>
                              <button
                                type="button"
                                aria-label={`איפוס סיסמה חד-פעמי עבור ${u.email}`}
                                onClick={() =>
                                  setConfirmModal({
                                    title: 'איפוס סיסמה חד-פעמי',
                                    description: `פעולה זו תחליף את הסיסמה של ${u.full_name} (${u.email}) בסיסמה זמנית חד-פעמית.`,
                                    confirmLabel: 'צור סיסמה זמנית',
                                    tone: 'warning',
                                    onConfirm: async () => {
                                      const resetRes = await resetUserPassword(u.id);
                                      setPasswordResetModal(resetRes);
                                      toast.success('נוצרה סיסמה זמנית חד-פעמית');
                                    },
                                  })
                                }
                                className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#DDD6FE] bg-[#EDE7FF]/70 text-[#5B2EE6] cursor-pointer"
                              >
                                <KeyRound className="h-4 w-4" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                aria-label={`מחק את ${u.email}`}
                                onClick={() =>
                                  setConfirmModal({
                                    title: 'מחיקת משתמש לצמיתות',
                                    description: `האם למחוק לצמיתות את ${u.full_name} (${u.email})?`,
                                    confirmLabel: 'מחק משתמש',
                                    tone: 'danger',
                                    onConfirm: async () => {
                                      await deleteUser(u.id);
                                      setUsers((prev) =>
                                        prev.filter((x) => x.id !== u.id),
                                      );
                                      setSelectedUserIds((prev) =>
                                        prev.filter((id) => id !== u.id),
                                      );
                                      toast.success('המשתמש נמחק לצמיתות');
                                    },
                                  })
                                }
                                className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-red-200 bg-red-50 text-[#B91C1C] cursor-pointer"
                              >
                                <Trash2 className="h-4 w-4" aria-hidden="true" />
                              </button>
                            </>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>

                {/* Floating Sticky Bulk Action Bar */}
                {selectedVisibleIds.length > 0 && (
                  <div
                    id="admin-users-bulk-bar"
                    role="region"
                    aria-label="פעולות מרובות על משתמשים נבחרים"
                    className="fixed inset-x-3 bottom-4 z-40 mx-auto flex max-w-2xl flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/15 bg-[#13111C] px-4 py-3 text-white shadow-2xl sp-safe-bottom sm:px-5"
                  >
                    <p className="text-sm font-black tabular-nums">
                      נבחרו{' '}
                      <span className="text-[#C8FF00]">
                        {selectedVisibleIds.length}
                      </span>{' '}
                      משתמשים
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        id="admin-bulk-clear-btn"
                        type="button"
                        onClick={() => setSelectedUserIds([])}
                        className="inline-flex min-h-[44px] items-center rounded-full border border-white/20 px-4 py-2 text-xs font-extrabold text-white hover:bg-white/10 cursor-pointer"
                      >
                        בטל בחירה
                      </button>
                      <button
                        id="admin-bulk-delete-btn"
                        type="button"
                        onClick={openBulkDeleteModal}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#DC2626] px-5 py-2 text-xs font-extrabold text-white transition-colors hover:bg-[#B91C1C] cursor-pointer tabular-nums"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                        <span>מחק {selectedVisibleIds.length} משתמשים</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* GLOBAL BENEFITS & CAMPAIGNS */}
            {activeTab === 'content' && (
              <div className="space-y-6">
                <div className="grid gap-6 lg:grid-cols-12">
                  <form
                    onSubmit={handleCreateBenefit}
                    className="sp-card space-y-3.5 p-6 lg:col-span-5"
                  >
                    <h2 className="text-lg font-black text-[#0F0F17]">
                      הוספת הטבה (גלובלית או לקמפוס)
                    </h2>
                    <input
                      required
                      value={benTitle}
                      onChange={(e) => setBenTitle(e.target.value)}
                      placeholder="כותרת ההטבה *"
                      className="sp-input"
                    />
                    <div className="grid grid-cols-2 gap-3">
                      <input
                        required
                        value={benMerchant}
                        onChange={(e) => setBenMerchant(e.target.value)}
                        placeholder="ספק / רשת *"
                        className="sp-input"
                      />
                      <input
                        required
                        value={benCategory}
                        onChange={(e) => setBenCategory(e.target.value)}
                        placeholder="קטגוריה"
                        className="sp-input"
                      />
                    </div>
                    <select
                      value={benCampusId}
                      onChange={(e) => setBenCampusId(e.target.value)}
                      className="sp-input text-xs"
                    >
                      <option value="">הטבה גלובלית (לכל המוסדות)</option>
                      {campuses.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                    <input
                      required
                      value={benDiscount}
                      onChange={(e) => setBenDiscount(e.target.value)}
                      placeholder="תווית הנחה *"
                      className="sp-input"
                    />
                    <div className="grid grid-cols-2 gap-3">
                      <input
                        type="number"
                        min={0}
                        value={benPrice}
                        onChange={(e) => setBenPrice(e.target.value)}
                        placeholder="מחיר הטבה"
                        className="sp-input"
                      />
                      <input
                        type="number"
                        min={0}
                        value={benOrig}
                        onChange={(e) => setBenOrig(e.target.value)}
                        placeholder="מחיר רגיל"
                        className="sp-input"
                      />
                    </div>
                    <textarea
                      rows={2}
                      value={benDesc}
                      onChange={(e) => setBenDesc(e.target.value)}
                      placeholder="תיאור ותנאים"
                      className="sp-input resize-none"
                    />
                    <ImageUploader value={benImage} onChange={setBenImage} />
                    <button
                      type="submit"
                      disabled={isSaving}
                      className="sp-btn-primary flex w-full items-center justify-center gap-2 py-3 text-sm cursor-pointer"
                    >
                      <Plus className="h-4 w-4" />
                      <span>פרסם הטבה</span>
                    </button>
                  </form>

                  <div className="space-y-3 lg:col-span-7">
                    <h2 className="text-lg font-black text-[#0F0F17]">
                      כל ההטבות במערכת ({benefits.length})
                    </h2>
                    {benefits.map((b) => (
                      <article
                        key={b.id}
                        className="sp-card flex items-center justify-between gap-4 p-4"
                      >
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-full bg-[#EDE7FF] px-2.5 py-0.5 text-xs font-extrabold text-[#6C3DFF]">
                              {b.discount_label}
                            </span>
                            <span className="text-xs font-semibold text-slate-500">
                              {b.campus_name || 'גלובלי'}
                            </span>
                            {!b.is_active && (
                              <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-[#F59E0B]">
                                מושהה
                              </span>
                            )}
                          </div>
                          <h3 className="mt-1 text-sm font-extrabold text-[#0F0F17]">
                            {b.title} — {b.merchant_name}
                          </h3>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={async () => {
                              const updated = await updateBenefit(b.id, {
                                is_active: !b.is_active,
                              });
                              setBenefits((prev) =>
                                prev.map((x) => (x.id === updated.id ? updated : x)),
                              );
                              toast.success(
                                updated.is_active ? 'ההטבה הופעלה' : 'ההטבה הושהתה',
                              );
                            }}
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
                              setConfirmModal({
                                title: 'מחיקת הטבה',
                                description: `האם למחוק את ההטבה "${b.title}"?`,
                                confirmLabel: 'מחק הטבה',
                                onConfirm: async () => {
                                  await deleteBenefit(b.id);
                                  setBenefits((prev) =>
                                    prev.filter((x) => x.id !== b.id),
                                  );
                                  toast.success('ההטבה נמחקה');
                                },
                              })
                            }
                            className="rounded-xl border border-red-200 bg-red-50 p-2 text-[#EF4444] cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                </div>

                {/* Campaigns Moderation */}
                <div className="sp-card p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-lg font-black text-[#0F0F17]">
                      ניהול ומודרציה של קמפיינים ({campaigns.length})
                    </h2>
                    <button
                      id="admin-export-campaigns-csv"
                      type="button"
                      onClick={() => void handleExportCsv('campaigns')}
                      className="sp-btn-secondary inline-flex items-center gap-2 px-4 py-2 text-xs cursor-pointer"
                    >
                      <Download className="h-4 w-4 text-[#6C3DFF]" />
                      <span>ייצוא משתתפי קמפיינים (CSV)</span>
                    </button>
                  </div>
                  <div className="grid gap-4 md:grid-cols-2">
                    {campaigns.map((c) => (
                      <div
                        key={c.id}
                        className="rounded-2xl border border-[#EAE6DF] bg-[#F8F6F3] p-4 space-y-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-[#6C3DFF]">
                            {c.category}
                          </span>
                          <StatusBadge status={c.status} />
                        </div>
                        <p className="text-sm font-extrabold text-[#0F0F17]">
                          {c.title}
                        </p>
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                          <select
                            value={c.status}
                            onChange={async (e) => {
                              const updated = await adminUpdateCampaign(c.id, {
                                status: e.target.value as CampaignStatus,
                              });
                              setCampaigns((prev) =>
                                prev.map((x) => (x.id === updated.id ? updated : x)),
                              );
                              toast.success('סטטוס הקמפיין עודכן');
                            }}
                            className="sp-input w-auto py-1 text-xs font-bold"
                          >
                            <option value="Collecting Demand">Collecting Demand</option>
                            <option value="Qualified">Qualified</option>
                            <option value="Researching">Researching</option>
                          </select>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmModal({
                                title: 'מחיקת קמפיין',
                                description: `האם למחוק לצמיתות את הקמפיין "${c.title}"?`,
                                confirmLabel: 'מחק קמפיין',
                                onConfirm: async () => {
                                  await adminDeleteCampaign(c.id);
                                  setCampaigns((prev) =>
                                    prev.filter((x) => x.id !== c.id),
                                  );
                                  toast.success('הקמפיין נמחק');
                                },
                              })
                            }
                            className="rounded-xl border border-red-200 bg-white px-2.5 py-1 text-xs font-bold text-[#EF4444] hover:bg-red-50 cursor-pointer"
                          >
                            מחיקה
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* VOUCHER & REDEMPTION OVERSIGHT */}
            {activeTab === 'vouchers' && (
              <div className="space-y-4">
                {/* Live Camera QR Scanner & Manual Verification */}
                <div className="sp-card space-y-4 p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <QrCode className="h-5 w-5 text-[#6C3DFF]" />
                        <h2 className="text-lg font-black text-[#0F0F17]">
                          סריקת ואימות שוברי QR (כלל מוסדות)
                        </h2>
                      </div>
                      <p className="mt-1 text-xs text-[#525266]">
                        סרקו שובר סטודנט ממצלמת המכשיר או הזינו קוד הזמנה לאימות ומימוש מיידי.
                      </p>
                    </div>
                    <button
                      id="admin-export-redemptions-csv"
                      type="button"
                      onClick={() => void handleExportCsv('redemptions')}
                      className="sp-btn-secondary inline-flex items-center gap-2 px-4 py-2 text-xs cursor-pointer"
                    >
                      <Download className="h-4 w-4 text-[#6C3DFF]" />
                      <span>ייצוא יומן שוברים (CSV)</span>
                    </button>
                  </div>

                  <QrCameraScanner
                    disabled={isSaving}
                    onScan={(decoded) => {
                      void handleAdminVerifyVoucher(false, decoded);
                    }}
                  />

                  <div className="flex flex-wrap gap-2.5 pt-1">
                    <input
                      id="admin-verify-input"
                      dir="ltr"
                      value={adminVerifyCode}
                      onChange={(e) => setAdminVerifyCode(e.target.value)}
                      placeholder="SP-XXXX-XX or SPV1...."
                      className="sp-input max-w-sm text-left font-mono"
                    />
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => void handleAdminVerifyVoucher(false)}
                      className="sp-btn-secondary px-4 py-2.5 text-xs cursor-pointer"
                    >
                      בדיקת תוקף
                    </button>
                    <button
                      id="admin-redeem-btn"
                      type="button"
                      disabled={isSaving}
                      onClick={() => void handleAdminVerifyVoucher(true)}
                      className="sp-btn-primary px-5 py-2.5 text-xs cursor-pointer"
                    >
                      אמת וסמן כמומש
                    </button>
                  </div>

                  {adminVerifyResult && (
                    <div
                      className={`rounded-2xl border p-4 text-sm font-bold ${
                        adminVerifyResult.valid
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                          : 'border-red-200 bg-red-50 text-[#DC2626]'
                      }`}
                    >
                      <p>{adminVerifyResult.message}</p>
                      {adminVerifyResult.redemption && (
                        <p className="mt-1 text-xs font-medium">
                          {adminVerifyResult.redemption.benefit_title} •{' '}
                          {adminVerifyResult.redemption.student_name} •{' '}
                          <span dir="ltr" className="font-mono">
                            {adminVerifyResult.redemption.order_code}
                          </span>
                        </p>
                      )}
                    </div>
                  )}
                </div>

                <div className="sp-card grid gap-3 p-4 md:grid-cols-12">
                  <div className="relative md:col-span-8">
                    <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      value={voucherSearch}
                      onChange={(e) => setVoucherSearch(e.target.value)}
                      placeholder="חיפוש לפי קוד הזמנה (SP-...), מייל סטודנט או בית עסק..."
                      className="sp-input pr-10 text-xs"
                    />
                  </div>
                  <select
                    value={voucherStatusFilter}
                    onChange={(e) =>
                      setVoucherStatusFilter(e.target.value as VoucherStatus | '')
                    }
                    className="sp-input text-xs md:col-span-4"
                  >
                    <option value="">כל הסטטוסים</option>
                    <option value="active">בתוקף למימוש (active)</option>
                    <option value="redeemed">מומש (redeemed)</option>
                    <option value="revoked">בוטל (revoked)</option>
                    <option value="expired">פג תוקף (expired)</option>
                  </select>
                </div>

                <div className="sp-card overflow-hidden">
                  {filteredVouchers.length === 0 ? (
                    <div className="p-8">
                      <EmptyState
                        icon={<QrCode className="h-6 w-6" />}
                        title="לא נמצאו שוברים תואמים"
                        description="נסו לשנות את תנאי החיפוש או הסינון."
                      />
                    </div>
                  ) : (
                    <>
                    <div className="hidden overflow-x-auto md:block">
                      <table className="w-full text-right text-sm">
                        <thead className="bg-[#F8F6F3] text-xs font-extrabold text-[#525266]">
                          <tr>
                            <th className="px-4 py-3.5">קוד הזמנה</th>
                            <th className="px-4 py-3.5">סטודנט</th>
                            <th className="px-4 py-3.5">הטבה / ספק</th>
                            <th className="px-4 py-3.5">סטטוס</th>
                            <th className="px-4 py-3.5">פעולות</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#EAE6DF]">
                          {filteredVouchers.map((v) => (
                            <tr key={v.id}>
                              <td
                                dir="ltr"
                                className="px-4 py-3.5 text-right font-mono text-xs font-black"
                              >
                                {v.order_code}
                              </td>
                              <td className="px-4 py-3.5">
                                <p className="font-bold text-[#0F0F17]">
                                  {v.student_name}
                                </p>
                                <p dir="ltr" className="text-right text-xs text-[#525266]">
                                  {v.student_email}
                                </p>
                              </td>
                              <td className="px-4 py-3.5">
                                <p className="font-bold text-[#0F0F17]">
                                  {v.benefit_title}
                                </p>
                                <p className="text-xs text-[#525266]">
                                  {v.merchant_name}
                                </p>
                              </td>
                              <td className="px-4 py-3.5">
                                <VoucherStatusBadge status={v.status} />
                                {v.revoke_reason && (
                                  <p className="mt-1 text-[11px] text-[#B91C1C]">
                                    {v.revoke_reason}
                                  </p>
                                )}
                              </td>
                              <td className="px-4 py-3.5">
                                {v.status === 'active' && (
                                  <div className="flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={async () => {
                                        const res = await verifyVoucher({
                                          order_code: v.order_code,
                                          mark_redeemed: true,
                                        });
                                        if (res.valid && res.redemption) {
                                          setRedemptions((prev) =>
                                            prev.map((x) =>
                                              x.id === res.redemption!.id
                                                ? res.redemption!
                                                : x,
                                            ),
                                          );
                                          toast.success('השובר סומן כמומש');
                                        }
                                      }}
                                      className="inline-flex min-h-[38px] items-center gap-1 rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-extrabold text-[#047857] hover:bg-emerald-100 cursor-pointer"
                                    >
                                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                                      <span>ממש</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setConfirmModal({
                                          title: 'ביטול שובר (Revoke)',
                                          description: `ביטול השובר ${v.order_code} של ${v.student_name} ימנע את מימושו בקופה.`,
                                          confirmLabel: 'בטל שובר',
                                          tone: 'danger',
                                          reasonPromptLabel: 'סיבת הביטול (חובה):',
                                          onConfirm: async (reason) => {
                                            const updated = await revokeVoucher(
                                              v.id,
                                              reason || 'בוטל ע״י מנהל מערכת',
                                            );
                                            setRedemptions((prev) =>
                                              prev.map((x) =>
                                                x.id === updated.id ? updated : x,
                                              ),
                                            );
                                            toast.success('השובר בוטל ונרשם ביומן הפעילות');
                                          },
                                        })
                                      }
                                      className="inline-flex min-h-[38px] items-center gap-1 rounded-xl bg-red-50 px-3 py-1.5 text-xs font-extrabold text-[#B91C1C] hover:bg-red-100 cursor-pointer"
                                    >
                                      <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                                      <span>בטל</span>
                                    </button>
                                  </div>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <div className="divide-y divide-[#EAE6DF] md:hidden">
                      {filteredVouchers.map((v) => (
                        <article key={v.id} className="space-y-2.5 p-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span
                              dir="ltr"
                              className="rounded-lg bg-[#F8F6F3] px-2.5 py-1 font-mono text-xs font-black text-[#0F0F17]"
                            >
                              {v.order_code}
                            </span>
                            <VoucherStatusBadge status={v.status} />
                          </div>
                          <div>
                            <p className="text-sm font-black text-[#0F0F17]">
                              {v.benefit_title}
                            </p>
                            <p className="text-xs text-[#525266]">
                              {v.merchant_name} • {v.student_name} ({v.student_email})
                            </p>
                            {v.revoke_reason && (
                              <p className="mt-1 text-xs font-semibold text-[#B91C1C]">
                                סיבת ביטול: {v.revoke_reason}
                              </p>
                            )}
                          </div>
                          {v.status === 'active' && (
                            <div className="grid grid-cols-2 gap-2 pt-1">
                              <button
                                type="button"
                                onClick={async () => {
                                  const res = await verifyVoucher({
                                    order_code: v.order_code,
                                    mark_redeemed: true,
                                  });
                                  if (res.valid && res.redemption) {
                                    setRedemptions((prev) =>
                                      prev.map((x) =>
                                        x.id === res.redemption!.id
                                          ? res.redemption!
                                          : x,
                                      ),
                                    );
                                    toast.success('השובר סומן כמומש');
                                  }
                                }}
                                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-emerald-50 px-3 py-2 text-xs font-extrabold text-[#047857] cursor-pointer"
                              >
                                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                                <span>ממש שובר</span>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmModal({
                                    title: 'ביטול שובר (Revoke)',
                                    description: `ביטול השובר ${v.order_code} של ${v.student_name} ימנע את מימושו בקופה.`,
                                    confirmLabel: 'בטל שובר',
                                    tone: 'danger',
                                    reasonPromptLabel: 'סיבת הביטול (חובה):',
                                    onConfirm: async (reason) => {
                                      const updated = await revokeVoucher(
                                        v.id,
                                        reason || 'בוטל ע״י מנהל מערכת',
                                      );
                                      setRedemptions((prev) =>
                                        prev.map((x) =>
                                          x.id === updated.id ? updated : x,
                                        ),
                                      );
                                      toast.success('השובר בוטל ונרשם ביומן הפעילות');
                                    },
                                  })
                                }
                                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-red-50 px-3 py-2 text-xs font-extrabold text-[#B91C1C] cursor-pointer"
                              >
                                <Ban className="h-4 w-4" aria-hidden="true" />
                                <span>בטל שובר</span>
                              </button>
                            </div>
                          )}
                        </article>
                      ))}
                    </div>
                    </>
                  )}
                </div>
              </div>
            )}

            {/* AUDIT LOG VIEWER */}
            {activeTab === 'audit' && (
              <div className="space-y-4">
                <div className="sp-card grid gap-3 p-4 md:grid-cols-12">
                  <input
                    aria-label="סינון יומן ביקורת לפי אימייל מבצע הפעולה"
                    value={auditActorFilter}
                    onChange={(e) => {
                      setAuditActorFilter(e.target.value);
                      setAuditPageNum(1);
                    }}
                    placeholder="סינון לפי אימייל מבצע הפעולה..."
                    className="sp-input text-xs md:col-span-6"
                  />
                  <select
                    aria-label="סינון יומן ביקורת לפי סוג ישות"
                    value={auditEntityFilter}
                    onChange={(e) => {
                      setAuditEntityFilter(e.target.value);
                      setAuditPageNum(1);
                    }}
                    className="sp-input text-xs md:col-span-6"
                  >
                    <option value="">כל סוגי הישויות</option>
                    <option value="campus">campus (מוסדות)</option>
                    <option value="user">user (משתמשים)</option>
                    <option value="benefit">benefit (הטבות)</option>
                    <option value="voucher_redemption">
                      voucher_redemption (שוברים)
                    </option>
                    <option value="announcement">announcement (הודעות)</option>
                    <option value="event">event (אירועים)</option>
                    <option value="campaign">campaign (קמפיינים)</option>
                  </select>
                </div>

                <div className="sp-card overflow-hidden">
                  <div className="hidden overflow-x-auto md:block">
                    <table className="w-full text-right text-xs">
                      <thead className="bg-[#F8F6F3] font-extrabold text-[#525266]">
                        <tr>
                          <th className="px-4 py-3">תאריך</th>
                          <th className="px-4 py-3">מבצע</th>
                          <th className="px-4 py-3">פעולה</th>
                          <th className="px-4 py-3">ישות</th>
                          <th className="px-4 py-3">פרטים</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EAE6DF]">
                        {(auditPage?.items || []).map((log) => (
                          <tr key={log.id}>
                            <td className="whitespace-nowrap px-4 py-3 text-[#525266]">
                              {new Date(log.created_at).toLocaleString('he-IL')}
                            </td>
                            <td dir="ltr" className="px-4 py-3 text-right font-semibold">
                              {log.actor_email}
                            </td>
                            <td className="px-4 py-3">
                              <span
                                dir="ltr"
                                className="rounded-lg bg-[#EDE7FF] px-2 py-0.5 font-mono font-bold text-[#5B2EE6]"
                              >
                                {log.action}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-[#525266]">
                              {log.entity_type}
                              {log.entity_id ? ` #${log.entity_id}` : ''}
                            </td>
                            <td
                              dir="ltr"
                              className="max-w-xs truncate px-4 py-3 text-right font-mono text-[11px] text-[#525266]"
                              title={log.details}
                            >
                              {log.details}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="divide-y divide-[#EAE6DF] md:hidden">
                    {(auditPage?.items || []).map((log) => (
                      <article key={log.id} className="space-y-2 p-4 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span
                            dir="ltr"
                            className="rounded-lg bg-[#EDE7FF] px-2 py-0.5 font-mono font-bold text-[#5B2EE6]"
                          >
                            {log.action}
                          </span>
                          <span className="text-[11px] text-[#525266] tabular-nums">
                            {new Date(log.created_at).toLocaleString('he-IL')}
                          </span>
                        </div>
                        <p dir="ltr" className="truncate text-right font-semibold text-[#0F0F17]">
                          {log.actor_email}
                        </p>
                        <p className="text-[#525266]">
                          ישות: <span className="font-mono font-bold">{log.entity_type}{log.entity_id ? ` #${log.entity_id}` : ''}</span>
                        </p>
                        <p
                          dir="ltr"
                          className="break-all rounded-xl bg-[#F8F6F3] p-2 text-right font-mono text-[11px] text-[#525266]"
                        >
                          {log.details}
                        </p>
                      </article>
                    ))}
                  </div>

                  {auditPage && auditPage.total > auditPage.page_size && (
                    <div className="flex items-center justify-between border-t border-[#EAE6DF] px-5 py-3 text-xs">
                      <span className="text-slate-500">
                        עמוד {auditPage.page} מתוך{' '}
                        {Math.ceil(auditPage.total / auditPage.page_size)} (סה״כ{' '}
                        {auditPage.total} רשומות)
                      </span>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={auditPageNum <= 1}
                          onClick={() => setAuditPageNum((p) => Math.max(1, p - 1))}
                          className="sp-btn-secondary px-3 py-1 disabled:opacity-40 cursor-pointer"
                        >
                          הקודם
                        </button>
                        <button
                          type="button"
                          disabled={
                            auditPageNum >=
                            Math.ceil(auditPage.total / auditPage.page_size)
                          }
                          onClick={() => setAuditPageNum((p) => p + 1)}
                          className="sp-btn-secondary px-3 py-1 disabled:opacity-40 cursor-pointer"
                        >
                          הבא
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* SYSTEM SETTINGS */}
            {activeTab === 'settings' && (
              <div className="max-w-3xl space-y-4">
                <div className="sp-card p-6 space-y-4">
                  <h2 className="text-lg font-black text-[#0F0F17]">
                    הגדרות מערכת ואבטחה
                  </h2>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="rounded-2xl border border-[#EAE6DF] bg-[#F8F6F3] p-4">
                      <p className="text-xs font-bold text-slate-500">הפרדת תפקידים (RBAC)</p>
                      <p className="mt-1 text-sm font-extrabold text-[#10B981]">
                        פעילה ומבודדת (student / union_manager / super_admin)
                      </p>
                    </div>
                    <div className="rounded-2xl border border-[#EAE6DF] bg-[#F8F6F3] p-4">
                      <p className="text-xs font-bold text-slate-500">יומן ביקורת (Audit Log)</p>
                      <p className="mt-1 text-sm font-extrabold text-[#6C3DFF]">
                        תיעוד אוטומטי לכל פעולת ניהול ומודרציה
                      </p>
                    </div>
                    <div className="rounded-2xl border border-[#EAE6DF] bg-[#F8F6F3] p-4">
                      <p className="text-xs font-bold text-[#525266]">מדיניות העלאת תמונות</p>
                      <p className="mt-1 text-sm font-extrabold text-[#0F0F17]">
                        PNG / JPG / WEBP • עד 2MB • אחסון קבוע ב-PostgreSQL
                      </p>
                    </div>
                    <div className="rounded-2xl border border-[#EAE6DF] bg-[#F8F6F3] p-4">
                      <p className="text-xs font-bold text-[#525266]">אבטחת שוברי QR</p>
                      <p className="mt-1 text-sm font-extrabold text-[#0F0F17]">
                        חתימת HMAC-SHA256 + מניעת מימוש כפול
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}
            {/* MULTI-AGENT AI COMMAND CENTER */}
            {activeTab === 'agents' && (
              <AiCommandCenter
                campaigns={campaigns}
                onDataMutated={reloadCoreData}
              />
            )}

            {/* SITE DESIGN & CONTENT CMS */}
            {activeTab === 'cms' && (
              <SiteCmsEditor campaigns={campaigns} benefits={benefits} />
            )}
          </>
        )}
      </div>

      {/* One-Time Temporary Password Modal */}
      {passwordResetModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="temp-password-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F0F17]/60 p-4 backdrop-blur-xs"
          onClick={() => setPasswordResetModal(null)}
        >
          <div
            ref={tempPasswordModalRef}
            tabIndex={-1}
            className="w-full max-w-md rounded-3xl border border-[#EAE6DF] bg-white p-6 shadow-2xl space-y-4 focus:outline-none"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <KeyRound className="h-5 w-5 text-[#6C3DFF]" aria-hidden="true" />
                <h2
                  id="temp-password-modal-title"
                  className="text-lg font-black text-[#0F0F17]"
                >
                  סיסמה זמנית חד-פעמית
                </h2>
              </div>
              <button
                type="button"
                aria-label="סגור חלון סיסמה זמנית"
                onClick={() => setPasswordResetModal(null)}
                className="flex h-9 w-9 items-center justify-center rounded-xl text-[#525266] hover:bg-[#F8F6F3] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <p className="text-xs leading-relaxed text-[#525266]">
              הסיסמה הזמנית עבור{' '}
              <span dir="ltr" className="font-mono font-bold text-[#0F0F17]">
                {passwordResetModal.email}
              </span>{' '}
              מוצגת פעם אחת בלבד. העתיקו ומסרו אותה למשתמש/ת בבטחה.
            </p>

            <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#DDD6FE] bg-[#EDE7FF]/60 px-4 py-3">
              <span
                id="admin-temp-password-value"
                dir="ltr"
                className="font-mono text-lg font-black tracking-wider text-[#0F0F17]"
              >
                {passwordResetModal.temporary_password}
              </span>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(
                      passwordResetModal.temporary_password,
                    );
                    toast.success('הסיסמה הזמנית הועתקה ללוח');
                  } catch {
                    toast.error('לא ניתן היה להעתיק');
                  }
                }}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-white px-3 py-1.5 text-xs font-extrabold text-[#5B2EE6] shadow-xs hover:bg-[#F8F6F3] cursor-pointer"
              >
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>העתק</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setPasswordResetModal(null)}
              className="sp-btn-primary w-full py-2.5 text-sm cursor-pointer"
            >
              הבנתי, סגור חלון
            </button>
          </div>
        </div>
      )}

      {confirmModal && (
        <ConfirmModal
          title={confirmModal.title}
          description={confirmModal.description}
          confirmLabel={confirmModal.confirmLabel}
          tone={confirmModal.tone}
          confirmTextToMatch={confirmModal.confirmTextToMatch}
          confirmInputLabel={confirmModal.confirmInputLabel}
          reasonPromptLabel={confirmModal.reasonPromptLabel}
          isBusy={isSaving}
          onConfirm={async (reason) => {
            setIsSaving(true);
            try {
              await confirmModal.onConfirm(reason);
              setConfirmModal(null);
            } catch (err) {
              toast.error(err instanceof Error ? err.message : 'שגיאה בביצוע הפעולה');
            } finally {
              setIsSaving(false);
            }
          }}
          onCancel={() => setConfirmModal(null)}
        />
      )}
    </PortalLayout>
  );
}

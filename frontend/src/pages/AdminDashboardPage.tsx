import { useEffect, useState, type FormEvent } from 'react';
import { Navigate } from 'react-router-dom';
import {
  BarChart3,
  Building2,
  CheckCircle2,
  Gift,
  Loader2,
  Plus,
  QrCode,
  Save,
  Shield,
  ShoppingBag,
  Trash2,
  Users,
} from 'lucide-react';
import { listCampaigns } from '../api/campaigns';
import {
  createBenefit,
  createCampus,
  deleteBenefit,
  fetchAdminOverview,
  listAllUsers,
  listBenefits,
  listCampuses,
  updateCampus,
  updateUserRole,
} from '../api/portal';
import { StatusBadge } from '../components/common/StatusBadge';
import {
  PortalLayout,
  type SidebarNavItem,
} from '../components/layout/PortalLayout';
import { useAuth } from '../context/authContextStore';
import type {
  AdminOverview,
  Benefit,
  Campaign,
  Campus,
  Student,
  UserRole,
} from '../types';

type AdminTab = 'overview' | 'campuses' | 'users' | 'global';

export function AdminDashboardPage() {
  const { student, isAuthenticated, isLoading: authLoading, refreshProfile } =
    useAuth();

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [campuses, setCampuses] = useState<Campus[]>([]);
  const [users, setUsers] = useState<Student[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [benefits, setBenefits] = useState<Benefit[]>([]);

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Add Campus Form
  const [newCampusName, setNewCampusName] = useState('');
  const [newPrimary, setNewPrimary] = useState('#6C3DFF');
  const [newSecondary, setNewSecondary] = useState('#A855F7');
  const [newBannerTitle, setNewBannerTitle] = useState('');
  const [newBannerSubtitle, setNewBannerSubtitle] = useState('');

  // Editable Campus Color Drafts
  const [campusDrafts, setCampusDrafts] = useState<
    Record<number, { primary_color: string; secondary_color: string; banner_title: string }>
  >({});

  // Editable User Role Drafts
  const [roleDrafts, setRoleDrafts] = useState<
    Record<number, { role: UserRole; campus_id: number | null }>
  >({});

  // Global Benefit Form
  const [benTitle, setBenTitle] = useState('');
  const [benMerchant, setBenMerchant] = useState('');
  const [benDiscount, setBenDiscount] = useState('');
  const [benPrice, setBenPrice] = useState('0');
  const [benOrig, setBenOrig] = useState('0');
  const [benDesc, setBenDesc] = useState('');

  const notify = (msg: string) => {
    setToast(msg);
    setError(null);
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 4000);
  };

  useEffect(() => {
    if (!isAuthenticated || student?.role !== 'super_admin') return;
    let active = true;

    Promise.all([
      fetchAdminOverview(),
      listCampuses(),
      listAllUsers(),
      listCampaigns(),
      listBenefits(undefined, true),
    ])
      .then(([ov, cmp, usr, camp, ben]) => {
        if (!active) return;
        setOverview(ov);
        setCampuses(cmp);
        setUsers(usr);
        setCampaigns(camp.items);
        setBenefits(ben);

        const cDrafts: Record<
          number,
          { primary_color: string; secondary_color: string; banner_title: string }
        > = {};
        cmp.forEach((c) => {
          cDrafts[c.id] = {
            primary_color: c.primary_color,
            secondary_color: c.secondary_color,
            banner_title: c.banner_title,
          };
        });
        setCampusDrafts(cDrafts);

        const uDrafts: Record<number, { role: UserRole; campus_id: number | null }> = {};
        usr.forEach((u) => {
          uDrafts[u.id] = { role: u.role, campus_id: u.campus_id };
        });
        setRoleDrafts(uDrafts);
      })
      .catch(() => {
        if (!active) return;
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isAuthenticated, student?.role]);

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8F6F3] text-slate-500">
        <Loader2 className="ml-2 h-5 w-5 animate-spin text-[#6C3DFF]" />
        <span>טוען ממשק ניהול מערכת...</span>
      </div>
    );
  }

  if (!isAuthenticated || !student) {
    return <Navigate to="/login" state={{ from: '/admin' }} replace />;
  }

  if (student.role !== 'super_admin') {
    return (
      <Navigate
        to={student.role === 'union_manager' ? '/union' : '/portal'}
        replace
      />
    );
  }

  const navItems: SidebarNavItem[] = [
    {
      id: 'overview',
      label: 'סקירה ו-KPIs',
      icon: <BarChart3 className="h-4 w-4" />,
    },
    {
      id: 'campuses',
      label: 'ניהול קמפוסים (White-Label)',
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
      id: 'global',
      label: 'קמפיינים והטבות גלובליות',
      badge: benefits.length,
      icon: <Gift className="h-4 w-4" />,
    },
  ];

  const handleAddCampus = async (e: FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setError(null);
    try {
      const created = await createCampus({
        name: newCampusName,
        primary_color: newPrimary,
        secondary_color: newSecondary,
        banner_title: newBannerTitle || `קהילת הסטודנטים של ${newCampusName}`,
        banner_subtitle:
          newBannerSubtitle || 'הטבות בלעדיות, רכישות קבוצתיות ועדכוני האגודה.',
      });
      setCampuses((prev) => [...prev, created]);
      setCampusDrafts((prev) => ({
        ...prev,
        [created.id]: {
          primary_color: created.primary_color,
          secondary_color: created.secondary_color,
          banner_title: created.banner_title,
        },
      }));
      setNewCampusName('');
      setNewBannerTitle('');
      setNewBannerSubtitle('');
      notify(`הקמפוס "${created.name}" נוסף בהצלחה!`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'שגיאה ביצירת הקמפוס');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveCampusBrand = async (campusId: number) => {
    const draft = campusDrafts[campusId];
    if (!draft) return;
    setIsSaving(true);
    setError(null);
    try {
      const updated = await updateCampus(campusId, draft);
      setCampuses((prev) =>
        prev.map((c) => (c.id === updated.id ? updated : c)),
      );
      await refreshProfile();
      notify(`צבעי ומיתוג "${updated.name}" עודכנו!`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'שגיאה בעדכון הקמפוס');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveUserRole = async (userId: number) => {
    const draft = roleDrafts[userId];
    if (!draft) return;
    setIsSaving(true);
    setError(null);
    try {
      const updated = await updateUserRole(userId, {
        role: draft.role,
        campus_id: draft.campus_id ?? undefined,
      });
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      notify(`תפקיד המשתמש ${updated.full_name} עודכן ל-${updated.role}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'שגיאה בעדכון התפקיד');
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddGlobalBenefit = async (e: FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setError(null);
    try {
      const created = await createBenefit({
        title: benTitle,
        merchant_name: benMerchant,
        discount_label: benDiscount,
        price: Number(benPrice) || 0,
        original_price: Number(benOrig) || 0,
        description: benDesc,
        campus_id: null,
      });
      setBenefits((prev) => [created, ...prev]);
      setBenTitle('');
      setBenMerchant('');
      setBenDiscount('');
      setBenPrice('0');
      setBenOrig('0');
      setBenDesc('');
      notify('הטבה גלובלית נוספה לכל הקמפוסים!');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'שגיאה ביצירת ההטבה');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteBenefit = async (id: number) => {
    try {
      await deleteBenefit(id);
      setBenefits((prev) => prev.filter((b) => b.id !== id));
      notify('ההטבה הוסרה');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'שגיאה במחיקת ההטבה');
    }
  };

  return (
    <PortalLayout
      workspaceLabel="Super Admin Console"
      navItems={navItems}
      activeNavId={activeTab}
      onSelectNav={(id) => setActiveTab(id as AdminTab)}
      topBarContent={
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-black text-[#0F0F17] sm:text-xl">
              לוח בקרה ראשי — Super Admin
            </h1>
            <p className="text-xs text-slate-500">
              ניהול ריבוי קמפוסים, הקצאת תפקידים, קמפיינים ושוברי QR
            </p>
          </div>
          <span className="hidden items-center gap-1.5 rounded-full bg-[#EDE7FF] px-3.5 py-1 text-xs font-extrabold text-[#6C3DFF] sm:inline-flex">
            <Shield className="h-3.5 w-3.5" />
            <span>Super Admin</span>
          </span>
        </div>
      }
    >
      <div className="space-y-6">
        {toast && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-2xl border border-[#DDD6FE] bg-[#EDE7FF] px-4 py-3 text-sm font-bold text-[#6C3DFF]"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{toast}</span>
          </div>
        )}
        {error && (
          <div
            role="alert"
            className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-700"
          >
            {error}
          </div>
        )}

        {isLoading ? (
          <div className="sp-card flex items-center justify-center py-16 text-slate-500">
            <Loader2 className="ml-2 h-5 w-5 animate-spin text-[#6C3DFF]" />
            <span>טוען נתוני מערכת...</span>
          </div>
        ) : (
          <>
            {/* KPI OVERVIEW */}
            {activeTab === 'overview' && overview && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                  {[
                    {
                      label: 'סה״כ משתמשים',
                      value: overview.total_users,
                      icon: <Users className="h-5 w-5" />,
                    },
                    {
                      label: 'קמפוסים פעילים',
                      value: overview.total_campuses,
                      icon: <Building2 className="h-5 w-5" />,
                    },
                    {
                      label: 'הבעות עניין בקמפיינים',
                      value: overview.total_demands,
                      icon: <ShoppingBag className="h-5 w-5" />,
                    },
                    {
                      label: 'שוברי QR שהופקו',
                      value: `${overview.total_redemptions} (${overview.redeemed_vouchers} מומשו)`,
                      icon: <QrCode className="h-5 w-5" />,
                    },
                  ].map((kpi) => (
                    <div key={kpi.label} className="sp-card p-5">
                      <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#EDE7FF] text-[#6C3DFF]">
                        {kpi.icon}
                      </div>
                      <p className="mt-3 text-xs font-bold text-slate-500">
                        {kpi.label}
                      </p>
                      <p className="mt-1 text-2xl font-black text-[#0F0F17]">
                        {kpi.value}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="grid gap-5 md:grid-cols-3">
                  {campuses.map((c) => (
                    <div key={c.id} className="sp-card overflow-hidden">
                      <div
                        className="h-20 p-4 text-white"
                        style={{
                          background: `linear-gradient(135deg, ${c.primary_color}, ${c.secondary_color})`,
                        }}
                      >
                        <p className="text-sm font-black">{c.name}</p>
                        <p dir="ltr" className="mt-1 font-mono text-[11px] opacity-85">
                          {c.primary_color} → {c.secondary_color}
                        </p>
                      </div>
                      <div className="p-4">
                        <p className="text-xs font-bold text-[#0F0F17]">
                          {c.banner_title}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* MULTI-CAMPUS WHITE-LABEL MANAGEMENT */}
            {activeTab === 'campuses' && (
              <div className="grid gap-6 lg:grid-cols-12">
                <form
                  onSubmit={handleAddCampus}
                  className="sp-card space-y-4 p-6 lg:col-span-5"
                >
                  <h2 className="text-lg font-black text-[#0F0F17]">
                    הוספת קמפוס White-Label חדש
                  </h2>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">
                      שם מוסד הלימודים *
                    </label>
                    <input
                      id="admin-new-campus-name"
                      required
                      value={newCampusName}
                      onChange={(e) => setNewCampusName(e.target.value)}
                      placeholder="לדוגמה: הטכניון"
                      className="sp-input"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">
                        צבע ראשי
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={newPrimary}
                          onChange={(e) => setNewPrimary(e.target.value)}
                          className="h-10 w-12 cursor-pointer rounded-xl border border-[#EAE6DF]"
                        />
                        <input
                          dir="ltr"
                          value={newPrimary}
                          onChange={(e) => setNewPrimary(e.target.value)}
                          className="sp-input text-left font-mono text-xs"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">
                        צבע משני
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={newSecondary}
                          onChange={(e) => setNewSecondary(e.target.value)}
                          className="h-10 w-12 cursor-pointer rounded-xl border border-[#EAE6DF]"
                        />
                        <input
                          dir="ltr"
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
                  <button
                    id="admin-create-campus-btn"
                    type="submit"
                    disabled={isSaving}
                    className="sp-btn-primary flex w-full items-center justify-center gap-2 py-3 text-sm cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                    <span>הוסף קמפוס</span>
                  </button>
                </form>

                <div className="space-y-4 lg:col-span-7">
                  <h2 className="text-lg font-black text-[#0F0F17]">
                    עריכת צבעי מותג לקמפוסים קיימים
                  </h2>
                  {campuses.map((c) => {
                    const draft = campusDrafts[c.id] || {
                      primary_color: c.primary_color,
                      secondary_color: c.secondary_color,
                      banner_title: c.banner_title,
                    };
                    return (
                      <div key={c.id} className="sp-card space-y-3 p-5">
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <span
                              className="h-8 w-8 rounded-xl shadow-xs"
                              style={{
                                background: `linear-gradient(135deg, ${draft.primary_color}, ${draft.secondary_color})`,
                              }}
                            />
                            <h3 className="text-base font-extrabold text-[#0F0F17]">
                              {c.name}
                            </h3>
                          </div>
                          <button
                            type="button"
                            disabled={isSaving}
                            onClick={() => void handleSaveCampusBrand(c.id)}
                            className="sp-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs cursor-pointer"
                          >
                            <Save className="h-3.5 w-3.5" />
                            <span>שמור</span>
                          </button>
                        </div>

                        <div className="grid gap-3 sm:grid-cols-3">
                          <div>
                            <label className="mb-1 block text-[11px] font-bold text-slate-500">
                              צבע ראשי
                            </label>
                            <div className="flex items-center gap-2">
                              <input
                                type="color"
                                value={draft.primary_color}
                                onChange={(e) =>
                                  setCampusDrafts((prev) => ({
                                    ...prev,
                                    [c.id]: {
                                      ...draft,
                                      primary_color: e.target.value,
                                    },
                                  }))
                                }
                                className="h-9 w-10 cursor-pointer rounded-lg border border-[#EAE6DF]"
                              />
                              <input
                                dir="ltr"
                                value={draft.primary_color}
                                onChange={(e) =>
                                  setCampusDrafts((prev) => ({
                                    ...prev,
                                    [c.id]: {
                                      ...draft,
                                      primary_color: e.target.value,
                                    },
                                  }))
                                }
                                className="sp-input py-1.5 text-left font-mono text-xs"
                              />
                            </div>
                          </div>
                          <div>
                            <label className="mb-1 block text-[11px] font-bold text-slate-500">
                              צבע משני
                            </label>
                            <div className="flex items-center gap-2">
                              <input
                                type="color"
                                value={draft.secondary_color}
                                onChange={(e) =>
                                  setCampusDrafts((prev) => ({
                                    ...prev,
                                    [c.id]: {
                                      ...draft,
                                      secondary_color: e.target.value,
                                    },
                                  }))
                                }
                                className="h-9 w-10 cursor-pointer rounded-lg border border-[#EAE6DF]"
                              />
                              <input
                                dir="ltr"
                                value={draft.secondary_color}
                                onChange={(e) =>
                                  setCampusDrafts((prev) => ({
                                    ...prev,
                                    [c.id]: {
                                      ...draft,
                                      secondary_color: e.target.value,
                                    },
                                  }))
                                }
                                className="sp-input py-1.5 text-left font-mono text-xs"
                              />
                            </div>
                          </div>
                          <div>
                            <label className="mb-1 block text-[11px] font-bold text-slate-500">
                              כותרת באנר
                            </label>
                            <input
                              value={draft.banner_title}
                              onChange={(e) =>
                                setCampusDrafts((prev) => ({
                                  ...prev,
                                  [c.id]: {
                                    ...draft,
                                    banner_title: e.target.value,
                                  },
                                }))
                              }
                              className="sp-input py-1.5 text-xs"
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* USER ROLE ASSIGNMENT TABLE */}
            {activeTab === 'users' && (
              <div className="sp-card overflow-hidden">
                <div className="border-b border-[#EAE6DF] px-6 py-4">
                  <h2 className="text-lg font-black text-[#0F0F17]">
                    הקצאת תפקידים וקמפוסים למשתמשים
                  </h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-right text-sm">
                    <thead className="bg-[#F8F6F3] text-xs font-extrabold text-slate-500">
                      <tr>
                        <th className="px-5 py-3.5">משתמש</th>
                        <th className="px-5 py-3.5">אימייל</th>
                        <th className="px-5 py-3.5">קמפוס משויך</th>
                        <th className="px-5 py-3.5">תפקיד (RBAC)</th>
                        <th className="px-5 py-3.5">פעולה</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EAE6DF]">
                      {users.map((u) => {
                        const draft = roleDrafts[u.id] || {
                          role: u.role,
                          campus_id: u.campus_id,
                        };
                        return (
                          <tr key={u.id} className="hover:bg-[#F8F6F3]/60">
                            <td className="px-5 py-3.5 font-bold text-[#0F0F17]">
                              {u.full_name}
                            </td>
                            <td
                              dir="ltr"
                              className="px-5 py-3.5 text-right text-xs text-slate-600"
                            >
                              {u.email}
                            </td>
                            <td className="px-5 py-3.5">
                              <select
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
                                className="sp-input py-1.5 text-xs"
                              >
                                {campuses.map((c) => (
                                  <option key={c.id} value={c.id}>
                                    {c.name}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td className="px-5 py-3.5">
                              <select
                                id={`admin-role-select-${u.id}`}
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
                                className="sp-input py-1.5 text-xs font-bold"
                              >
                                <option value="student">student (סטודנט)</option>
                                <option value="union_manager">
                                  union_manager (מנהל אגודה)
                                </option>
                                <option value="super_admin">
                                  super_admin (מנהל מערכת)
                                </option>
                              </select>
                            </td>
                            <td className="px-5 py-3.5">
                              <button
                                id={`admin-save-role-${u.id}`}
                                type="button"
                                disabled={isSaving}
                                onClick={() => void handleSaveUserRole(u.id)}
                                className="sp-btn-primary px-3.5 py-1.5 text-xs cursor-pointer"
                              >
                                שמור
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* GLOBAL CAMPAIGNS & BENEFITS */}
            {activeTab === 'global' && (
              <div className="space-y-6">
                <div className="grid gap-6 lg:grid-cols-12">
                  <form
                    onSubmit={handleAddGlobalBenefit}
                    className="sp-card space-y-3.5 p-6 lg:col-span-5"
                  >
                    <h2 className="text-lg font-black text-[#0F0F17]">
                      הוספת הטבה גלובלית (לכל הקמפוסים)
                    </h2>
                    <input
                      required
                      value={benTitle}
                      onChange={(e) => setBenTitle(e.target.value)}
                      placeholder="כותרת ההטבה *"
                      className="sp-input"
                    />
                    <input
                      required
                      value={benMerchant}
                      onChange={(e) => setBenMerchant(e.target.value)}
                      placeholder="שם רשת / ספק *"
                      className="sp-input"
                    />
                    <input
                      required
                      value={benDiscount}
                      onChange={(e) => setBenDiscount(e.target.value)}
                      placeholder="תווית הנחה (לדוגמה: 30% הנחה) *"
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
                        placeholder="מחיר מקורי"
                        className="sp-input"
                      />
                    </div>
                    <textarea
                      rows={3}
                      value={benDesc}
                      onChange={(e) => setBenDesc(e.target.value)}
                      placeholder="תיאור ותנאים"
                      className="sp-input resize-none"
                    />
                    <button
                      type="submit"
                      disabled={isSaving}
                      className="sp-btn-primary flex w-full items-center justify-center gap-2 py-3 text-sm cursor-pointer"
                    >
                      <Plus className="h-4 w-4" />
                      <span>פרסם הטבה גלובלית</span>
                    </button>
                  </form>

                  <div className="space-y-3.5 lg:col-span-7">
                    <h2 className="text-lg font-black text-[#0F0F17]">
                      כל ההטבות במערכת ({benefits.length})
                    </h2>
                    {benefits.map((b) => (
                      <article
                        key={b.id}
                        className="sp-card flex items-center justify-between gap-4 p-4"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="rounded-full bg-[#EDE7FF] px-2.5 py-0.5 text-xs font-extrabold text-[#6C3DFF]">
                              {b.discount_label}
                            </span>
                            <span className="text-xs font-semibold text-slate-500">
                              {b.campus_name || 'גלובלי (כל הקמפוסים)'}
                            </span>
                          </div>
                          <h3 className="mt-1 text-sm font-extrabold text-[#0F0F17]">
                            {b.title} — {b.merchant_name}
                          </h3>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleDeleteBenefit(b.id)}
                          className="rounded-xl border border-[#EAE6DF] bg-[#F8F6F3] p-2 text-slate-600 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </article>
                    ))}
                  </div>
                </div>

                {/* Global Campaigns Overview */}
                <div className="sp-card p-6">
                  <h2 className="text-lg font-black text-[#0F0F17]">
                    קמפיינים קבוצתיים פעילים ({campaigns.length})
                  </h2>
                  <div className="mt-4 grid gap-4 md:grid-cols-2">
                    {campaigns.map((c) => (
                      <div
                        key={c.id}
                        className="rounded-2xl border border-[#EAE6DF] bg-[#F8F6F3] p-4"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-[#6C3DFF]">
                            {c.category}
                          </span>
                          <StatusBadge status={c.status} />
                        </div>
                        <p className="mt-2 text-sm font-extrabold text-[#0F0F17]">
                          {c.title}
                        </p>
                        <p className="mt-1 text-xs text-slate-600">
                          {c.interested_count} / {c.target_threshold} סטודנטים •
                          יעד ₪{c.target_budget}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </PortalLayout>
  );
}

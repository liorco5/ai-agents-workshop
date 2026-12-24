import { useEffect, useState, type FormEvent } from 'react';
import { Navigate } from 'react-router-dom';
import {
  Calendar,
  CheckCircle2,
  Gift,
  Image as ImageIcon,
  Loader2,
  Megaphone,
  Pin,
  PinOff,
  Plus,
  QrCode,
  Save,
  Trash2,
} from 'lucide-react';
import {
  createAnnouncement,
  createBenefit,
  createEvent,
  deleteAnnouncement,
  deleteBenefit,
  deleteEvent,
  listAnnouncements,
  listBenefits,
  listEvents,
  updateAnnouncement,
  updateCampus,
  verifyVoucher,
} from '../api/portal';
import {
  PortalLayout,
  type SidebarNavItem,
} from '../components/layout/PortalLayout';
import { useAuth } from '../context/authContextStore';
import type {
  Announcement,
  Benefit,
  CampusEvent,
  VoucherVerifyResponse,
} from '../types';

type UnionTab = 'announcements' | 'banner' | 'events' | 'benefits';

export function UnionCmsPage() {
  const { student, isAuthenticated, isLoading: authLoading, refreshProfile } =
    useAuth();

  const [activeTab, setActiveTab] = useState<UnionTab>('announcements');
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [events, setEvents] = useState<CampusEvent[]>([]);
  const [benefits, setBenefits] = useState<Benefit[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Announcement Form
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');
  const [annTag, setAnnTag] = useState('עדכון אגודה');
  const [annImageUrl, setAnnImageUrl] = useState('');
  const [annPinned, setAnnPinned] = useState(false);

  // Banner Editor Form (nullable overrides fall back to live campus values)
  const [bannerTitleDraft, setBannerTitleDraft] = useState<string | null>(null);
  const [bannerSubtitleDraft, setBannerSubtitleDraft] = useState<string | null>(
    null,
  );
  const [bannerImageDraft, setBannerImageDraft] = useState<string | null>(null);

  // Event Form
  const [evTitle, setEvTitle] = useState('');
  const [evDateText, setEvDateText] = useState('');
  const [evLocation, setEvLocation] = useState('');
  const [evImageUrl, setEvImageUrl] = useState('');

  // Local Benefit Form
  const [benTitle, setBenTitle] = useState('');
  const [benMerchant, setBenMerchant] = useState('');
  const [benDiscount, setBenDiscount] = useState('');
  const [benPrice, setBenPrice] = useState('0');
  const [benOriginalPrice, setBenOriginalPrice] = useState('0');
  const [benDesc, setBenDesc] = useState('');
  const [benImageUrl, setBenImageUrl] = useState('');

  // POS Voucher Verifier
  const [verifyCode, setVerifyCode] = useState('');
  const [verifyResult, setVerifyResult] = useState<VoucherVerifyResponse | null>(
    null,
  );

  const [isSaving, setIsSaving] = useState(false);

  const campus = student?.campus_info;
  const campusId = student?.campus_id ?? undefined;
  const primaryColor = campus?.primary_color || '#6C3DFF';
  const secondaryColor = campus?.secondary_color || '#A855F7';

  const bannerTitle = bannerTitleDraft ?? campus?.banner_title ?? '';
  const bannerSubtitle = bannerSubtitleDraft ?? campus?.banner_subtitle ?? '';
  const bannerImageUrl = bannerImageDraft ?? campus?.banner_image_url ?? '';

  const setBannerTitle = (val: string) => setBannerTitleDraft(val);
  const setBannerSubtitle = (val: string) => setBannerSubtitleDraft(val);
  const setBannerImageUrl = (val: string) => setBannerImageDraft(val);

  const notify = (msg: string) => {
    setToast(msg);
    setError(null);
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 4000);
  };

  useEffect(() => {
    if (!isAuthenticated || !student || !campusId) return;
    let active = true;

    Promise.all([
      listAnnouncements(campusId),
      listEvents(campusId),
      listBenefits(campusId, true),
    ])
      .then(([ann, ev, ben]) => {
        if (!active) return;
        setAnnouncements(ann);
        setEvents(ev);
        setBenefits(ben);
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
  }, [isAuthenticated, student, campusId]);

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8F6F3] text-slate-500">
        <Loader2 className="ml-2 h-5 w-5 animate-spin text-[#6C3DFF]" />
        <span>טוען ממשק אגודת הסטודנטים...</span>
      </div>
    );
  }

  if (!isAuthenticated || !student) {
    return <Navigate to="/login" state={{ from: '/union' }} replace />;
  }

  if (student.role !== 'union_manager' && student.role !== 'super_admin') {
    return <Navigate to="/portal" replace />;
  }

  const navItems: SidebarNavItem[] = [
    {
      id: 'announcements',
      label: 'לוח הודעות האגודה',
      badge: announcements.length,
      icon: <Megaphone className="h-4 w-4" />,
    },
    {
      id: 'banner',
      label: 'עריכת באנר הקמפוס',
      icon: <ImageIcon className="h-4 w-4" />,
    },
    {
      id: 'events',
      label: 'אירועי קמפוס',
      badge: events.length,
      icon: <Calendar className="h-4 w-4" />,
    },
    {
      id: 'benefits',
      label: 'הטבות מקומיות ו-QR',
      badge: benefits.filter((b) => b.campus_id === campusId).length,
      icon: <Gift className="h-4 w-4" />,
    },
  ];

  const handlePublishAnnouncement = async (e: FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setError(null);
    try {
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
      setAnnTitle('');
      setAnnBody('');
      setAnnImageUrl('');
      setAnnPinned(false);
      notify('ההודעה פורסמה בלוח הודעות האגודה!');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'שגיאה בפרסום ההודעה');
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
      notify(updated.pinned ? 'ההודעה ננעצה בראש הלוח' : 'הנעיצה הוסרה');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'שגיאה בעדכון ההודעה');
    }
  };

  const handleDeleteAnnouncement = async (id: number) => {
    try {
      await deleteAnnouncement(id);
      setAnnouncements((prev) => prev.filter((item) => item.id !== id));
      notify('ההודעה נמחקה');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'שגיאה במחיקת ההודעה');
    }
  };

  const handleSaveBanner = async (e: FormEvent) => {
    e.preventDefault();
    if (!campusId) return;
    setIsSaving(true);
    setError(null);
    try {
      await updateCampus(campusId, {
        banner_title: bannerTitle,
        banner_subtitle: bannerSubtitle,
        banner_image_url: bannerImageUrl || null,
      });
      await refreshProfile();
      notify('באנר הקמפוס עודכן ויופיע מיד לכל הסטודנטים!');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'שגיאה בשמירת הבאנר');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCreateEvent = async (e: FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setError(null);
    try {
      const created = await createEvent({
        title: evTitle,
        date_text: evDateText,
        location: evLocation,
        image_url: evImageUrl || undefined,
        campus_id: campusId,
      });
      setEvents((prev) => [created, ...prev]);
      setEvTitle('');
      setEvDateText('');
      setEvLocation('');
      setEvImageUrl('');
      notify('האירוע נוסף ללוח אירועי הקמפוס!');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'שגיאה ביצירת האירוע');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteEvent = async (id: number) => {
    try {
      await deleteEvent(id);
      setEvents((prev) => prev.filter((item) => item.id !== id));
      notify('האירוע הוסר');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'שגיאה במחיקת האירוע');
    }
  };

  const handleCreateBenefit = async (e: FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setError(null);
    try {
      const created = await createBenefit({
        title: benTitle,
        merchant_name: benMerchant,
        discount_label: benDiscount,
        price: Number(benPrice) || 0,
        original_price: Number(benOriginalPrice) || 0,
        description: benDesc,
        image_url: benImageUrl || undefined,
        campus_id: campusId,
      });
      setBenefits((prev) => [created, ...prev]);
      setBenTitle('');
      setBenMerchant('');
      setBenDiscount('');
      setBenPrice('0');
      setBenOriginalPrice('0');
      setBenDesc('');
      setBenImageUrl('');
      notify('ההטבה המקומית נוספה וזמינה למימוש עם QR!');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'שגיאה ביצירת ההטבה');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteBenefit = async (id: number) => {
    try {
      await deleteBenefit(id);
      setBenefits((prev) => prev.filter((item) => item.id !== id));
      notify('ההטבה נמחקה');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'שגיאה במחיקת ההטבה');
    }
  };

  const handleVerifyVoucher = async (markRedeemed: boolean) => {
    if (!verifyCode.trim()) return;
    setIsSaving(true);
    setError(null);
    try {
      const trimmed = verifyCode.trim();
      const payload = trimmed.startsWith('SPV1.')
        ? { qr_token: trimmed, mark_redeemed: markRedeemed }
        : { order_code: trimmed.toUpperCase(), mark_redeemed: markRedeemed };
      const res = await verifyVoucher(payload);
      setVerifyResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'שגיאה באימות השובר');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <PortalLayout
      workspaceLabel="ניהול אגודת הסטודנטים"
      navItems={navItems}
      activeNavId={activeTab}
      onSelectNav={(id) => setActiveTab(id as UnionTab)}
      topBarContent={
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-black text-[#0F0F17] sm:text-xl">
              מערכת ניהול אגודה — {student.campus}
            </h1>
            <p className="text-xs text-slate-500">
              ניהול תוכן הקמפוס, באנר ראשי, אירועים והטבות מקומיות
            </p>
          </div>
          <span
            className="hidden rounded-full px-3.5 py-1 text-xs font-extrabold text-white sm:inline-block"
            style={{ backgroundColor: primaryColor }}
          >
            Union CMS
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
            <span>טוען נתוני אגודה...</span>
          </div>
        ) : (
          <>
            {/* ANNOUNCEMENTS CMS */}
            {activeTab === 'announcements' && (
              <div className="grid gap-6 lg:grid-cols-12">
                <form
                  onSubmit={handlePublishAnnouncement}
                  className="sp-card space-y-4 p-6 lg:col-span-5"
                >
                  <h2 className="text-lg font-black text-[#0F0F17]">
                    פרסום הודעה חדשה בלוח
                  </h2>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">
                      כותרת ההודעה *
                    </label>
                    <input
                      id="union-ann-title"
                      required
                      value={annTitle}
                      onChange={(e) => setAnnTitle(e.target.value)}
                      placeholder="לדוגמה: פתיחת הרשמה למלגת סמסטר ב׳"
                      className="sp-input"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">
                      תגית
                    </label>
                    <input
                      id="union-ann-tag"
                      required
                      value={annTag}
                      onChange={(e) => setAnnTag(e.target.value)}
                      placeholder="עדכון אגודה / מלגות / מבחנים"
                      className="sp-input"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">
                      תוכן ההודעה *
                    </label>
                    <textarea
                      id="union-ann-body"
                      required
                      rows={4}
                      value={annBody}
                      onChange={(e) => setAnnBody(e.target.value)}
                      placeholder="פרטי העדכון לסטודנטים..."
                      className="sp-input resize-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">
                      קישור לתמונה (אופציונלי)
                    </label>
                    <input
                      id="union-ann-image"
                      type="url"
                      dir="ltr"
                      value={annImageUrl}
                      onChange={(e) => setAnnImageUrl(e.target.value)}
                      placeholder="https://..."
                      className="sp-input text-left"
                    />
                  </div>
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
                    <Plus className="h-4 w-4" />
                    <span>פרסם הודעה</span>
                  </button>
                </form>

                <div className="space-y-3.5 lg:col-span-7">
                  <h2 className="text-lg font-black text-[#0F0F17]">
                    הודעות פעילות ({announcements.length})
                  </h2>
                  {announcements.map((ann) => (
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
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-800">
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
                          onClick={() => void handleTogglePin(ann)}
                          title={ann.pinned ? 'בטל נעיצה' : 'נעץ בראש הלוח'}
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
                          onClick={() => void handleDeleteAnnouncement(ann.id)}
                          title="מחק הודעה"
                          className="rounded-xl border border-[#EAE6DF] bg-[#F8F6F3] p-2 text-slate-600 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            )}

            {/* CAMPUS BANNER VISUAL EDITOR */}
            {activeTab === 'banner' && (
              <div className="space-y-6">
                {/* Live Diagonal Preview */}
                <div>
                  <p className="mb-2 text-xs font-extrabold text-slate-500">
                    תצוגה מקדימה חיה של באנר הקמפוס (כפי שסטודנטים רואים בפורטל):
                  </p>
                  <div
                    className="relative overflow-hidden rounded-3xl border border-[#EAE6DF] p-8 text-white shadow-lg"
                    style={{
                      backgroundImage: bannerImageUrl
                        ? `linear-gradient(125deg, ${primaryColor}EE 0%, ${secondaryColor}D9 62%, ${primaryColor}99 100%), url(${bannerImageUrl})`
                        : `linear-gradient(125deg, ${primaryColor} 0%, ${secondaryColor} 100%)`,
                      backgroundSize: 'cover',
                      backgroundPosition: 'center',
                    }}
                  >
                    <span className="inline-block rounded-full bg-white/20 px-3 py-1 text-xs font-bold backdrop-blur-sm">
                      {student.campus}
                    </span>
                    <h2 className="mt-3 text-2xl font-black sm:text-3xl">
                      {bannerTitle || 'כותרת הבאנר שלך'}
                    </h2>
                    <p className="mt-2 max-w-2xl text-sm text-white/90 sm:text-base">
                      {bannerSubtitle || 'תיאור קצר שיופיע מתחת לכותרת הראשית.'}
                    </p>
                  </div>
                </div>

                <form
                  onSubmit={handleSaveBanner}
                  className="sp-card max-w-2xl space-y-4 p-6"
                >
                  <h2 className="text-lg font-black text-[#0F0F17]">
                    עריכת פרטי הבאנר
                  </h2>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">
                      כותרת ברוכים הבאים *
                    </label>
                    <input
                      id="union-banner-title"
                      required
                      value={bannerTitle}
                      onChange={(e) => setBannerTitle(e.target.value)}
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
                      onChange={(e) => setBannerSubtitle(e.target.value)}
                      className="sp-input resize-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">
                      קישור לתמונת רקע (URL)
                    </label>
                    <input
                      id="union-banner-image"
                      type="url"
                      dir="ltr"
                      value={bannerImageUrl}
                      onChange={(e) => setBannerImageUrl(e.target.value)}
                      placeholder="https://images.unsplash.com/..."
                      className="sp-input text-left"
                    />
                  </div>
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

            {/* EVENTS MANAGER */}
            {activeTab === 'events' && (
              <div className="grid gap-6 lg:grid-cols-12">
                <form
                  onSubmit={handleCreateEvent}
                  className="sp-card space-y-4 p-6 lg:col-span-5"
                >
                  <h2 className="text-lg font-black text-[#0F0F17]">
                    הוספת אירוע קמפוס חדש
                  </h2>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">
                      שם האירוע *
                    </label>
                    <input
                      required
                      value={evTitle}
                      onChange={(e) => setEvTitle(e.target.value)}
                      placeholder="לדוגמה: ערב הופעות בדשא המרכזי"
                      className="sp-input"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">
                      תאריך ושעה *
                    </label>
                    <input
                      required
                      value={evDateText}
                      onChange={(e) => setEvDateText(e.target.value)}
                      placeholder="יום חמישי, 25.02 • 19:30"
                      className="sp-input"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">
                      מיקום *
                    </label>
                    <input
                      required
                      value={evLocation}
                      onChange={(e) => setEvLocation(e.target.value)}
                      placeholder="אולם האודיטוריום / רחבת הדשא"
                      className="sp-input"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">
                      קישור לתמונה (אופציונלי)
                    </label>
                    <input
                      type="url"
                      dir="ltr"
                      value={evImageUrl}
                      onChange={(e) => setEvImageUrl(e.target.value)}
                      placeholder="https://..."
                      className="sp-input text-left"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isSaving}
                    className="sp-btn-primary flex w-full items-center justify-center gap-2 py-3 text-sm cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                    <span>פרסם אירוע</span>
                  </button>
                </form>

                <div className="space-y-3.5 lg:col-span-7">
                  <h2 className="text-lg font-black text-[#0F0F17]">
                    אירועים קרובים ({events.length})
                  </h2>
                  {events.map((ev) => (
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
                      <button
                        type="button"
                        onClick={() => void handleDeleteEvent(ev.id)}
                        className="rounded-xl border border-[#EAE6DF] bg-[#F8F6F3] p-2 text-slate-600 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </article>
                  ))}
                </div>
              </div>
            )}

            {/* LOCAL BENEFITS + POS QR VERIFIER */}
            {activeTab === 'benefits' && (
              <div className="space-y-6">
                {/* Live POS / QR Verification Tool */}
                <div className="sp-card p-6">
                  <div className="flex items-center gap-2">
                    <QrCode className="h-5 w-5 text-[#6C3DFF]" />
                    <h2 className="text-lg font-black text-[#0F0F17]">
                      אימות ומימוש שוברי QR (תצוגת עמדת קופה / ספק)
                    </h2>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    הזינו קוד הזמנה אישי (לדוגמה SP-8492-XK) או אסימון QR כדי
                    לאמת תקפות ולסמן כשובר שמומש.
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2.5">
                    <input
                      id="union-verify-input"
                      dir="ltr"
                      value={verifyCode}
                      onChange={(e) => setVerifyCode(e.target.value)}
                      placeholder="SP-XXXX-XX or SPV1...."
                      className="sp-input max-w-sm text-left font-mono"
                    />
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => void handleVerifyVoucher(false)}
                      className="sp-btn-secondary px-4 py-2.5 text-xs cursor-pointer"
                    >
                      בדוק תוקף
                    </button>
                    <button
                      id="union-redeem-btn"
                      type="button"
                      disabled={isSaving}
                      onClick={() => void handleVerifyVoucher(true)}
                      className="sp-btn-primary px-5 py-2.5 text-xs cursor-pointer"
                    >
                      אמת וסמן כמומש
                    </button>
                  </div>
                  {verifyResult && (
                    <div
                      className={`mt-4 rounded-2xl border p-4 text-sm font-bold ${
                        verifyResult.valid
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                          : 'border-red-200 bg-red-50 text-red-700'
                      }`}
                    >
                      <p>{verifyResult.message}</p>
                      {verifyResult.redemption && (
                        <p className="mt-1 text-xs font-medium">
                          {verifyResult.redemption.benefit_title} •{' '}
                          {verifyResult.redemption.student_name} • סטטוס:{' '}
                          {verifyResult.redemption.status}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                <div className="grid gap-6 lg:grid-cols-12">
                  <form
                    onSubmit={handleCreateBenefit}
                    className="sp-card space-y-3.5 p-6 lg:col-span-5"
                  >
                    <h2 className="text-lg font-black text-[#0F0F17]">
                      הוספת הטבה מקומית לקמפוס
                    </h2>
                    <input
                      required
                      value={benTitle}
                      onChange={(e) => setBenTitle(e.target.value)}
                      placeholder="שם ההטבה *"
                      className="sp-input"
                    />
                    <input
                      required
                      value={benMerchant}
                      onChange={(e) => setBenMerchant(e.target.value)}
                      placeholder="שם בית העסק *"
                      className="sp-input"
                    />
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
                    <textarea
                      rows={3}
                      value={benDesc}
                      onChange={(e) => setBenDesc(e.target.value)}
                      placeholder="תיאור ותנאי מימוש"
                      className="sp-input resize-none"
                    />
                    <input
                      type="url"
                      dir="ltr"
                      value={benImageUrl}
                      onChange={(e) => setBenImageUrl(e.target.value)}
                      placeholder="תמונה (URL אופציונלי)"
                      className="sp-input text-left"
                    />
                    <button
                      type="submit"
                      disabled={isSaving}
                      className="sp-btn-primary flex w-full items-center justify-center gap-2 py-3 text-sm cursor-pointer"
                    >
                      <Plus className="h-4 w-4" />
                      <span>הוסף הטבה לקמפוס</span>
                    </button>
                  </form>

                  <div className="space-y-3.5 lg:col-span-7">
                    <h2 className="text-lg font-black text-[#0F0F17]">
                      הטבות זמינות בקמפוס ({benefits.length})
                    </h2>
                    {benefits.map((b) => (
                      <article
                        key={b.id}
                        className="sp-card flex items-center justify-between gap-4 p-5"
                      >
                        <div>
                          <span className="rounded-full bg-[#EDE7FF] px-2.5 py-0.5 text-xs font-extrabold text-[#6C3DFF]">
                            {b.discount_label}
                          </span>
                          <h3 className="mt-1.5 text-base font-extrabold text-[#0F0F17]">
                            {b.title}
                          </h3>
                          <p className="text-xs text-slate-500">
                            {b.merchant_name} •{' '}
                            {b.price === 0 ? 'חינם' : `₪${b.price}`}{' '}
                            {b.campus_id === null ? '(הטבה ארצית)' : '(מקומי)'}
                          </p>
                        </div>
                        {b.campus_id === campusId && (
                          <button
                            type="button"
                            onClick={() => void handleDeleteBenefit(b.id)}
                            className="rounded-xl border border-[#EAE6DF] bg-[#F8F6F3] p-2 text-slate-600 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </article>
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

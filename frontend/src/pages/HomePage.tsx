import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  PlusCircle,
  Search,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react';
import { joinCampaign, leaveCampaign, listCampaigns } from '../api/campaigns';
import { CampaignCard } from '../components/campaigns/CampaignCard';
import { JoinCampaignModal } from '../components/campaigns/JoinCampaignModal';
import { NonBindingNotice } from '../components/common/NonBindingNotice';
import { CAMPAIGN_STATUS_META, CATEGORIES } from '../constants/categories';
import { useAuth } from '../context/authContextStore';
import type { Campaign, CampaignStatus, JoinCampaignPayload } from '../types';

export function HomePage() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [selectedStatus, setSelectedStatus] = useState<CampaignStatus | ''>('');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const [busyCampaignId, setBusyCampaignId] = useState<number | null>(null);
  const [modalCampaign, setModalCampaign] = useState<Campaign | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null,
  );

  const showToast = useCallback((type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    window.setTimeout(() => {
      setToast((current) => (current?.message === message ? null : current));
    }, 4500);
  }, []);

  const loadCampaigns = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await listCampaigns({
        category: selectedCategory || undefined,
        status: selectedStatus || undefined,
        search: searchQuery || undefined,
      });
      setCampaigns(res.items);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'שגיאה בטעינת הקמפיינים הפעילים',
      );
    } finally {
      setIsLoading(false);
    }
  }, [selectedCategory, selectedStatus, searchQuery]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadCampaigns();
    }, 150);
    return () => window.clearTimeout(timer);
  }, [loadCampaigns, isAuthenticated]);

  const totalInterested = useMemo(
    () => campaigns.reduce((sum, c) => sum + c.interested_count, 0),
    [campaigns],
  );

  const requireAuthOrRedirect = useCallback(() => {
    if (!isAuthenticated) {
      navigate('/login', {
        state: {
          from: '/campaigns',
          message: 'יש להתחבר לחשבון הסטודנט כדי להביע עניין ולהצטרף לקמפיין',
        },
      });
      return false;
    }
    return true;
  }, [isAuthenticated, navigate]);

  const handleQuickJoin = async (campaign: Campaign) => {
    if (!requireAuthOrRedirect()) return;
    setBusyCampaignId(campaign.id);
    try {
      const updated = await joinCampaign(campaign.id);
      setCampaigns((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item)),
      );
      showToast(
        'success',
        `הבעת העניין שלך ב"${updated.title}" נרשמה בהצלחה (ללא התחייבות לרכישה).`,
      );
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'לא ניתן היה להצטרף לקמפיין',
      );
    } finally {
      setBusyCampaignId(null);
    }
  };

  const handleOpenCustomJoin = (campaign: Campaign) => {
    if (!requireAuthOrRedirect()) return;
    setModalCampaign(campaign);
  };

  const handleConfirmCustomJoin = async (payload: JoinCampaignPayload) => {
    if (!modalCampaign) return;
    setBusyCampaignId(modalCampaign.id);
    try {
      const updated = await joinCampaign(modalCampaign.id, payload);
      setCampaigns((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item)),
      );
      setModalCampaign(null);
      showToast(
        'success',
        `הבעת העניין שלך ב"${updated.title}" נרשמה עם תקציב יעד של ${payload.max_budget ?? updated.target_budget} ₪.`,
      );
    } finally {
      setBusyCampaignId(null);
    }
  };

  const handleLeave = async (campaign: Campaign) => {
    if (!requireAuthOrRedirect()) return;
    setBusyCampaignId(campaign.id);
    try {
      const updated = await leaveCampaign(campaign.id);
      setCampaigns((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item)),
      );
      showToast('success', 'הבעת העניין הוסרה מהקמפיין.');
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'לא ניתן היה לבטל את ההצטרפות',
      );
    } finally {
      setBusyCampaignId(null);
    }
  };

  return (
    <div className="space-y-8">
      {/* Hero section */}
      <section
        className="overflow-hidden rounded-3xl px-6 py-10 text-white shadow-lg sm:px-10 sm:py-12"
        style={{
          background: 'linear-gradient(125deg, #6C3DFF 0%, #A855F7 100%)',
        }}
      >
        <div className="grid items-center gap-8 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-8">
            <h1 className="text-3xl font-black leading-tight tracking-tight sm:text-4xl lg:text-[2.65rem]">
              הופכים ביקוש סטודנטיאלי לכוח קנייה אמיתי
            </h1>
            <p className="max-w-2xl text-base leading-relaxed text-white/90 sm:text-lg">
              במקום שכל סטודנט יחפש הנחה לבד, Student Power מרכזת ביקוש משותף
              סביב הקמפוס והופכת אותו לקמפיינים קבוצתיים מול בתי עסק – להשגת
              מחירים ותנאים טובים בהרבה.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                id="hero-submit-demand-btn"
                to="/submit"
                className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-extrabold text-[#6C3DFF] shadow-sm transition-transform hover:-translate-y-0.5"
              >
                <PlusCircle className="h-4 w-4" />
                <span>פתח בקשת ביקוש חדשה</span>
              </Link>
              <a
                href="#campaigns-feed"
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/15 px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-white/25"
              >
                <span>צפה בקמפיינים פעילים</span>
              </a>
            </div>
          </div>

          {/* Concise live platform metrics */}
          <div className="grid grid-cols-2 gap-3 lg:col-span-4 lg:grid-cols-1">
            <div className="rounded-2xl bg-white/10 p-4 backdrop-blur-sm">
              <div className="flex items-center gap-2 text-xs font-medium text-blue-200">
                <Users className="h-4 w-4" />
                <span>הבעות עניין מצטברות</span>
              </div>
              <p className="mt-1.5 text-2xl font-extrabold">
                {totalInterested.toLocaleString('he-IL')}
              </p>
            </div>
            <div className="rounded-2xl bg-white/10 p-4 backdrop-blur-sm">
              <div className="flex items-center gap-2 text-xs font-medium text-teal-200">
                <TrendingUp className="h-4 w-4" />
                <span>קמפיינים פעילים בקמפוס</span>
              </div>
              <p className="mt-1.5 text-2xl font-extrabold">
                {campaigns.length.toLocaleString('he-IL')}
              </p>
            </div>
          </div>
        </div>

        {/* 3-step transparent workflow strip */}
        <div className="mt-8 grid gap-3 border-t border-white/10 pt-6 text-sm sm:grid-cols-3">
          <div className="flex items-start gap-3">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-500/25 text-xs font-bold text-blue-200">
              1
            </span>
            <div>
              <p className="font-semibold text-white">מביעים עניין ללא התחייבות</p>
              <p className="mt-0.5 text-xs text-slate-300">
                בוחרים קמפיין קיים או מגדירים צורך ותקציב יעד.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-teal-500/25 text-xs font-bold text-teal-200">
              2
            </span>
            <div>
              <p className="font-semibold text-white">צוברים כוח קבוצתי</p>
              <p className="mt-0.5 text-xs text-slate-300">
                כאשר הקמפיין מגיע ליעד הסטודנטים, הוא עובר לשלב המחקר.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/25 text-xs font-bold text-emerald-200">
              3
            </span>
            <div>
              <p className="font-semibold text-white">מקבלים הצעות ומחליטים</p>
              <p className="mt-0.5 text-xs text-slate-300">
                רק לאחר הצגת תנאים סופיים בוחרים אם להצטרף להצעה.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Core Business Rule Banner */}
      <NonBindingNotice />

      {/* Feedback Toast */}
      {toast && (
        <div
          role="status"
          className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium shadow-sm ${
            toast.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-red-200 bg-red-50 text-red-800'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Campaigns Feed Section */}
      <section id="campaigns-feed" className="space-y-5">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-2xl font-bold text-[#0F213D]">קמפיינים פעילים</h2>
            <p className="mt-1 text-sm text-slate-600">
              הצטרפו בלחיצה אחת לקמפיינים קיימים או פתחו בקשת ביקוש חדשה עבור
              הסטודנטים בקמפוס.
            </p>
          </div>
          <Link
            to="/submit"
            className="inline-flex items-center gap-1.5 self-start rounded-xl border border-blue-200 bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-800 transition-colors hover:bg-blue-100 sm:self-auto"
          >
            <Sparkles className="h-4 w-4" />
            <span>לא מצאתם מה שחיפשתם? פתחו בקשה</span>
          </Link>
        </div>

        {/* Search & Filters */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-3.5">
          <div className="grid gap-3 md:grid-cols-12">
            <div className="relative md:col-span-7">
              <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="campaign-search-input"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="חיפוש לפי מוצר, שירות או אזור קמפוס..."
                className="sp-input pr-10"
              />
            </div>
            <div className="md:col-span-5">
              <select
                id="campaign-status-select"
                aria-label="סינון לפי סטטוס"
                value={selectedStatus}
                onChange={(e) =>
                  setSelectedStatus(e.target.value as CampaignStatus | '')
                }
                className="sp-input"
              >
                <option value="">כל הסטטוסים</option>
                {(
                  Object.keys(CAMPAIGN_STATUS_META) as CampaignStatus[]
                ).map((st) => (
                  <option key={st} value={st}>
                    {CAMPAIGN_STATUS_META[st].labelHe} ({st})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Category Chips */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              id="filter-category-all"
              type="button"
              onClick={() => setSelectedCategory('')}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                selectedCategory === ''
                  ? 'bg-[#0F213D] text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              כל הקטגוריות
            </button>
            {CATEGORIES.map((category) => (
              <button
                key={category}
                id={`filter-category-${category}`}
                type="button"
                onClick={() =>
                  setSelectedCategory((prev) => (prev === category ? '' : category))
                }
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  selectedCategory === category
                    ? 'bg-[#1D4ED8] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {category}
              </button>
            ))}
          </div>
        </div>

        {/* Feed Content */}
        {isLoading ? (
          <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white py-16 text-slate-500">
            <Loader2 className="ml-2.5 h-5 w-5 animate-spin text-blue-600" />
            <span>טוען קמפיינים פעילים...</span>
          </div>
        ) : error ? (
          <div
            role="alert"
            className="flex flex-col items-center gap-3 rounded-2xl border border-red-200 bg-red-50/70 p-8 text-center text-red-800"
          >
            <AlertCircle className="h-7 w-7 text-red-600" />
            <p className="font-semibold">{error}</p>
            <button
              type="button"
              onClick={() => void loadCampaigns()}
              className="rounded-xl bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800 cursor-pointer"
            >
              נסה שוב
            </button>
          </div>
        ) : campaigns.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
            <p className="text-base font-bold text-slate-800">
              לא נמצאו קמפיינים התואמים לסינון שבחרתם
            </p>
            <p className="mt-1.5 text-sm text-slate-500">
              ניתן לנקות את הסינון או לפתוח בקשת ביקוש חדשה עבור המוצר או השירות
              שאתם צריכים.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('');
                  setSelectedStatus('');
                  setSearchQuery('');
                }}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                נקה סינון
              </button>
              <Link
                to="/submit"
                className="rounded-xl bg-[#1D4ED8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1E40AF]"
              >
                פתיחת בקשת ביקוש חדשה
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {campaigns.map((campaign) => (
              <CampaignCard
                key={campaign.id}
                campaign={campaign}
                isBusy={busyCampaignId === campaign.id}
                onQuickJoin={handleQuickJoin}
                onCustomJoin={handleOpenCustomJoin}
                onLeave={handleLeave}
              />
            ))}
          </div>
        )}
      </section>

      {modalCampaign && (
        <JoinCampaignModal
          campaign={modalCampaign}
          isSubmitting={busyCampaignId === modalCampaign.id}
          onClose={() => setModalCampaign(null)}
          onConfirm={handleConfirmCustomJoin}
        />
      )}
    </div>
  );
}

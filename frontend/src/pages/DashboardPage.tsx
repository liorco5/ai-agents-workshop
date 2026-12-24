import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import {
  AlertCircle,
  BadgeCheck,
  Building2,
  CheckCircle2,
  Clock,
  Loader2,
  Mail,
  MapPin,
  PlusCircle,
  Tag,
  Wallet,
  X,
} from 'lucide-react';
import { fetchMyDashboard, leaveCampaign } from '../api/campaigns';
import { NonBindingNotice } from '../components/common/NonBindingNotice';
import { ProgressBar } from '../components/common/ProgressBar';
import { StatusBadge } from '../components/common/StatusBadge';
import { useAuth } from '../context/authContextStore';
import type { StudentDashboardResponse } from '../types';

export function DashboardPage() {
  const { student, isAuthenticated, isLoading: authLoading } = useAuth();
  const location = useLocation();
  const state = location.state as { banner?: string } | null;

  const [dashboard, setDashboard] = useState<StudentDashboardResponse | null>(
    null,
  );
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [leavingId, setLeavingId] = useState<number | null>(null);
  const [banner, setBanner] = useState<string | null>(state?.banner || null);

  const loadDashboard = useCallback(async () => {
    try {
      const data = await fetchMyDashboard();
      setDashboard(data);
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'שגיאה בטעינת הנתונים האישיים',
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isAuthenticated) return;
    let active = true;
    fetchMyDashboard()
      .then((data) => {
        if (!active) return;
        setDashboard(data);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : 'שגיאה בטעינת הנתונים האישיים',
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  if (authLoading) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500">
        <Loader2 className="ml-2 h-5 w-5 animate-spin text-blue-600" />
        <span>טוען את החשבון...</span>
      </div>
    );
  }

  if (!isAuthenticated || !student) {
    return <Navigate to="/login" state={{ from: '/dashboard' }} replace />;
  }

  const handleLeave = async (campaignId: number) => {
    setLeavingId(campaignId);
    try {
      await leaveCampaign(campaignId);
      setBanner('הבעת העניין הוסרה בהצלחה מהקמפיין.');
      await loadDashboard();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'לא ניתן היה להסיר את ההצטרפות',
      );
    } finally {
      setLeavingId(null);
    }
  };

  return (
    <div className="space-y-7">
      {/* Student Profile Header */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-extrabold text-[#0F213D]">
                שלום, {student.full_name}
              </h1>
              {student.is_verified ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                  <BadgeCheck className="h-3.5 w-3.5" />
                  <span>סטודנט/ית מאומת/ת</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                  <Clock className="h-3.5 w-3.5" />
                  <span>אימות אקדמי בסיסי</span>
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <Building2 className="h-4 w-4 text-slate-400" />
                {student.campus}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Mail className="h-4 w-4 text-slate-400" />
                {student.email}
              </span>
            </div>
          </div>

          <Link
            id="dashboard-new-demand-btn"
            to="/submit"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#1E40AF]"
          >
            <PlusCircle className="h-4 w-4" />
            <span>בקשת ביקוש חדשה</span>
          </Link>
        </div>

        {/* Summary KPI Strip */}
        <div className="mt-6 grid grid-cols-1 gap-3 border-t border-slate-100 pt-5 sm:grid-cols-3">
          <div className="rounded-xl bg-slate-50 px-4 py-3.5">
            <p className="text-xs font-medium text-slate-500">
              קמפיינים שאליהם הצטרפת
            </p>
            <p className="mt-1 text-2xl font-extrabold text-[#0F213D]">
              {dashboard?.total_joined ?? 0}
            </p>
          </div>
          <div className="rounded-xl bg-blue-50/70 px-4 py-3.5">
            <p className="text-xs font-medium text-blue-700">באוסף ביקוש</p>
            <p className="mt-1 text-2xl font-extrabold text-blue-900">
              {dashboard?.collecting_count ?? 0}
            </p>
          </div>
          <div className="rounded-xl bg-emerald-50/70 px-4 py-3.5">
            <p className="text-xs font-medium text-emerald-700">
              הגיעו ליעד / במחקר שוק
            </p>
            <p className="mt-1 text-2xl font-extrabold text-emerald-900">
              {(dashboard?.qualified_count ?? 0) +
                (dashboard?.researching_count ?? 0)}
            </p>
          </div>
        </div>
      </section>

      <NonBindingNotice compact />

      {banner && (
        <div
          role="status"
          className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>{banner}</span>
          </div>
          <button
            type="button"
            onClick={() => setBanner(null)}
            aria-label="סגור הודעה"
            className="text-emerald-700 hover:text-emerald-950 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Joined Campaigns List */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold text-[#0F213D]">הקמפיינים שלי</h2>

        {isLoading ? (
          <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white py-14 text-slate-500">
            <Loader2 className="ml-2 h-5 w-5 animate-spin text-blue-600" />
            <span>טוען את הקמפיינים שלך...</span>
          </div>
        ) : error ? (
          <div
            role="alert"
            className="flex items-center gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-5 text-sm font-medium text-red-800"
          >
            <AlertCircle className="h-5 w-5 shrink-0 text-red-600" />
            <span>{error}</span>
          </div>
        ) : !dashboard || dashboard.items.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
            <p className="text-base font-bold text-slate-800">
              עדיין לא הצטרפת לאף קמפיין
            </p>
            <p className="mt-1.5 text-sm text-slate-500">
              עיינו בקמפיינים הפעילים בקמפוס או פתחו בקשת ביקוש חדשה ללא התחייבות.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <Link
                to="/campaigns"
                className="rounded-xl bg-[#1D4ED8] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1E40AF]"
              >
                לצפייה בקמפיינים פעילים
              </Link>
              <Link
                to="/submit"
                className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                פתיחת בקשת ביקוש
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {dashboard.items.map((item) => {
              const { campaign } = item;
              return (
                <article
                  key={item.demand_id}
                  id={`dashboard-item-${campaign.id}`}
                  className="sp-card p-5 sm:p-6"
                >
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                          <Tag className="h-3.5 w-3.5 text-slate-500" />
                          {campaign.category}
                        </span>
                        <StatusBadge status={campaign.status} showEnglish />
                      </div>
                      <h3 className="text-lg font-bold text-[#0F213D]">
                        {campaign.title}
                      </h3>
                      <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm text-slate-600">
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="h-4 w-4 text-slate-400" />
                          {campaign.location}
                        </span>
                        <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
                          <Wallet className="h-4 w-4 text-blue-600" />
                          התקציב שלך: עד {item.max_budget.toLocaleString('he-IL')} ₪
                        </span>
                      </div>
                      {item.notes && (
                        <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
                          <span className="font-semibold text-slate-700">
                            ההערות שלך:{' '}
                          </span>
                          {item.notes}
                        </p>
                      )}
                    </div>

                    <button
                      id={`dashboard-leave-btn-${campaign.id}`}
                      type="button"
                      disabled={leavingId === campaign.id}
                      onClick={() => handleLeave(campaign.id)}
                      className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-600 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700 disabled:opacity-50 cursor-pointer"
                    >
                      {leavingId === campaign.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <X className="h-3.5 w-3.5" />
                      )}
                      <span>ביטול הבעת עניין</span>
                    </button>
                  </div>

                  <div className="mt-4 border-t border-slate-100 pt-4">
                    <ProgressBar
                      current={campaign.interested_count}
                      target={campaign.target_threshold}
                      percentage={campaign.progress_percentage}
                      status={campaign.status}
                    />
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Building2, Eye, Pencil, Shield } from 'lucide-react';
import { listCampuses } from '../../api/portal';
import { useAuth } from '../../context/authContextStore';
import type { Campus } from '../../types';

interface SuperAdminCampusRibbonProps {
  mode: 'portal' | 'union';
  activeCampusId: number | null;
  activeCampus?: Campus | null;
  onSelectCampus: (campusId: number) => void;
}

export function SuperAdminCampusRibbon({
  mode,
  activeCampusId,
  activeCampus,
  onSelectCampus,
}: SuperAdminCampusRibbonProps) {
  const { student } = useAuth();
  const navigate = useNavigate();
  const [campuses, setCampuses] = useState<Campus[]>([]);

  useEffect(() => {
    if (student?.role !== 'super_admin') return;
    let mounted = true;
    listCampuses(true)
      .then((rows) => {
        if (mounted) setCampuses(rows);
      })
      .catch(() => {
        // Keep current campus display if list fails
      });
    return () => {
      mounted = false;
    };
  }, [student?.role]);

  // Strict RBAC guard: NEVER render for student or union_manager
  if (!student || student.role !== 'super_admin') {
    return null;
  }

  const currentCampus =
    activeCampus ||
    campuses.find((c) => c.id === activeCampusId) ||
    campuses[0] ||
    null;

  const targetId = activeCampusId ?? currentCampus?.id ?? null;
  const portalHref = targetId ? `/portal?campus_id=${targetId}` : '/portal';
  const unionHref = targetId ? `/union?campus_id=${targetId}` : '/union';

  return (
    <div
      id="super-admin-campus-ribbon"
      role="region"
      aria-label="סרגל מנהל מערכת למעבר בין קמפוסים"
      className="sticky top-0 z-40 w-full border-b border-white/15 bg-[#13111C] text-white shadow-md"
    >
      <div className="mx-auto flex max-w-7xl flex-col gap-2 px-3 py-2.5 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:gap-4 lg:py-2">
        {/* Row 1: Indicator + Campus Selector */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#C8FF00] px-2.5 py-1 text-[11px] font-black text-[#0F0F17]">
            <Shield className="h-3.5 w-3.5" aria-hidden="true" />
            <span>מצב מנהל מערכת</span>
          </span>

          {currentCampus && !currentCampus.is_active && (
            <span className="inline-flex shrink-0 items-center rounded-full bg-amber-400/20 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-200 border border-amber-300/30">
              קמפוס מושהה
            </span>
          )}

          <div className="flex min-w-0 flex-1 items-center gap-1.5 sm:flex-initial">
            <Building2 className="hidden h-4 w-4 shrink-0 text-[#C8FF00] sm:block" aria-hidden="true" />
            <label htmlFor="admin-ribbon-campus-select" className="sr-only">
              בחר קמפוס לצפייה או עריכה
            </label>
            <select
              id="admin-ribbon-campus-select"
              value={targetId ?? ''}
              onChange={(e) => {
                const nextId = Number(e.target.value);
                if (nextId > 0) onSelectCampus(nextId);
              }}
              className="min-h-[44px] w-full min-w-0 max-w-full rounded-xl border border-white/20 bg-white/10 px-3 py-1.5 text-sm font-bold text-white focus:border-[#C8FF00] focus:outline-none sm:w-auto sm:min-w-[220px] lg:min-h-[38px] cursor-pointer"
            >
              {campuses.length === 0 && currentCampus && (
                <option value={currentCampus.id} className="bg-[#13111C] text-white">
                  {currentCampus.name}
                </option>
              )}
              {campuses.map((c) => (
                <option key={c.id} value={c.id} className="bg-[#13111C] text-white">
                  {c.name}
                  {!c.is_active ? ' (מושהה)' : ''}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Row 2 on mobile / Right on desktop: Mode Toggle + Back to Admin Console */}
        <div className="flex flex-wrap items-center justify-between gap-2 lg:justify-end">
          <div
            role="group"
            aria-label="מעבר בין מצב צפייה כסטודנט לעריכת קמפוס"
            className="inline-flex rounded-full border border-white/15 bg-white/8 p-0.5"
          >
            <button
              id="admin-ribbon-mode-portal"
              type="button"
              onClick={() => navigate(portalHref)}
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-extrabold transition-colors cursor-pointer ${
                mode === 'portal'
                  ? 'bg-[#C8FF00] text-[#0F0F17]'
                  : 'text-white/85 hover:text-white'
              }`}
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span>צפייה כסטודנט</span>
            </button>
            <button
              id="admin-ribbon-mode-union"
              type="button"
              onClick={() => navigate(unionHref)}
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-extrabold transition-colors cursor-pointer ${
                mode === 'union'
                  ? 'bg-[#C8FF00] text-[#0F0F17]'
                  : 'text-white/85 hover:text-white'
              }`}
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              <span>עריכת קמפוס</span>
            </button>
          </div>

          <Link
            id="admin-ribbon-exit-btn"
            to="/admin/campuses"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-extrabold text-white transition-colors hover:bg-white/20"
          >
            <ArrowRight className="h-3.5 w-3.5 text-[#C8FF00]" aria-hidden="true" />
            <span>חזרה לקונסולת הניהול</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

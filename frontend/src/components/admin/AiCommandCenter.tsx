import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Bot,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  Crown,
  FileEdit,
  Gift,
  Handshake,
  Loader2,
  Megaphone,
  Play,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  X,
  XCircle,
} from 'lucide-react';
import {
  approveAgentProposal,
  createAgentRun,
  fetchAgentRoster,
  listAgentRuns,
  rejectAgentProposal,
} from '../../api/agents';
import { useSiteConfig } from '../../context/siteConfigStore';
import { useToast } from '../../context/toastStore';
import type {
  AgentProposal,
  AgentProposalType,
  AgentRosterResponse,
  AgentRun,
  Campaign,
} from '../../types';

const QUICK_MISSIONS: Array<{ label: string; prompt: string; tag: string }> = [
  {
    tag: 'תפעול יומי',
    label: 'סרוק את המערכת ותן דוח תפעולי להיום',
    prompt:
      'סרוק את המערכת ותן דוח תפעולי להיום: בדוק קמפיינים הקרובים ליעד, הטבות במלאי נמוך או קרובות לפקיעה, ושיעור מימוש שוברי QR, והפק רשימת פעולות מתועדפת.',
  },
  {
    tag: 'מו״מ B2B',
    label: 'בנה תיק מו״מ לספקים עבור הקמפיין הכי חם',
    prompt:
      'נתח את הקמפיין עם הביקוש הגבוה ביותר במערכת, בצע מחקר שוק לקטגוריה שלו ביפו/אונליין, ובנה תיק מו״מ מלא הכולל מייל פנייה, הודעת וואטסאפ לבעלי עסקים, מדרגות הנחה ומענה להתנגדויות.',
  },
  {
    tag: 'שיווק קמפוס',
    label: 'נסח הודעת אגודה והודעת וואטסאפ לקמפיין פעיל',
    prompt:
      'בחר את הקמפיין הפעיל המבטיח ביותר במערכת ונסח עבורו טיוטת הודעה ללוח הודעות האגודה + הודעת וואטסאפ ויראלית לשיתוף בקבוצות סטודנטים (תוך הדגשה שההצטרפות ללא התחייבות).',
  },
  {
    tag: 'שדרוג CMS',
    label: 'שדרג את הקופי של עמוד הבית',
    prompt:
      'בחן את הקופי הנוכחי של עמוד הבית ב-Site CMS ואת הקמפיינים הפעילים, והצע שדרוג חד, עריכתי וממיר לכותרות ה-Hero והסגירה עבור הסטודנטים בקמפוסים הפעילים בפלטפורמה.',
  },
];

const PROPOSAL_TYPE_META: Record<
  AgentProposalType,
  { label: string; badgeClass: string }
> = {
  announcement_draft: {
    label: 'הודעת אגודה (יפורסם בלוח)',
    badgeClass: 'bg-[#EDE7FF] text-[#5B2EE6]',
  },
  cms_update: {
    label: 'עדכון CMS (יתפרסם באתר)',
    badgeClass: 'bg-sky-50 text-sky-800',
  },
  benefit_draft: {
    label: 'טיוטת הטבה (תישמר במערכת)',
    badgeClass: 'bg-emerald-50 text-emerald-800',
  },
  merchant_outreach: {
    label: 'תיק פנייה לספקים (B2B)',
    badgeClass: 'bg-amber-50 text-amber-900',
  },
  ops_action: {
    label: 'פעולה תפעולית מתועדפת',
    badgeClass: 'bg-slate-100 text-slate-800',
  },
};

function getAgentIcon(role: string) {
  switch (role) {
    case 'chief_orchestrator':
      return <Crown className="h-5 w-5" />;
    case 'market_research_agent':
      return <Search className="h-4 w-4" />;
    case 'negotiation_agent':
      return <Handshake className="h-4 w-4" />;
    case 'content_marketing_agent':
      return <Megaphone className="h-4 w-4" />;
    case 'ops_analytics_agent':
      return <TrendingUp className="h-4 w-4" />;
    default:
      return <Bot className="h-4 w-4" />;
  }
}

function RunStatusPill({ status }: { status: AgentRun['status'] }) {
  const styles: Record<AgentRun['status'], { label: string; cls: string }> = {
    running: { label: 'רץ כעת', cls: 'bg-sky-50 text-sky-800' },
    awaiting_approval: {
      label: 'ממתין לאישור HITL',
      cls: 'bg-amber-100 text-amber-900',
    },
    completed: { label: 'הושלם', cls: 'bg-emerald-50 text-emerald-800' },
    failed: { label: 'נכשל', cls: 'bg-red-50 text-red-700' },
  };
  const cfg = styles[status] || styles.completed;
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${cfg.cls}`}
    >
      {cfg.label}
    </span>
  );
}

interface AiCommandCenterProps {
  campaigns: Campaign[];
  onDataMutated?: () => Promise<void> | void;
}

export function AiCommandCenter({
  campaigns,
  onDataMutated,
}: AiCommandCenterProps) {
  const toast = useToast();
  const { refreshSiteConfig } = useSiteConfig();

  const [roster, setRoster] = useState<AgentRosterResponse | null>(null);
  const [runs, setRuns] = useState<AgentRun[]>([]);
  const [selectedRunId, setSelectedRunId] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Mission Control Form
  const [missionPrompt, setMissionPrompt] = useState('');
  const [targetCampaignId, setTargetCampaignId] = useState<string>('');
  const [isLaunching, setIsLaunching] = useState(false);

  // Timeline expand state
  const [expandedSteps, setExpandedSteps] = useState<Record<string, boolean>>(
    {},
  );

  // HITL Proposal review state
  const [proposalFilter, setProposalFilter] = useState<'pending' | 'all'>(
    'pending',
  );
  const [busyProposalId, setBusyProposalId] = useState<number | null>(null);
  const [editingProposalId, setEditingProposalId] = useState<number | null>(
    null,
  );
  const [editDraft, setEditDraft] = useState<Record<string, unknown>>({});

  const loadCommandCenter = useCallback(async () => {
    try {
      const [rosterData, runsData] = await Promise.all([
        fetchAgentRoster(),
        listAgentRuns(20),
      ]);
      setRoster(rosterData);
      setRuns(runsData);
      setSelectedRunId((prev) =>
        prev && runsData.some((r) => r.id === prev)
          ? prev
          : (runsData[0]?.id ?? null),
      );
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'שגיאה בטעינת מרכז הסוכנים',
      );
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    let active = true;
    Promise.all([fetchAgentRoster(), listAgentRuns(20)])
      .then(([rosterData, runsData]) => {
        if (!active) return;
        setRoster(rosterData);
        setRuns(runsData);
        setSelectedRunId((prev) =>
          prev && runsData.some((r) => r.id === prev)
            ? prev
            : (runsData[0]?.id ?? null),
        );
      })
      .catch((err) => {
        if (!active) return;
        toast.error(
          err instanceof Error ? err.message : 'שגיאה בטעינת מרכז הסוכנים',
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [toast]);

  const handleLaunchMission = async (
    e?: FormEvent,
    overridePrompt?: string,
  ) => {
    e?.preventDefault();
    const promptToRun = (overridePrompt ?? missionPrompt).trim();
    if (promptToRun.length < 3) {
      toast.error('יש להזין משימה ברורה למנהל הראשי (לפחות 3 תווים)');
      return;
    }
    setIsLaunching(true);
    try {
      const createdRun = await createAgentRun({
        mission_prompt: promptToRun,
        target_campaign_id: targetCampaignId ? Number(targetCampaignId) : null,
      });
      setRuns((prev) => [createdRun, ...prev]);
      setSelectedRunId(createdRun.id);
      setMissionPrompt('');
      toast.success(
        createdRun.proposals.length > 0
          ? `המשימה הושלמה — ${createdRun.proposals.length} הצעות פעולה ממתינות לאישורך`
          : 'המשימה הושלמה בהצלחה',
      );
      const updatedRoster = await fetchAgentRoster();
      setRoster(updatedRoster);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'שגיאה בהפעלת צוות הסוכנים',
      );
    } finally {
      setIsLaunching(false);
    }
  };

  const startEditingProposal = (proposal: AgentProposal) => {
    setEditingProposalId(proposal.id);
    setEditDraft(JSON.parse(JSON.stringify(proposal.payload)));
  };

  const handleApproveProposal = async (proposal: AgentProposal) => {
    setBusyProposalId(proposal.id);
    try {
      const override =
        editingProposalId === proposal.id ? editDraft : undefined;
      const res = await approveAgentProposal(proposal.id, override);
      toast.success(res.execution_message);
      setEditingProposalId(null);
      setEditDraft({});

      // Update local state cleanly
      setRuns((prev) =>
        prev.map((run) =>
          run.id !== proposal.run_id
            ? run
            : {
                ...run,
                status: res.run_status,
                proposals: run.proposals.map((p) =>
                  p.id === proposal.id ? res.proposal : p,
                ),
              },
        ),
      );
      if (proposal.proposal_type === 'cms_update') {
        await refreshSiteConfig();
      }
      if (onDataMutated) {
        await onDataMutated();
      }
      const updatedRoster = await fetchAgentRoster();
      setRoster(updatedRoster);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'שגיאה באישור וביצוע ההצעה',
      );
    } finally {
      setBusyProposalId(null);
    }
  };

  const handleRejectProposal = async (proposal: AgentProposal) => {
    setBusyProposalId(proposal.id);
    try {
      const res = await rejectAgentProposal(proposal.id);
      toast.info(res.execution_message);
      setEditingProposalId(null);
      setRuns((prev) =>
        prev.map((run) =>
          run.id !== proposal.run_id
            ? run
            : {
                ...run,
                status: res.run_status,
                proposals: run.proposals.map((p) =>
                  p.id === proposal.id ? res.proposal : p,
                ),
              },
        ),
      );
      const updatedRoster = await fetchAgentRoster();
      setRoster(updatedRoster);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'שגיאה בדחיית ההצעה');
    } finally {
      setBusyProposalId(null);
    }
  };

  const copyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`${label} הועתק ללוח`);
    } catch {
      toast.error('לא ניתן היה להעתיק ללוח');
    }
  };

  const supervisor = roster?.agents.find((a) => a.is_supervisor);
  const specialists = roster?.agents.filter((a) => !a.is_supervisor) ?? [];
  const selectedRun = runs.find((r) => r.id === selectedRunId) ?? runs[0] ?? null;

  const allProposals = runs.flatMap((r) => r.proposals);
  const visibleProposals =
    proposalFilter === 'pending'
      ? allProposals.filter((p) => p.status === 'pending')
      : allProposals;
  const pendingCount = allProposals.filter((p) => p.status === 'pending').length;

  const toggleStep = (key: string) => {
    setExpandedSteps((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-36 animate-pulse rounded-3xl bg-white" />
        <div className="grid gap-4 md:grid-cols-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-32 animate-pulse rounded-2xl bg-white" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div id="admin-ai-command-center" className="space-y-8">
      {/* Header & Readiness Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EAE6DF] pb-5">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-2xl font-black text-[#0F0F17]">
              מרכז הסוכנים (AI Command Center)
            </h2>
            <span
              id="agent-llm-status-badge"
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold ${
                roster?.llm_ready
                  ? 'bg-emerald-50 text-emerald-800'
                  : 'bg-amber-100 text-amber-900'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  roster?.llm_ready ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
              />
              <span>
                {roster?.llm_ready
                  ? `מחובר: ${roster.llm_model}`
                  : 'ממתין להגדרת GEMINI_API_KEY'}
              </span>
            </span>
          </div>
          <p className="mt-1 text-sm text-[#525266]">
            ארכיטקטורת Supervisor-Worker עם גישת קריאה חיה ל-PostgreSQL ואישור
            אנושי מחייב (HITL) לפני כל פעולה במערכת.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadCommandCenter()}
          className="sp-btn-secondary inline-flex cursor-pointer items-center gap-1.5 px-4 py-2 text-xs"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>רענן נתונים</span>
        </button>
      </div>

      {/* Missing API Key Graceful Banner */}
      {roster && !roster.llm_ready && (
        <div
          id="agent-missing-key-banner"
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950"
        >
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
          <div className="space-y-1">
            <p className="font-black">נדרשת הגדרת מפתח Gemini API בסביבת השרת</p>
            <p className="text-xs leading-relaxed text-amber-900">
              {roster.llm_message}
            </p>
          </div>
        </div>
      )}

      {/* 1. AGENT ORG-CHART / ROSTER HIERARCHY */}
      <section aria-label="מבנה ארגון הסוכנים" className="space-y-4">
        {/* Chief Orchestrator Top Node */}
        {supervisor && (
          <div className="relative overflow-hidden rounded-[1.75rem] bg-[#13111C] p-6 text-white shadow-lg">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -left-20 -top-20 h-56 w-56 rounded-full bg-[#6C3DFF]/30 blur-3xl"
            />
            <div className="relative z-10 flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#C8FF00] text-[#0F0F17]">
                  <Crown className="h-6 w-6" />
                </div>
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-extrabold text-[#C8FF00]">
                      SUPERVISOR
                    </span>
                    <h3 className="text-lg font-black text-white">
                      {supervisor.hebrew_title}
                    </h3>
                  </div>
                  <p className="max-w-2xl text-xs leading-relaxed text-white/80 sm:text-sm">
                    {supervisor.responsibility}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-5 border-t border-white/15 pt-3 text-right lg:border-t-0 lg:pt-0">
                <div>
                  <p className="text-[11px] font-bold text-white/65">
                    משימות שנוהלו
                  </p>
                  <p className="text-2xl font-black text-[#C8FF00] tabular-nums">
                    {roster?.total_runs ?? 0}
                  </p>
                </div>
                <div className="h-8 w-px bg-white/15" />
                <div>
                  <p className="text-[11px] font-bold text-white/65">
                    ממתינות לאישור
                  </p>
                  <p className="text-2xl font-black text-white tabular-nums">
                    {pendingCount}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Org-chart vertical connector */}
        <div
          aria-hidden="true"
          className="hidden justify-center lg:flex"
        >
          <div className="h-5 w-0.5 bg-[#DCD6CC]" />
        </div>

        {/* 4 Specialized Sub-Agents Open Hairline Strip */}
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {specialists.map((agent) => (
            <div
              key={agent.role}
              className="flex flex-col justify-between rounded-2xl border border-[#EAE6DF] bg-white p-4 transition-colors hover:border-[#6C3DFF]/50"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EDE7FF] text-[#5B2EE6]">
                    {getAgentIcon(agent.role)}
                  </span>
                  <span className="rounded-full bg-[#F8F6F3] px-2.5 py-0.5 font-mono text-[11px] font-black text-[#0F0F17] tabular-nums">
                    {agent.tasks_handled} משימות
                  </span>
                </div>
                <div>
                  <h4 className="text-sm font-black text-[#0F0F17]">
                    {agent.hebrew_title}
                  </h4>
                  <p className="mt-1 text-xs leading-relaxed text-[#525266]">
                    {agent.responsibility}
                  </p>
                </div>
              </div>
              <div className="mt-3 flex items-center gap-1.5 border-t border-[#EAE6DF] pt-2.5 text-[11px] font-bold text-[#525266]">
                <span
                  className={`h-2 w-2 rounded-full ${
                    agent.status === 'ready' ? 'bg-emerald-500' : 'bg-amber-400'
                  }`}
                />
                <span>
                  {agent.status === 'ready' ? 'זמין להאצלת משימות' : 'ממתין למפתח'}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 2. MISSION CONTROL BAR */}
      <section className="sp-card space-y-4 p-5 sm:p-6">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-[#6C3DFF]" />
          <h3 className="text-base font-black text-[#0F0F17]">
            לוח פקודות — שיגור משימה למנהל הראשי
          </h3>
        </div>

        <form onSubmit={(e) => void handleLaunchMission(e)} className="space-y-3">
          <textarea
            id="agent-mission-input"
            rows={3}
            value={missionPrompt}
            onChange={(e) => setMissionPrompt(e.target.value)}
            placeholder="כתבו משימה חופשית בעברית למנהל הראשי... לדוגמה: נתח את הקמפיינים הפעילים, זהה איזה מהם קרוב ליעד והכן הודעת אגודה ותיק מו״מ לספקים."
            className="sp-input text-sm"
          />

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-1 flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-2">
              <label
                htmlFor="agent-target-campaign"
                className="shrink-0 text-xs font-extrabold text-[#525266]"
              >
                מיקוד בקמפיין (אופציונלי):
              </label>
              <select
                id="agent-target-campaign"
                value={targetCampaignId}
                onChange={(e) => setTargetCampaignId(e.target.value)}
                className="sp-input w-full py-1.5 text-xs sm:max-w-xs"
              >
                <option value="">כל הקמפוסים (סריקה מלאה)</option>
                {campaigns.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title} ({c.interested_count}/{c.target_threshold})
                  </option>
                ))}
              </select>
            </div>

            <button
              id="agent-launch-btn"
              type="submit"
              disabled={isLaunching}
              className="sp-btn-primary inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 px-6 py-2.5 text-sm disabled:opacity-60 sm:w-auto"
            >
              {isLaunching ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>המנהל הראשי והסוכנים עובדים...</span>
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  <span>שגר משימה למנהל הראשי</span>
                </>
              )}
            </button>
          </div>
        </form>

        {/* 4 One-Click Quick Missions */}
        <div className="border-t border-[#EAE6DF] pt-4">
          <p className="mb-2.5 text-xs font-extrabold text-[#525266]">
            משימות מהירות בקליק:
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            {QUICK_MISSIONS.map((qm) => (
              <button
                key={qm.label}
                type="button"
                disabled={isLaunching}
                onClick={() => void handleLaunchMission(undefined, qm.prompt)}
                className="flex min-h-[44px] cursor-pointer items-center justify-between gap-2 rounded-2xl border border-[#EAE6DF] bg-[#F8F6F3] px-3.5 py-2.5 text-right transition-colors hover:border-[#6C3DFF] hover:bg-white disabled:opacity-50"
              >
                <div className="min-w-0">
                  <span className="text-[10px] font-black text-[#6C3DFF]">
                    {qm.tag}
                  </span>
                  <p className="truncate text-xs font-extrabold text-[#0F0F17]">
                    {qm.label}
                  </p>
                </div>
                <Play className="h-3.5 w-3.5 shrink-0 text-[#6C3DFF]" />
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 3. HUMAN-IN-THE-LOOP (HITL) APPROVAL QUEUE */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EAE6DF] pb-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[#6C3DFF]" />
            <h3 className="text-lg font-black text-[#0F0F17]">
              תור אישורים אנושי (Human-in-the-Loop)
            </h3>
            {pendingCount > 0 && (
              <span className="rounded-full bg-[#6C3DFF] px-2.5 py-0.5 text-xs font-black text-white tabular-nums">
                {pendingCount} ממתינות
              </span>
            )}
          </div>
          <div className="inline-flex rounded-full border border-[#EAE6DF] bg-white p-0.5 text-xs font-extrabold">
            <button
              type="button"
              onClick={() => setProposalFilter('pending')}
              className={`cursor-pointer rounded-full px-3.5 py-1.5 transition-colors ${
                proposalFilter === 'pending'
                  ? 'bg-[#13111C] text-[#C8FF00]'
                  : 'text-[#525266]'
              }`}
            >
              ממתינות ({pendingCount})
            </button>
            <button
              type="button"
              onClick={() => setProposalFilter('all')}
              className={`cursor-pointer rounded-full px-3.5 py-1.5 transition-colors ${
                proposalFilter === 'all'
                  ? 'bg-[#13111C] text-[#C8FF00]'
                  : 'text-[#525266]'
              }`}
            >
              הכול ({allProposals.length})
            </button>
          </div>
        </div>

        {visibleProposals.length === 0 ? (
          <div className="border-y border-[#EAE6DF] py-10 text-center">
            <p className="text-sm font-black text-[#0F0F17]">
              {proposalFilter === 'pending'
                ? 'אין הצעות הממתינות לאישור כרגע'
                : 'עדיין לא נוצרו הצעות פעולה'}
            </p>
            <p className="mt-1 text-xs text-[#525266]">
              שגרו משימה למנהל הראשי למעלה כדי שצוות הסוכנים יפיק טיוטות והמלצות
              לאישורכם.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {visibleProposals.map((prop) => {
              const meta =
                PROPOSAL_TYPE_META[prop.proposal_type] ||
                PROPOSAL_TYPE_META.ops_action;
              const isPending = prop.status === 'pending';
              const isBusy = busyProposalId === prop.id;
              const isEditing = editingProposalId === prop.id;

              const payload = prop.payload || {};
              const outreachCopy = [
                payload.email_subject
                  ? `נושא: ${String(payload.email_subject)}`
                  : '',
                payload.email_body ? String(payload.email_body) : '',
                payload.whatsapp_pitch
                  ? `\n--- וואטסאפ ---\n${String(payload.whatsapp_pitch)}`
                  : '',
                payload.whatsapp_share_copy
                  ? `\n--- וואטסאפ לסטודנטים ---\n${String(payload.whatsapp_share_copy)}`
                  : '',
              ]
                .filter(Boolean)
                .join('\n\n');

              return (
                <article
                  key={prop.id}
                  id={`agent-proposal-card-${prop.id}`}
                  className="sp-card flex flex-col justify-between gap-4 p-5"
                >
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${meta.badgeClass}`}
                      >
                        {meta.label}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                          prop.status === 'approved'
                            ? 'bg-emerald-50 text-emerald-800'
                            : prop.status === 'rejected'
                              ? 'bg-red-50 text-red-700'
                              : 'bg-amber-100 text-amber-900'
                        }`}
                      >
                        {prop.status === 'approved' ? (
                          <>
                            <CheckCircle2 className="h-3 w-3" />
                            <span>אושר ובוצע</span>
                          </>
                        ) : prop.status === 'rejected' ? (
                          <>
                            <XCircle className="h-3 w-3" />
                            <span>נדחה</span>
                          </>
                        ) : (
                          <>
                            <Clock className="h-3 w-3" />
                            <span>ממתין לאישור</span>
                          </>
                        )}
                      </span>
                    </div>

                    <div>
                      <p className="text-[11px] font-bold text-[#6C3DFF]">
                        {prop.agent_hebrew_title} • הרצה #{prop.run_id}
                      </p>
                      <h4 className="mt-0.5 text-base font-black text-[#0F0F17]">
                        {prop.title}
                      </h4>
                    </div>

                    {/* Editable or Preview Payload */}
                    {isEditing && prop.proposal_type === 'announcement_draft' ? (
                      <div className="space-y-2 rounded-2xl border border-[#6C3DFF]/40 bg-[#F8F6F3] p-3">
                        <input
                          value={String(editDraft.title ?? prop.title)}
                          onChange={(e) =>
                            setEditDraft((prev) => ({
                              ...prev,
                              title: e.target.value,
                            }))
                          }
                          placeholder="כותרת ההודעה"
                          className="sp-input py-1.5 text-xs font-bold"
                        />
                        <textarea
                          rows={3}
                          value={String(editDraft.body ?? '')}
                          onChange={(e) =>
                            setEditDraft((prev) => ({
                              ...prev,
                              body: e.target.value,
                            }))
                          }
                          placeholder="תוכן ההודעה"
                          className="sp-input py-1.5 text-xs"
                        />
                        <input
                          value={String(editDraft.tag ?? 'עדכון קמפוס')}
                          onChange={(e) =>
                            setEditDraft((prev) => ({
                              ...prev,
                              tag: e.target.value,
                            }))
                          }
                          placeholder="תגית"
                          className="sp-input py-1.5 text-xs"
                        />
                      </div>
                    ) : isEditing && prop.proposal_type === 'cms_update' ? (
                      <div className="space-y-2 rounded-2xl border border-[#6C3DFF]/40 bg-[#F8F6F3] p-3">
                        <label className="block text-[11px] font-bold text-[#525266]">
                          כותרת Hero (עמוד הבית)
                        </label>
                        <input
                          value={String(
                            (
                              (editDraft.landing as Record<string, unknown>) ||
                              editDraft
                            ).hero_title ?? '',
                          )}
                          onChange={(e) => {
                            const val = e.target.value;
                            setEditDraft((prev) => {
                              const landingObj =
                                prev.landing && typeof prev.landing === 'object'
                                  ? {
                                      ...(prev.landing as Record<
                                        string,
                                        unknown
                                      >),
                                      hero_title: val,
                                    }
                                  : { hero_title: val };
                              return { ...prev, landing: landingObj };
                            });
                          }}
                          className="sp-input py-1.5 text-xs font-bold"
                        />
                        <label className="block text-[11px] font-bold text-[#525266]">
                          תת-כותרת Hero
                        </label>
                        <textarea
                          rows={2}
                          value={String(
                            (
                              (editDraft.landing as Record<string, unknown>) ||
                              editDraft
                            ).hero_subtitle ?? '',
                          )}
                          onChange={(e) => {
                            const val = e.target.value;
                            setEditDraft((prev) => {
                              const landingObj =
                                prev.landing && typeof prev.landing === 'object'
                                  ? {
                                      ...(prev.landing as Record<
                                        string,
                                        unknown
                                      >),
                                      hero_subtitle: val,
                                    }
                                  : { hero_subtitle: val };
                              return { ...prev, landing: landingObj };
                            });
                          }}
                          className="sp-input py-1.5 text-xs"
                        />
                      </div>
                    ) : (
                      <div className="space-y-2 rounded-2xl border border-[#EAE6DF] bg-[#F8F6F3]/80 p-3.5 text-xs leading-relaxed text-[#3E3E52]">
                        {prop.proposal_type === 'announcement_draft' && (
                          <>
                            <p className="font-bold text-[#0F0F17]">
                              {String(payload.title || prop.title)}
                            </p>
                            <p className="whitespace-pre-line">
                              {String(payload.body || '')}
                            </p>
                            {Boolean(payload.whatsapp_share_copy) && (
                              <div className="mt-2 rounded-xl bg-emerald-50 p-2.5 text-emerald-950">
                                <p className="text-[11px] font-black">
                                  טקסט וואטסאפ לסטודנטים:
                                </p>
                                <p className="mt-0.5 whitespace-pre-line">
                                  {String(payload.whatsapp_share_copy)}
                                </p>
                              </div>
                            )}
                          </>
                        )}

                        {prop.proposal_type === 'cms_update' && (
                          <div className="space-y-1.5">
                            {Object.entries(
                              (payload.landing as Record<string, unknown>) ||
                                payload,
                            ).map(([k, v]) => (
                              <div key={k}>
                                <span className="font-mono text-[10px] font-bold text-[#6C3DFF]">
                                  {k}:
                                </span>{' '}
                                <span className="font-semibold text-[#0F0F17]">
                                  {typeof v === 'string'
                                    ? v
                                    : JSON.stringify(v)}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}

                        {prop.proposal_type === 'benefit_draft' && (
                          <div className="space-y-1">
                            <p className="inline-flex items-center gap-1 font-extrabold text-[#0F0F17]">
                              <Gift className="h-3.5 w-3.5 text-[#6C3DFF]" />
                              {String(payload.merchant_name || '')} •{' '}
                              {String(payload.discount_label || '')}
                            </p>
                            <p>{String(payload.description || '')}</p>
                            <p className="font-bold text-[#5B2EE6] tabular-nums">
                              מחיר מוצע: ₪{String(payload.price ?? 0)} (במקום ₪
                              {String(payload.original_price ?? 0)})
                            </p>
                          </div>
                        )}

                        {prop.proposal_type === 'merchant_outreach' && (
                          <div className="space-y-2">
                            {Boolean(payload.email_subject) && (
                              <p className="font-extrabold text-[#0F0F17]">
                                נושא מייל: {String(payload.email_subject)}
                              </p>
                            )}
                            {Boolean(payload.email_body) && (
                              <p className="whitespace-pre-line">
                                {String(payload.email_body)}
                              </p>
                            )}
                            {Boolean(payload.whatsapp_pitch) && (
                              <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-950">
                                <p className="text-[11px] font-black">
                                  פניית וואטסאפ לבעל העסק:
                                </p>
                                <p className="mt-0.5 whitespace-pre-line">
                                  {String(payload.whatsapp_pitch)}
                                </p>
                              </div>
                            )}
                            {Boolean(payload.target_deal_terms) && (
                              <p className="font-semibold text-[#5B2EE6]">
                                תנאי יעד: {String(payload.target_deal_terms)}
                              </p>
                            )}
                          </div>
                        )}

                        {prop.proposal_type === 'ops_action' && (
                          <div className="space-y-1.5">
                            {Boolean(payload.metric_highlight) && (
                              <p className="font-extrabold text-[#0F0F17]">
                                {String(payload.metric_highlight)}
                              </p>
                            )}
                            {Boolean(payload.action_summary) && (
                              <p>{String(payload.action_summary)}</p>
                            )}
                            {Array.isArray(payload.recommended_steps) && (
                              <ul className="list-disc space-y-1 pr-4">
                                {payload.recommended_steps.map((s, idx) => (
                                  <li key={idx}>{String(s)}</li>
                                ))}
                              </ul>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Action Footer */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EAE6DF] pt-3">
                    <div className="flex items-center gap-1.5">
                      {outreachCopy && (
                        <button
                          type="button"
                          onClick={() =>
                            void copyText(outreachCopy, 'הנוסח')
                          }
                          className="inline-flex min-h-[38px] cursor-pointer items-center gap-1 rounded-xl border border-[#EAE6DF] bg-white px-3 py-1.5 text-xs font-extrabold text-[#0F0F17] hover:bg-[#F8F6F3]"
                        >
                          <Copy className="h-3.5 w-3.5" />
                          <span>העתק נוסח</span>
                        </button>
                      )}
                      {isPending &&
                        (prop.proposal_type === 'announcement_draft' ||
                          prop.proposal_type === 'cms_update') && (
                          <button
                            type="button"
                            onClick={() =>
                              isEditing
                                ? setEditingProposalId(null)
                                : startEditingProposal(prop)
                            }
                            className="inline-flex min-h-[38px] cursor-pointer items-center gap-1 rounded-xl border border-[#EAE6DF] bg-white px-3 py-1.5 text-xs font-extrabold text-[#525266] hover:text-[#0F0F17]"
                          >
                            <FileEdit className="h-3.5 w-3.5" />
                            <span>{isEditing ? 'בטל עריכה' : 'ערוך לפני אישור'}</span>
                          </button>
                        )}
                    </div>

                    {isPending && (
                      <div className="flex items-center gap-2">
                        <button
                          id={`reject-proposal-btn-${prop.id}`}
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleRejectProposal(prop)}
                          className="inline-flex min-h-[40px] cursor-pointer items-center gap-1 rounded-full border border-red-200 bg-red-50 px-3.5 py-1.5 text-xs font-extrabold text-[#DC2626] hover:bg-red-100 disabled:opacity-50"
                        >
                          <X className="h-3.5 w-3.5" />
                          <span>דחה</span>
                        </button>
                        <button
                          id={`approve-proposal-btn-${prop.id}`}
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleApproveProposal(prop)}
                          className="sp-btn-primary inline-flex cursor-pointer items-center gap-1.5 px-4 py-2 text-xs disabled:opacity-50"
                        >
                          {isBusy ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Check className="h-3.5 w-3.5" />
                          )}
                          <span>אשר ובצע במערכת</span>
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* 4. LIVE EXECUTION TIMELINE & RUN HISTORY */}
      <section className="space-y-4">
        <div className="border-b border-[#EAE6DF] pb-3">
          <h3 className="text-lg font-black text-[#0F0F17]">
            ציר ביצוע חי והיסטוריית הרצות
          </h3>
          <p className="text-xs text-[#525266]">
            שקיפות מלאה לכל שלב: תוכנית המנהל הראשי, האצלת המשימות לסוכנים,
            זמני תגובה ותקציר המנהלים.
          </p>
        </div>

        {runs.length === 0 ? (
          <div className="border-y border-[#EAE6DF] py-10 text-center text-sm font-bold text-[#525266]">
            טרם בוצעו הרצות של צוות הסוכנים.
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Run History Selector */}
            <div className="divide-y divide-[#EAE6DF] border-y border-[#EAE6DF] lg:col-span-4">
              {runs.map((run) => {
                const active = selectedRun?.id === run.id;
                return (
                  <button
                    key={run.id}
                    type="button"
                    onClick={() => setSelectedRunId(run.id)}
                    className={`flex w-full cursor-pointer flex-col gap-1.5 px-3 py-4 text-right transition-colors ${
                      active ? 'bg-white' : 'hover:bg-white/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-black text-[#6C3DFF]">
                        הרצה #{run.id}
                      </span>
                      <RunStatusPill status={run.status} />
                    </div>
                    <p className="line-clamp-2 text-xs font-extrabold text-[#0F0F17]">
                      {run.mission_prompt}
                    </p>
                    <p className="text-[11px] font-semibold text-[#525266] tabular-nums">
                      {run.steps_trace.length} שלבים • {run.proposals.length}{' '}
                      הצעות פעולה
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Selected Run Executive Brief + Expandable Step Trace */}
            {selectedRun && (
              <div className="space-y-5 lg:col-span-8">
                <div className="rounded-3xl bg-[#13111C] p-6 text-white">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-black text-[#C8FF00]">
                      <Crown className="h-4 w-4" />
                      <span>תקציר מנהלים — הרצה #{selectedRun.id}</span>
                    </span>
                    <RunStatusPill status={selectedRun.status} />
                  </div>
                  <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-white/90">
                    {selectedRun.executive_summary || 'אין תקציר זמין.'}
                  </p>
                </div>

                {/* Step-by-Step Trace */}
                <div className="divide-y divide-[#EAE6DF] border-y border-[#EAE6DF]">
                  {selectedRun.steps_trace.map((step) => {
                    const stepKey = `${selectedRun.id}-${step.step_index}`;
                    const expanded = expandedSteps[stepKey] ?? true;
                    return (
                      <div key={stepKey} className="py-4">
                        <button
                          type="button"
                          onClick={() => toggleStep(stepKey)}
                          className="flex w-full cursor-pointer items-center justify-between gap-3 text-right"
                        >
                          <div className="flex items-center gap-3">
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#EDE7FF] font-mono text-xs font-black text-[#5B2EE6]">
                              {String(step.step_index).padStart(2, '0')}
                            </span>
                            <div>
                              <p className="text-sm font-black text-[#0F0F17]">
                                {step.hebrew_title}
                              </p>
                              <p className="text-[11px] font-semibold text-[#525266] tabular-nums">
                                {step.phase === 'plan'
                                  ? 'תכנון וניתוב'
                                  : step.phase === 'synthesize'
                                    ? 'בקרה וסינתזה'
                                    : 'ביצוע סוכן מתמחה'}{' '}
                                • {step.duration_ms}ms
                              </p>
                            </div>
                          </div>
                          {expanded ? (
                            <ChevronUp className="h-4 w-4 text-[#525266]" />
                          ) : (
                            <ChevronDown className="h-4 w-4 text-[#525266]" />
                          )}
                        </button>

                        {expanded && (
                          <div className="mt-3 space-y-2 pr-11 text-xs leading-relaxed text-[#3E3E52]">
                            <p>
                              <strong className="text-[#0F0F17]">קלט: </strong>
                              {step.input}
                            </p>
                            <p className="whitespace-pre-line">
                              <strong className="text-[#0F0F17]">פלט: </strong>
                              {step.output}
                            </p>
                            {step.findings && step.findings.length > 0 && (
                              <ul className="list-disc space-y-1 pr-4 text-[#525266]">
                                {step.findings.map((f, i) => (
                                  <li key={i}>{f}</li>
                                ))}
                              </ul>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}

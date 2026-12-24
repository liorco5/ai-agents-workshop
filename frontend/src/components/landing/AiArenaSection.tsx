import { useEffect, useState } from 'react';
import {
  Bot,
  CheckCircle2,
  FastForward,
  Laptop,
  RotateCcw,
  Terminal,
  Utensils,
  Dumbbell,
} from 'lucide-react';
import { Reveal } from './Reveal';

type AgentRole = 'research' | 'outreach' | 'negotiation' | 'verification';

interface ArenaLogStep {
  id: string;
  role: AgentRole;
  roleLabel: string;
  timestamp: string;
  message: string;
  metric?: string;
}

interface ArenaScenario {
  id: string;
  tabLabel: string;
  title: string;
  campusMeta: string;
  marketPrice: string;
  securedPrice: string;
  savingsBadge: string;
  termsSummary: string;
  Icon: typeof Dumbbell;
  steps: ArenaLogStep[];
}

const ROLE_STYLES: Record<AgentRole, { badge: string; dot: string }> = {
  research: {
    badge: 'bg-[#2563EB] text-white',
    dot: 'bg-[#60A5FA]',
  },
  outreach: {
    badge: 'bg-[#C8FF00] text-[#111111]',
    dot: 'bg-[#C8FF00]',
  },
  negotiation: {
    badge: 'bg-[#FF5A5F] text-white',
    dot: 'bg-[#FF5A5F]',
  },
  verification: {
    badge: 'bg-emerald-400 text-[#111111]',
    dot: 'bg-emerald-400',
  },
};

const SCENARIOS: ArenaScenario[] = [
  {
    id: 'gym',
    tabLabel: 'חדר כושר ליד המכללה',
    title: 'מנוי חודשי לחדר כושר — יעד עד ₪100/חודש',
    campusMeta: '104 סטודנטים מתעניינים • סביבת המכללה האקדמית תל אביב-יפו',
    marketPrice: '₪219 / חודש',
    securedPrice: '₪99 / חודש',
    savingsBadge: 'חיסכון של 55%',
    termsSummary: 'ללא דמי רישום • יציאה בהתראה של 30 יום • כניסה בשעות 06:00–23:00',
    Icon: Dumbbell,
    steps: [
      {
        id: 'g1',
        role: 'research',
        roleLabel: 'סוכן מחקר שוק',
        timestamp: '00:01',
        message:
          'אותרו 14 מכוני כושר ברדיוס 1.8 ק״מ מהקמפוס ביפו. מחיר מחירון חציוני למנוי סטודנט: ₪219 לחודש + ₪199 דמי רישום.',
        metric: '14 עסקים מופו',
      },
      {
        id: 'g2',
        role: 'outreach',
        roleLabel: 'סוכן פנייה עסקית',
        timestamp: '00:04',
        message:
          'נשלחו 6 פניות מותאמות להנהלות המכונים המדורגים ביותר, תוך הצגת ביקוש מרוכז של 104 סטודנטים מאומתים (ללא מסירת פרטים אישיים).',
        metric: '4 מענים התקבלו',
      },
      {
        id: 'g3',
        role: 'negotiation',
        roleLabel: 'סוכן משא ומתן',
        timestamp: '00:08',
        message:
          'הצעה ראשונית מהמכון המוביל: ₪139 לחודש בהתחייבות שנתית. הסוכן הגיש הצעה נגדית מבוססת נפח לביטול דמי הרישום, גמישות ביטול ומחיר יעד מתחת ל-₪100.',
        metric: 'סבב מו״מ #2',
      },
      {
        id: 'g4',
        role: 'verification',
        roleLabel: 'אימות ובקרת איכות',
        timestamp: '00:12',
        message:
          'אומתו תנאי ההצעה הסופית: ₪99 לחודש, ₪0 דמי רישום, ביטול חופשי בהתראה של חודש. ההצעה מוכנה לבחירת הסטודנטים.',
        metric: 'הצעה מאומתת ✓',
      },
    ],
  },
  {
    id: 'laptops',
    tabLabel: 'מחשבים ניידים',
    title: 'רכישה קבוצתית של לפטופ 14״ ללימודי מדעי המחשב',
    campusMeta: '46 סטודנטים מתעניינים • יעד עד ₪3,200 ליחידה',
    marketPrice: '₪4,190',
    securedPrice: '₪3,090',
    savingsBadge: 'חיסכון של ₪1,100',
    termsSummary: '16GB RAM • 512GB SSD • אחריות יבואן רשמי 3 שנים באתר הלקוח',
    Icon: Laptop,
    steps: [
      {
        id: 'l1',
        role: 'research',
        roleLabel: 'סוכן מחקר שוק',
        timestamp: '00:01',
        message:
          'הושוו 9 דגמים מתאימים לפיתוח (16GB RAM, משקל מתחת ל-1.4 ק״ג) אצל 5 יבואנים רשמיים. מחיר קמעונאי ממוצע: ₪4,190.',
        metric: '9 דגמים נבדקו',
      },
      {
        id: 'l2',
        role: 'outreach',
        roleLabel: 'סוכן פנייה עסקית',
        timestamp: '00:04',
        message:
          'נפתחה בקשת הצעת מחיר עסקית (B2B) מול 3 מחלקות חינוך של יבואנים מורשים עבור קבוצת רכישה של 46 סטודנטים.',
        metric: '3 הצעות B2B',
      },
      {
        id: 'l3',
        role: 'negotiation',
        roleLabel: 'סוכן משא ומתן',
        timestamp: '00:09',
        message:
          'בעקבות השוואה שקופה בין שתי הצעות מתחרות, הספק שדרג את האחריות משנה אחת ל-3 שנות אחריות רשמית והפחית את המחיר ל-₪3,090.',
        metric: 'שדרוג אחריות + הנחה',
      },
      {
        id: 'l4',
        role: 'verification',
        roleLabel: 'אימות ובקרת איכות',
        timestamp: '00:13',
        message:
          'נבדקו מפרט טכני, מדיניות החזרות (14 יום) וחשבונית ישירה מהיבואן הרשמי. מוכן להצגה לסטודנטים.',
        metric: 'הצעה מאומתת ✓',
      },
    ],
  },
  {
    id: 'food',
    tabLabel: 'ארוחות צהריים',
    title: 'כרטיסיית 10 ארוחות חמות סביב הקמפוס ביפו',
    campusMeta: '85 סטודנטים מתעניינים • יעד עד ₪35 לארוחה',
    marketPrice: '₪58 / ארוחה',
    securedPrice: '₪34 / ארוחה',
    savingsBadge: 'חיסכון של 41%',
    termsSummary: 'תקף 4 חודשים • כולל מנה עיקרית + 2 תוספות + אופציות טבעוניות',
    Icon: Utensils,
    steps: [
      {
        id: 'f1',
        role: 'research',
        roleLabel: 'סוכן מחקר שוק',
        timestamp: '00:01',
        message:
          'מופו 11 מסעדות ובתי אוכל במרחק עד 6 דקות הליכה מהקמפוס. מחיר ארוחת צהריים עסקית ממוצע: ₪58.',
        metric: '11 מסעדות מופו',
      },
      {
        id: 'f2',
        role: 'outreach',
        roleLabel: 'סוכן פנייה עסקית',
        timestamp: '00:04',
        message:
          'הוצע למסעדות המקומיות מודל כרטיסיית סטודנטים קבוצתית המייצר תנועה קבועה בשעות 12:00–15:00.',
        metric: '5 בתי עסק מעוניינים',
      },
      {
        id: 'f3',
        role: 'negotiation',
        roleLabel: 'סוכן משא ומתן',
        timestamp: '00:08',
        message:
          'הושגה הסכמה עם 2 מסעדות מובילות על כרטיסיית 10 ארוחות ב-₪340 (₪34 לארוחה) ללא הגבלה על מנות צמחוניות/טבעוניות.',
        metric: '₪34 לארוחה חמה',
      },
      {
        id: 'f4',
        role: 'verification',
        roleLabel: 'אימות ובקרת איכות',
        timestamp: '00:11',
        message:
          'אומתו כשרות, שעות מימוש ותוקף הכרטיסייה לאורך כל הסמסטר. ההצעה זמינה לבחירה ללא התחייבות.',
        metric: 'הצעה מאומתת ✓',
      },
    ],
  },
];

export function AiArenaSection() {
  const [activeId, setActiveId] = useState<string>(SCENARIOS[0].id);
  const [visibleSteps, setVisibleSteps] = useState<number>(1);
  const [replayNonce, setReplayNonce] = useState<number>(0);

  const scenario = SCENARIOS.find((s) => s.id === activeId) || SCENARIOS[0];
  const isComplete = visibleSteps >= scenario.steps.length;

  useEffect(() => {
    const total = scenario.steps.length;
    const timers: number[] = [];

    for (let stepIdx = 2; stepIdx <= total; stepIdx++) {
      const id = window.setTimeout(() => {
        setVisibleSteps(stepIdx);
      }, (stepIdx - 1) * 950);
      timers.push(id);
    }

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [activeId, replayNonce, scenario.steps.length]);

  const handleSelectScenario = (id: string) => {
    setActiveId(id);
    setVisibleSteps(1);
  };

  const handleReplay = () => {
    setVisibleSteps(1);
    setReplayNonce((n) => n + 1);
  };

  return (
    <section
      id="ai-arena"
      className="scroll-mt-20 border-b-2 border-[#111111] bg-[#FBF9F5] py-16 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
            <div className="max-w-2xl space-y-3">
              <span className="inline-block rounded-lg border-2 border-[#111111] bg-[#2563EB] px-3 py-1 text-xs font-extrabold text-white">
                זירת הסוכנים • תצוגה מקדימה (LangGraph)
              </span>
              <h2 className="font-display text-3xl font-black leading-tight text-[#111111] sm:text-4xl lg:text-5xl">
                כך סוכני ה-AI שלנו סוגרים עסקה קבוצתית
              </h2>
              <p className="text-base leading-relaxed text-[#111111]/75 sm:text-lg">
                בחרו תרחיש וצפו בזמן אמת איך סוכני המחקר, הפנייה והמשא ומתן עובדים
                יחד כדי להוריד מחירים עבור הסטודנטים.
              </p>
            </div>

            {/* Scenario Switcher Tabs */}
            <div
              role="tablist"
              aria-label="תרחישי משא ומתן"
              className="flex flex-wrap items-center gap-2"
            >
              {SCENARIOS.map((item) => {
                const Icon = item.Icon;
                const active = item.id === activeId;
                return (
                  <button
                    key={item.id}
                    id={`arena-tab-${item.id}`}
                    role="tab"
                    aria-selected={active}
                    type="button"
                    onClick={() => handleSelectScenario(item.id)}
                    className={`inline-flex items-center gap-2 rounded-full border-2 border-[#111111] px-4 py-2 text-sm font-extrabold transition-all cursor-pointer ${
                      active
                        ? 'bg-[#C8FF00] text-[#111111] shadow-[3px_3px_0_#111111]'
                        : 'bg-white text-[#111111]/80 hover:bg-[#F3EFE6]'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.tabLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </Reveal>

        {/* Interactive Terminal Showcase */}
        <Reveal delayMs={100}>
          <div className="mt-8 overflow-hidden rounded-3xl border-2 border-[#111111] bg-[#111111] text-[#FBF9F5] shadow-[8px_8px_0_#C8FF00]">
            {/* Terminal Top Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/15 bg-[#191919] px-5 py-3.5">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5" aria-hidden="true">
                  <span className="h-3 w-3 rounded-full bg-[#FF5A5F]" />
                  <span className="h-3 w-3 rounded-full bg-[#C8FF00]" />
                  <span className="h-3 w-3 rounded-full bg-[#2563EB]" />
                </div>
                <div className="flex items-center gap-2 text-xs font-bold text-white/80">
                  <Terminal className="h-4 w-4 text-[#C8FF00]" />
                  <span>student-power-orchestrator // {scenario.id}.mission</span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {!isComplete && (
                  <button
                    id="arena-skip-btn"
                    type="button"
                    onClick={() => setVisibleSteps(scenario.steps.length)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-bold text-white transition-colors hover:bg-white/20 cursor-pointer"
                  >
                    <FastForward className="h-3.5 w-3.5" />
                    <span>הצג תוצאה</span>
                  </button>
                )}
                <button
                  id="arena-replay-btn"
                  type="button"
                  onClick={handleReplay}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#C8FF00]/50 bg-[#C8FF00]/10 px-3 py-1 text-xs font-bold text-[#C8FF00] transition-colors hover:bg-[#C8FF00]/20 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>הרץ מחדש</span>
                </button>
              </div>
            </div>

            {/* Mission Header inside Terminal */}
            <div className="border-b border-white/10 px-5 py-4 sm:px-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-display text-lg font-extrabold text-white sm:text-xl">
                    {scenario.title}
                  </p>
                  <p className="mt-0.5 text-xs font-medium text-white/65 sm:text-sm">
                    {scenario.campusMeta}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/5 px-3 py-1 text-xs font-bold text-[#C8FF00]">
                  <Bot className="h-3.5 w-3.5" />
                  <span>
                    {isComplete
                      ? 'המשימה הושלמה (4/4 שלבים)'
                      : `מריץ שלב ${visibleSteps} מתוך ${scenario.steps.length}...`}
                  </span>
                </span>
              </div>
            </div>

            {/* Step-by-Step Agent Log */}
            <div className="space-y-3.5 p-5 sm:p-7">
              {scenario.steps.slice(0, visibleSteps).map((step) => {
                const style = ROLE_STYLES[step.role];
                return (
                  <div
                    key={`${scenario.id}-${replayNonce}-${step.id}`}
                    className="animate-arena-line rounded-2xl border border-white/12 bg-white/[0.04] p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-0.5 text-xs font-extrabold ${style.badge}`}
                        >
                          {step.roleLabel}
                        </span>
                        <span
                          dir="ltr"
                          className="font-mono text-xs text-white/45"
                        >
                          +{step.timestamp}s
                        </span>
                      </div>
                      {step.metric && (
                        <span className="rounded-md border border-white/15 bg-white/5 px-2.5 py-0.5 text-xs font-bold text-white/85">
                          {step.metric}
                        </span>
                      )}
                    </div>
                    <p className="mt-2.5 text-sm leading-relaxed text-white/90 sm:text-[15px]">
                      {step.message}
                    </p>
                  </div>
                );
              })}

              {/* Verified Final Offer Outcome */}
              {isComplete && (
                <div
                  id="arena-final-offer"
                  className="animate-arena-line mt-4 rounded-2xl border-2 border-[#C8FF00] bg-[#C8FF00]/12 p-5"
                >
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div className="space-y-1.5">
                      <div className="inline-flex items-center gap-2 text-xs font-extrabold text-[#C8FF00]">
                        <CheckCircle2 className="h-4 w-4" />
                        <span>הצעה קבוצתית מוכנה לאישור הסטודנטים</span>
                      </div>
                      <p className="text-sm font-medium text-white/85">
                        {scenario.termsSummary}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-4 rounded-xl border border-white/15 bg-[#111111] px-4 py-3">
                      <div>
                        <p className="text-[11px] text-white/55">מחיר שוק</p>
                        <p className="font-display text-base font-bold text-white/50 line-through decoration-[#FF5A5F] decoration-2">
                          {scenario.marketPrice}
                        </p>
                      </div>
                      <div className="h-8 w-px bg-white/15" />
                      <div>
                        <p className="text-[11px] font-bold text-[#C8FF00]">
                          {scenario.savingsBadge}
                        </p>
                        <p className="font-display text-2xl font-black text-[#C8FF00]">
                          {scenario.securedPrice}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

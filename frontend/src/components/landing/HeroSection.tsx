import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  CreditCard,
  ShieldCheck,
  TrendingDown,
  Users,
} from 'lucide-react';
import { useAuth } from '../../context/authContextStore';

const SOLO_GYM_PRICE = 220;
const MIN_GROUP_PRICE = 95;
const MIN_STUDENTS = 10;
const MAX_STUDENTS = 200;

function estimateGroupPrice(students: number): number {
  const ratio = (students - MIN_STUDENTS) / (MAX_STUDENTS - MIN_STUDENTS);
  const k = 3.4;
  const curved = (1 - Math.exp(-k * ratio)) / (1 - Math.exp(-k));
  const maxDiscount = SOLO_GYM_PRICE - MIN_GROUP_PRICE;
  return Math.round(SOLO_GYM_PRICE - maxDiscount * curved);
}

function getLeverageTier(students: number): {
  label: string;
  colorClass: string;
} {
  if (students < 45) {
    return {
      label: 'כוח מיקוח ראשוני',
      colorClass: 'bg-[#F3EFE6] text-[#111111]',
    };
  }
  if (students < 110) {
    return {
      label: 'קבוצה חזקה — עסקים מתחילים להתחרות',
      colorClass: 'bg-[#2563EB] text-white',
    };
  }
  return {
    label: 'כוח קנייה מקסימלי בקמפוס!',
    colorClass: 'bg-[#C8FF00] text-[#111111]',
  };
}

export function HeroSection() {
  const { isAuthenticated } = useAuth();
  const [studentCount, setStudentCount] = useState<number>(100);

  const pricing = useMemo(() => {
    const groupPrice = estimateGroupPrice(studentCount);
    const monthlySavings = SOLO_GYM_PRICE - groupPrice;
    const yearlySavings = monthlySavings * 12;
    const discountPercent = Math.round((monthlySavings / SOLO_GYM_PRICE) * 100);
    const tier = getLeverageTier(studentCount);
    return {
      groupPrice,
      monthlySavings,
      yearlySavings,
      discountPercent,
      tier,
    };
  }, [studentCount]);

  return (
    <section className="relative border-b-2 border-[#111111] bg-[#FBF9F5] pb-16 pt-10 sm:pb-24 sm:pt-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Editorial Copy Column */}
          <div className="space-y-6 lg:col-span-7">
            <p className="inline-block rounded-lg border-2 border-[#111111] bg-[#F3EFE6] px-3.5 py-1 text-xs font-extrabold tracking-wide text-[#111111]">
              המכללה האקדמית תל אביב-יפו • פיילוט 2026
            </p>

            <h1 className="font-display text-4xl font-black leading-[1.08] tracking-tight text-[#111111] sm:text-5xl lg:text-[3.55rem]">
              כוח קנייה של מאות סטודנטים.{' '}
              <span className="inline-block bg-[#C8FF00] px-2.5 pb-1 pt-0.5 text-[#111111] border-b-4 border-[#111111]">
                בלי להתחייב לשקל.
              </span>
            </h1>

            <p className="max-w-xl text-lg leading-relaxed text-[#111111]/80 sm:text-xl">
              במקום להתפשר על מחיר מחירון כסטודנט בודד, מאגדים יחד ביקוש אמיתי
              בקמפוס — וארגון סוכני ה-AI שלנו חוקר, פונה לעסקים ומתמקח כדי
              להשיג הצעות קבוצתיות טובות בהרבה.
            </p>

            {/* Primary & Secondary CTAs */}
            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <Link
                id="hero-primary-cta"
                to={isAuthenticated ? '/campaigns' : '/register'}
                className="ed-btn-primary inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-base font-extrabold"
              >
                <span>
                  {isAuthenticated
                    ? 'לפיד הקמפיינים הפעילים'
                    : 'הצטרפו חינם — ללא התחייבות'}
                </span>
                <ArrowLeft className="h-5 w-5" />
              </Link>
              <a
                id="hero-secondary-cta"
                href="#live-campaigns"
                className="ed-btn-outline inline-flex items-center gap-2 rounded-full px-6 py-3.5 text-base font-bold"
              >
                <span>צפו בקמפיינים פעילים</span>
              </a>
            </div>

            {/* Compact Editorial Guarantees */}
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2.5 pt-3 text-sm font-semibold text-[#111111]/80">
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-4 w-4 text-[#2563EB]" strokeWidth={3} />
                הבעת עניין בלבד
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CreditCard className="h-4 w-4 text-[#FF5A5F]" />
                ללא כרטיס אשראי
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-[#111111]" />
                פרטיך נשארים חסויים
              </span>
            </div>
          </div>

          {/* Interactive Purchasing-Power Slider Widget */}
          <div className="lg:col-span-5">
            <div
              id="purchasing-power-widget"
              className="ed-card relative bg-white p-6 sm:p-7"
            >
              {/* Widget Header */}
              <div className="flex items-start justify-between gap-3 border-b-2 border-[#111111] pb-4">
                <div>
                  <span className="text-xs font-extrabold uppercase tracking-wider text-[#2563EB]">
                    סימולטור כוח קנייה
                  </span>
                  <h2 className="mt-1 font-display text-xl font-black text-[#111111]">
                    מנוי חדר כושר ליד הקמפוס
                  </h2>
                </div>
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[#111111] bg-[#C8FF00] text-[#111111]">
                  <TrendingDown className="h-5 w-5" />
                </span>
              </div>

              {/* Interactive Slider Control */}
              <div className="mt-5 space-y-3">
                <div className="flex items-baseline justify-between gap-2">
                  <label
                    htmlFor="student-power-slider"
                    className="inline-flex items-center gap-1.5 text-sm font-bold text-[#111111]"
                  >
                    <Users className="h-4 w-4 text-[#2563EB]" />
                    <span>כמה סטודנטים מביעים עניין?</span>
                  </label>
                  <span
                    id="slider-student-count"
                    className="font-display text-2xl font-black text-[#2563EB]"
                  >
                    {studentCount}
                  </span>
                </div>

                <input
                  id="student-power-slider"
                  type="range"
                  min={MIN_STUDENTS}
                  max={MAX_STUDENTS}
                  step={5}
                  value={studentCount}
                  onChange={(e) => setStudentCount(Number(e.target.value))}
                  aria-label="בחירת מספר סטודנטים מתעניינים"
                  className="ed-slider"
                />

                <div className="flex items-center justify-between text-xs font-semibold text-[#111111]/60">
                  <span>10 סטודנטים</span>
                  <span>100 סטודנטים</span>
                  <span>200 סטודנטים</span>
                </div>
              </div>

              {/* Dynamic Leverage Badge */}
              <div className="mt-4">
                <span
                  className={`inline-block rounded-lg border-2 border-[#111111] px-3 py-1 text-xs font-extrabold ${pricing.tier.colorClass}`}
                >
                  {pricing.tier.label}
                </span>
              </div>

              {/* Live Price Comparison Panel */}
              <div className="mt-5 grid grid-cols-2 gap-3">
                <div className="rounded-xl border-2 border-[#111111]/20 bg-[#FBF9F5] p-3.5">
                  <p className="text-xs font-semibold text-[#111111]/65">
                    מחיר ממוצע ליחיד
                  </p>
                  <p className="mt-1 font-display text-2xl font-bold text-[#111111]/55 line-through decoration-[#FF5A5F] decoration-2">
                    ₪{SOLO_GYM_PRICE}
                  </p>
                  <p className="text-[11px] font-medium text-[#111111]/55">
                    לחודש
                  </p>
                </div>

                <div className="rounded-xl border-2 border-[#111111] bg-[#C8FF00] p-3.5">
                  <p className="text-xs font-extrabold text-[#111111]">
                    יעד קבוצתי משוער
                  </p>
                  <p
                    id="slider-estimated-price"
                    className="mt-1 font-display text-3xl font-black text-[#111111]"
                  >
                    ₪{pricing.groupPrice}
                  </p>
                  <p className="text-[11px] font-bold text-[#111111]/80">
                    לחודש {pricing.discountPercent > 0 ? `(חיסכון של ${pricing.discountPercent}%)` : '(מחיר בסיס)'}
                  </p>
                </div>
              </div>

              {/* Savings Summary Strip */}
              <div className="mt-4 flex items-center justify-between rounded-xl border-2 border-[#111111] bg-[#111111] px-4 py-3 text-[#FBF9F5]">
                <div>
                  <p className="text-xs text-[#FBF9F5]/75">חיסכון משוער לסטודנט</p>
                  <p className="font-display text-lg font-extrabold text-[#C8FF00]">
                    ₪{pricing.monthlySavings.toLocaleString('he-IL')} בחודש
                  </p>
                </div>
                <div className="text-left">
                  <p className="text-xs text-[#FBF9F5]/75">חיסכון שנתי</p>
                  <p className="font-display text-lg font-extrabold text-white">
                    ₪{pricing.yearlySavings.toLocaleString('he-IL')}
                  </p>
                </div>
              </div>

              <p className="mt-3 text-center text-[11px] font-medium text-[#111111]/55">
                * הערכה להמחשה בלבד — המחיר הסופי נקבע מול העסק ומוצג לאישורכם המפורש.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

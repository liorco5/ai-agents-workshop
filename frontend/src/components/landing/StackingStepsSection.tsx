import { Bot, CheckCircle2, HandHeart, Users } from 'lucide-react';
import { Reveal } from './Reveal';

interface StepCard {
  number: string;
  title: string;
  subtitle: string;
  description: string;
  highlight: string;
  bgClass: string;
  textClass: string;
  mutedClass: string;
  pillClass: string;
  iconBgClass: string;
  stickyTopClass: string;
  Icon: typeof HandHeart;
}

const STEPS: StepCard[] = [
  {
    number: '01',
    title: 'מביעים עניין ללא התחייבות',
    subtitle: '20 שניות, אפס סיכון',
    description:
      'בוחרים קמפיין פעיל בקמפוס או פותחים בקשת ביקוש חדשה עם תקציב היעד שמתאים לכם. לא מזינים כרטיס אשראי ולא מתחייבים לשום רכישה.',
    highlight: 'הבעת עניין בלבד — תמיד אפשר לבטל בקליק',
    bgClass: 'bg-[#FFFDF7]',
    textClass: 'text-[#111111]',
    mutedClass: 'text-[#111111]/75',
    pillClass: 'bg-[#C8FF00] text-[#111111] border-[#111111]',
    iconBgClass: 'bg-[#111111] text-[#C8FF00]',
    stickyTopClass: 'md:top-[92px]',
    Icon: HandHeart,
  },
  {
    number: '02',
    title: 'מאגדים כוח קנייה בקמפוס',
    subtitle: 'מביקוש מפוזר לקבוצה שאי אפשר להתעלם ממנה',
    description:
      'הפלטפורמה מרכזת בקשות דומות מסטודנטים באותו אזור ומוסד לימודים, מונעת כפילויות ובונה מדד ביקוש שקוף עד להגעה ליעד הקבוצתי.',
    highlight: 'במקום סטודנט אחד שמבקש הנחה — 100+ סטודנטים מאומתים',
    bgClass: 'bg-[#C8FF00]',
    textClass: 'text-[#111111]',
    mutedClass: 'text-[#111111]/85',
    pillClass: 'bg-[#111111] text-[#C8FF00] border-[#111111]',
    iconBgClass: 'bg-white text-[#111111]',
    stickyTopClass: 'md:top-[112px]',
    Icon: Users,
  },
  {
    number: '03',
    title: 'סוכני ה-AI חוקרים ומתמקחים מול עסקים',
    subtitle: 'מחקר שוק, פנייה ממוקדת ומו״מ קבוצתי',
    description:
      'ברגע שקמפיין עובר את היעד, צוות הסוכנים שלנו ממפה ספקים רלוונטיים בסביבת הקמפוס, משווה מחירי שוק ותנאים, ופונה להשיג הצעה קבוצתית משופרת.',
    highlight: 'העסקים מקבלים נתוני ביקוש מרוכזים — לא את הטלפון או המייל שלכם',
    bgClass: 'bg-[#2563EB]',
    textClass: 'text-white',
    mutedClass: 'text-white/85',
    pillClass: 'bg-[#C8FF00] text-[#111111] border-[#111111]',
    iconBgClass: 'bg-[#111111] text-[#C8FF00]',
    stickyTopClass: 'md:top-[132px]',
    Icon: Bot,
  },
  {
    number: '04',
    title: 'בוחרים את ההצעה הכי טובה וחוסכים',
    subtitle: 'השליטה נשארת 100% אצלכם',
    description:
      'מקבלים השוואה ברורה של כל ההצעות שהתקבלו — מחיר סופי, משך התחייבות, ביטול ואותיות קטנות. רק אם ההצעה באמת משתלמת לכם, בוחרים לממש.',
    highlight: 'שקיפות מלאה לפני כל החלטה',
    bgClass: 'bg-[#FF5A5F]',
    textClass: 'text-white',
    mutedClass: 'text-white/90',
    pillClass: 'bg-[#111111] text-white border-[#111111]',
    iconBgClass: 'bg-[#FBF9F5] text-[#111111]',
    stickyTopClass: 'md:top-[152px]',
    Icon: CheckCircle2,
  },
];

export function StackingStepsSection() {
  return (
    <section
      id="how-it-works"
      className="scroll-mt-20 border-b-2 border-[#111111] bg-[#F3EFE6] py-16 sm:py-24"
    >
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="max-w-2xl space-y-3">
            <span className="inline-block rounded-lg border-2 border-[#111111] bg-white px-3 py-1 text-xs font-extrabold text-[#111111]">
              איך זה עובד?
            </span>
            <h2 className="font-display text-3xl font-black leading-tight text-[#111111] sm:text-4xl lg:text-5xl">
              ארבעה שלבים פשוטים מביקוש סטודנטיאלי להצעה מנצחת
            </h2>
            <p className="text-base leading-relaxed text-[#111111]/75 sm:text-lg">
              גללו למטה וראו איך קול אחד בקמפוס הופך לתהליך מו״מ קבוצתי מסודר.
            </p>
          </div>
        </Reveal>

        {/* Physically Stacking Sticky Editorial Cards */}
        <div className="mt-12 space-y-6 md:space-y-10">
          {STEPS.map((step, index) => {
            const Icon = step.Icon;
            return (
              <div
                key={step.number}
                id={`how-step-${step.number}`}
                style={{ zIndex: 10 + index }}
                className={`sticky top-20 ${step.stickyTopClass} rounded-3xl border-2 border-[#111111] p-6 shadow-[6px_6px_0_#111111] transition-transform sm:p-9 ${step.bgClass} ${step.textClass}`}
              >
                <div className="grid items-start gap-6 md:grid-cols-12">
                  {/* Giant Editorial Step Number + Icon */}
                  <div className="flex items-center justify-between md:col-span-3 md:flex-col md:items-start md:gap-5">
                    <span className="font-display text-5xl font-black leading-none tracking-tight sm:text-6xl">
                      {step.number}
                    </span>
                    <div
                      className={`flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-[#111111] shadow-[3px_3px_0_#111111] ${step.iconBgClass}`}
                    >
                      <Icon className="h-6 w-6" />
                    </div>
                  </div>

                  {/* Step Content */}
                  <div className="space-y-3.5 md:col-span-9">
                    <p
                      className={`text-xs font-extrabold uppercase tracking-wider ${step.mutedClass}`}
                    >
                      {step.subtitle}
                    </p>
                    <h3 className="font-display text-2xl font-black leading-snug sm:text-3xl">
                      {step.title}
                    </h3>
                    <p
                      className={`max-w-2xl text-base leading-relaxed sm:text-lg ${step.mutedClass}`}
                    >
                      {step.description}
                    </p>
                    <div className="pt-2">
                      <span
                        className={`inline-block rounded-xl border-2 px-3.5 py-1.5 text-xs font-extrabold sm:text-sm ${step.pillClass}`}
                      >
                        {step.highlight}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

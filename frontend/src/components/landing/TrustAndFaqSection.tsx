import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  CreditCard,
  Lock,
  Plus,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../../context/authContextStore';
import { Reveal } from './Reveal';

interface FaqItem {
  question: string;
  answer: string;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    question: 'האם הבעת עניין בקמפיין מחייבת אותי לקנות?',
    answer:
      'ממש לא. הצטרפות לקמפיין היא הבעת עניין בלבד לצורך חישוב כוח הקנייה הקבוצתי. רק אחרי שסוכני ה-AI שלנו משיגים הצעה קונקרטית ומציגים לכם את כל התנאים והאותיות הקטנות, אתם מחליטים בעצמכם אם ברצונכם לממש אותה.',
  },
  {
    question: 'האם צריך להזין כרטיס אשראי בהרשמה?',
    answer:
      'לא. ההרשמה, פתיחת בקשות הביקוש וההצטרפות לקמפיינים הן 100% חינם וללא שום פרטי תשלום או כרטיס אשראי.',
  },
  {
    question: 'האם בתי העסק מקבלים את מספר הטלפון או המייל שלי?',
    answer:
      'לעולם לא ללא אישור מפורש שלך. בשלב המחקר והמו״מ, בתי העסק מקבלים נתוני ביקוש מרוכזים ואנונימיים בלבד (לדוגמה: ״100 סטודנטים מהמכללה האקדמית ת״א-יפו מעוניינים במנוי עד ₪100״).',
  },
  {
    question: 'איך אפשר לפתוח קמפיין למוצר או שירות שלא מופיע באתר?',
    answer:
      'בקלות — אחרי הרשמה קצרה נכנסים ל״הגשת בקשת ביקוש״, בוחרים קטגוריה, אזור ותקציב יעד, והבקשה עולה מיד כקמפיין חדש שסטודנטים נוספים בקמפוס יכולים להצטרף אליו.',
  },
  {
    question: 'איך מוודאים שמדובר בסטודנטים אמיתיים?',
    answer:
      'כל סטודנט נרשם עם המוסד האקדמי שלו, והרשמה עם כתובת מייל אקדמית (.ac.il) מעניקה אוטומטית תג אימות אקדמי — מה שמגדיל את האמינות של הקבוצה מול ספקים ורשתות.',
  },
];

export function TrustAndFaqSection() {
  const { isAuthenticated } = useAuth();
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <>
      {/* Trust Strip */}
      <section className="border-b-2 border-[#111111] bg-[#111111] py-10 text-[#FBF9F5]">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-6 px-4 sm:px-6 md:grid-cols-3 lg:px-8">
          <div className="flex items-start gap-3.5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-[#C8FF00] bg-[#C8FF00] text-[#111111]">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div>
              <h3 className="font-display text-base font-extrabold text-[#C8FF00]">
                ללא התחייבות לרכישה
              </h3>
              <p className="mt-1 text-sm text-white/75">
                הבעת עניין היא לא חוזה. מחליטים רק אחרי שרואים את ההצעה הסופית.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-[#2563EB] bg-[#2563EB] text-white">
              <CreditCard className="h-5 w-5" />
            </span>
            <div>
              <h3 className="font-display text-base font-extrabold text-white">
                ללא כרטיס אשראי
              </h3>
              <p className="mt-1 text-sm text-white/75">
                חינם לגמרי לסטודנטים. בלי אותיות קטנות ובלי חיובים מפתיעים.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-[#FF5A5F] bg-[#FF5A5F] text-white">
              <Lock className="h-5 w-5" />
            </span>
            <div>
              <h3 className="font-display text-base font-extrabold text-white">
                פרטיות סטודנטים מלאה
              </h3>
              <p className="mt-1 text-sm text-white/75">
                עסקים רואים נתוני ביקוש מרוכזים בלבד — אפס ספאם ואפס מסירת פרטים.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Accordion */}
      <section
        id="faq"
        className="scroll-mt-20 border-b-2 border-[#111111] bg-[#FBF9F5] py-16 sm:py-24"
      >
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="space-y-3 text-center">
              <span className="inline-block rounded-lg border-2 border-[#111111] bg-[#F3EFE6] px-3 py-1 text-xs font-extrabold text-[#111111]">
                שאלות נפוצות
              </span>
              <h2 className="font-display text-3xl font-black text-[#111111] sm:text-4xl">
                כל מה שחשוב לדעת לפני שמצטרפים
              </h2>
            </div>
          </Reveal>

          <div className="mt-10 space-y-3.5">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openIndex === idx;
              return (
                <div
                  key={item.question}
                  className="overflow-hidden rounded-2xl border-2 border-[#111111] bg-white shadow-[4px_4px_0_#111111]"
                >
                  <button
                    id={`faq-trigger-${idx}`}
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenIndex(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-right font-display text-base font-extrabold text-[#111111] transition-colors hover:bg-[#FBF9F5] sm:px-6 sm:py-5 sm:text-lg cursor-pointer"
                  >
                    <span>{item.question}</span>
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-[#111111] transition-transform duration-200 ${
                        isOpen
                          ? 'rotate-45 bg-[#C8FF00] text-[#111111]'
                          : 'bg-[#F3EFE6] text-[#111111]'
                      }`}
                    >
                      <Plus className="h-4 w-4" strokeWidth={2.8} />
                    </span>
                  </button>
                  {isOpen && (
                    <div className="border-t-2 border-[#111111]/10 bg-[#FBF9F5] px-5 pb-5 pt-4 text-sm leading-relaxed text-[#111111]/80 sm:px-6 sm:text-base">
                      {item.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Final Bold Editorial CTA */}
      <section className="border-b-2 border-[#111111] bg-[#C8FF00] py-16 sm:py-20">
        <div className="mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
          <Reveal>
            <h2 className="font-display text-3xl font-black leading-tight text-[#111111] sm:text-4xl lg:text-5xl">
              מפסיקים לשלם מחיר מחירון לבד.
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-base font-medium leading-relaxed text-[#111111]/85 sm:text-lg">
              הצטרפו לסטודנטים במכללה האקדמית תל אביב-יפו והסביבה שכבר מרכזים
              ביקוש לקמפיינים קבוצתיים — חינם וללא התחייבות.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
              <Link
                id="bottom-cta-primary"
                to={isAuthenticated ? '/campaigns' : '/register'}
                className="ed-btn-ink inline-flex items-center gap-2 rounded-full px-8 py-3.5 text-base font-extrabold"
              >
                <span>
                  {isAuthenticated ? 'לפיד הקמפיינים' : 'הצטרפו חינם עכשיו'}
                </span>
                <ArrowLeft className="h-5 w-5" />
              </Link>
              <Link
                id="bottom-cta-campaigns"
                to="/campaigns"
                className="ed-btn-outline inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-base font-bold"
              >
                <span>עיינו בקמפיינים הפעילים</span>
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Editorial Footer */}
      <footer className="bg-[#111111] py-10 text-[#FBF9F5]">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#C8FF00] bg-[#C8FF00] text-[#111111]">
              <Sparkles className="h-5 w-5" />
            </span>
            <div>
              <p className="font-display text-base font-black text-white">
                Student Power
              </p>
              <p className="text-xs text-white/65">
                הבעת עניין בקמפיין אינה התחייבות לרכישה • המכללה האקדמית תל אביב-יפו
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-sm font-semibold text-white/80">
            <Link to="/campaigns" className="hover:text-[#C8FF00]">
              קמפיינים פעילים
            </Link>
            <Link to="/submit" className="hover:text-[#C8FF00]">
              פתיחת בקשת ביקוש
            </Link>
            <Link to="/login" className="hover:text-[#C8FF00]">
              כניסה
            </Link>
            <Link to="/register" className="hover:text-[#C8FF00]">
              הצטרפו חינם
            </Link>
          </div>
        </div>
      </footer>
    </>
  );
}

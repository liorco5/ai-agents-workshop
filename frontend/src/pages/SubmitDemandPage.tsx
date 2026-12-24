import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Loader2, PlusCircle } from 'lucide-react';
import { createDemandCampaign } from '../api/campaigns';
import { NonBindingNotice } from '../components/common/NonBindingNotice';
import { CATEGORIES, DEFAULT_CAMPUS } from '../constants/categories';
import { useAuth } from '../context/authContextStore';

export function SubmitDemandPage() {
  const { isAuthenticated, student } = useAuth();
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<string>(CATEGORIES[0]);
  const [location, setLocation] = useState(student?.campus || DEFAULT_CAMPUS);
  const [targetBudget, setTargetBudget] = useState('');
  const [targetThreshold, setTargetThreshold] = useState('50');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isAuthenticated) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-700">
          <PlusCircle className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-2xl font-bold text-[#0F213D]">
          הגשת בקשת ביקוש חדשה
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          כדי לפתוח קמפיין ביקוש חדש ולהצטרף לסטודנטים נוספים, יש להתחבר לחשבון
          הסטודנט שלך או להירשם בחינם.
        </p>
        <NonBindingNotice compact className="mt-5 text-right" />
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            to="/login"
            state={{ from: '/submit' }}
            className="rounded-xl bg-[#1D4ED8] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1E40AF]"
          >
            התחברות לחשבון
          </Link>
          <Link
            to="/register"
            state={{ from: '/submit' }}
            className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            הרשמה מהירה
          </Link>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsedBudget = Number(targetBudget);
    const parsedThreshold = Number(targetThreshold);

    if (title.trim().length < 3) {
      setError('יש להזין כותרת ברורה (לפחות 3 תווים) עבור המוצר או השירות');
      return;
    }
    if (!Number.isFinite(parsedBudget) || parsedBudget <= 0) {
      setError('יש להזין תקציב יעד מקסימלי חיובי בש״ח');
      return;
    }
    if (!Number.isFinite(parsedThreshold) || parsedThreshold < 5) {
      setError('יעד הסטודנטים המינימלי הוא 5 מתעניינים לפחות');
      return;
    }

    setIsSubmitting(true);
    try {
      await createDemandCampaign({
        title: title.trim(),
        category,
        location: location.trim(),
        target_budget: Math.round(parsedBudget),
        target_threshold: Math.round(parsedThreshold),
        notes: notes.trim() || undefined,
      });
      navigate('/dashboard', {
        state: {
          banner: 'בקשת הביקוש שלך נפתחה כקמפיין פעיל ונוספה לאזור האישי שלך!',
        },
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'אירעה שגיאה בשליחת בקשת הביקוש',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center justify-between">
        <Link
          to="/campaigns"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowRight className="h-4 w-4" />
          <span>חזרה לקמפיינים הפעילים</span>
        </Link>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="space-y-1.5">
          <h1 className="text-2xl font-extrabold text-[#0F213D]">
            פתיחת בקשת ביקוש חדשה
          </h1>
          <p className="text-sm text-slate-600">
            ספרו לנו איזה מוצר או שירות תרצו להשיג בתנאים קבוצתיים. הבקשה תיפתח
            כקמפיין פעיל שסטודנטים נוספים יוכלו להצטרף אליו.
          </p>
        </div>

        <NonBindingNotice compact className="mt-5" />

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          {/* Title */}
          <div>
            <label
              htmlFor="demand-title"
              className="mb-1.5 block text-sm font-semibold text-slate-800"
            >
              שם המוצר / השירות המבוקש *
            </label>
            <input
              id="demand-title"
              type="text"
              required
              minLength={3}
              maxLength={200}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="לדוגמה: מנוי חודשי לסטודיו פילאטיס ליד הקמפוס"
              className="sp-input"
            />
          </div>

          {/* Category selection chips */}
          <div>
            <span className="mb-2 block text-sm font-semibold text-slate-800">
              קטגוריה *
            </span>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {CATEGORIES.map((item) => {
                const active = category === item;
                return (
                  <button
                    key={item}
                    id={`demand-category-${item}`}
                    type="button"
                    onClick={() => setCategory(item)}
                    className={`rounded-xl border px-3.5 py-2.5 text-sm font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'border-blue-600 bg-blue-50 text-blue-800'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {item}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Location */}
          <div>
            <label
              htmlFor="demand-location"
              className="mb-1.5 block text-sm font-semibold text-slate-800"
            >
              אזור / קמפוס *
            </label>
            <input
              id="demand-location"
              type="text"
              required
              minLength={2}
              maxLength={160}
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="לדוגמה: המכללה האקדמית תל אביב-יפו"
              className="sp-input"
            />
          </div>

          {/* Budget & Threshold */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="demand-budget"
                className="mb-1.5 block text-sm font-semibold text-slate-800"
              >
                תקציב יעד מקסימלי (₪ חודשי / חד-פעמי) *
              </label>
              <input
                id="demand-budget"
                type="number"
                required
                min={1}
                max={100000}
                value={targetBudget}
                onChange={(e) => setTargetBudget(e.target.value)}
                placeholder="לדוגמה: 100"
                className="sp-input"
              />
            </div>

            <div>
              <label
                htmlFor="demand-threshold"
                className="mb-1.5 block text-sm font-semibold text-slate-800"
              >
                יעד סטודנטים מתעניינים
              </label>
              <input
                id="demand-threshold"
                type="number"
                required
                min={5}
                max={5000}
                value={targetThreshold}
                onChange={(e) => setTargetThreshold(e.target.value)}
                className="sp-input"
              />
              <p className="mt-1 text-xs text-slate-500">
                ברירת מחדל: 50 סטודנטים (ניתן להתאים לפי סוג השירות)
              </p>
            </div>
          </div>

          {/* Notes */}
          <div>
            <label
              htmlFor="demand-notes"
              className="mb-1.5 block text-sm font-semibold text-slate-800"
            >
              תיאור קצר והעדפות (אופציונלי)
            </label>
            <textarea
              id="demand-notes"
              rows={4}
              maxLength={1000}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="פרטו דרישות חשובות כמו שעות פעילות, גמישות ביטול, דגם מועדף או קרבה לתחבורה ציבורית..."
              className="sp-input resize-none"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
            >
              {error}
            </div>
          )}

          <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="inline-flex items-center gap-1.5 text-xs text-slate-500">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              <span>ללא תשלום וללא התחייבות לרכישה</span>
            </p>
            <button
              id="submit-demand-btn"
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-6 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#1E40AF] disabled:opacity-60 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>פותח קמפיין ביקוש...</span>
                </>
              ) : (
                <span>שלח הבעת עניין ופתח קמפיין</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

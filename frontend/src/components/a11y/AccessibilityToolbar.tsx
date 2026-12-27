import { Link } from 'react-router-dom';
import {
  Accessibility,
  Contrast,
  Link2,
  PauseCircle,
  RotateCcw,
  Type,
  X,
} from 'lucide-react';
import {
  useAccessibility,
  type FontScaleOption,
} from '../../context/accessibilityStore';
import { useFocusTrap } from '../../hooks/useFocusTrap';

export function AccessibilityToolbar() {
  const { prefs, toolbarOpen, setToolbarOpen, updatePref, resetPrefs } =
    useAccessibility();
  const dialogRef = useFocusTrap<HTMLDivElement>(toolbarOpen, () =>
    setToolbarOpen(false),
  );

  const hasCustomPrefs =
    prefs.reducedMotion ||
    prefs.highContrast ||
    prefs.highlightLinks ||
    prefs.fontScale !== 100;

  return (
    <>
      {/* Subtle fixed Accessibility trigger button (bottom-right in RTL so it never collides with bottom-left toasts) */}
      <button
        id="a11y-toolbar-trigger"
        type="button"
        aria-haspopup="dialog"
        aria-expanded={toolbarOpen}
        aria-label="פתח תפריט התאמות נגישות"
        onClick={() => setToolbarOpen(!toolbarOpen)}
        className="fixed bottom-4 right-4 z-[85] inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full border-2 border-white/25 bg-[#13111C] px-3.5 py-2 text-xs font-extrabold text-white shadow-xl transition-transform hover:scale-[1.02] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#6C3DFF]"
      >
        <Accessibility
          aria-hidden="true"
          className="h-4 w-4 text-[#C8FF00]"
        />
        <span className="hidden sm:inline">נגישות</span>
        {hasCustomPrefs && (
          <span
            aria-label="התאמות נגישות פעילות"
            className="h-2 w-2 rounded-full bg-[#C8FF00]"
          />
        )}
      </button>

      {toolbarOpen && (
        <div
          className="fixed inset-0 z-[95] flex items-end justify-start bg-[#0F0F17]/50 p-4 backdrop-blur-xs sm:items-end"
          onClick={() => setToolbarOpen(false)}
        >
          <div
            ref={dialogRef}
            id="a11y-toolbar-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="a11y-toolbar-title"
            tabIndex={-1}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl border border-[#EAE6DF] bg-white p-5 text-[#0F0F17] shadow-2xl"
          >
            <div className="flex items-center justify-between gap-2 border-b border-[#EAE6DF] pb-3.5">
              <div className="flex items-center gap-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#13111C] text-[#C8FF00]">
                  <Accessibility aria-hidden="true" className="h-5 w-5" />
                </span>
                <div>
                  <h2
                    id="a11y-toolbar-title"
                    className="text-base font-black text-[#0F0F17]"
                  >
                    התאמות נגישות
                  </h2>
                  <p className="text-[11px] font-bold text-[#525266]">
                    ת״י 5568 • WCAG 2.1 Level AA
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="סגור תפריט נגישות"
                onClick={() => setToolbarOpen(false)}
                className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl text-[#525266] hover:bg-[#F8F6F3] hover:text-[#0F0F17]"
              >
                <X aria-hidden="true" className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              {/* Font Scale */}
              <div className="space-y-1.5">
                <span className="flex items-center gap-1.5 text-xs font-extrabold text-[#0F0F17]">
                  <Type aria-hidden="true" className="h-4 w-4 text-[#6C3DFF]" />
                  <span>הגדלת טקסט</span>
                </span>
                <div
                  role="group"
                  aria-label="בחר גודל גופן"
                  className="grid grid-cols-3 gap-2"
                >
                  {([100, 115, 130] as FontScaleOption[]).map((scale) => {
                    const active = prefs.fontScale === scale;
                    return (
                      <button
                        key={scale}
                        type="button"
                        aria-pressed={active}
                        onClick={() => updatePref('fontScale', scale)}
                        className={`min-h-[44px] cursor-pointer rounded-xl border text-xs font-extrabold transition-colors ${
                          active
                            ? 'border-[#13111C] bg-[#13111C] text-[#C8FF00]'
                            : 'border-[#EAE6DF] bg-[#F8F6F3] text-[#0F0F17] hover:border-[#13111C]'
                        }`}
                      >
                        {scale}%
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Toggles */}
              <button
                type="button"
                role="switch"
                aria-checked={prefs.reducedMotion}
                onClick={() =>
                  updatePref('reducedMotion', !prefs.reducedMotion)
                }
                className={`flex min-h-[48px] w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 text-right text-xs font-extrabold transition-colors ${
                  prefs.reducedMotion
                    ? 'border-[#6C3DFF] bg-[#EDE7FF] text-[#0F0F17]'
                    : 'border-[#EAE6DF] bg-[#F8F6F3] text-[#0F0F17] hover:bg-white'
                }`}
              >
                <span className="flex items-center gap-2">
                  <PauseCircle
                    aria-hidden="true"
                    className="h-4 w-4 text-[#5B2EE6]"
                  />
                  <span>הפחתת אנימציות ועצירת תנועה</span>
                </span>
                <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-black text-[#0F0F17]">
                  {prefs.reducedMotion ? 'פעיל' : 'כבוי'}
                </span>
              </button>

              <button
                type="button"
                role="switch"
                aria-checked={prefs.highContrast}
                onClick={() => updatePref('highContrast', !prefs.highContrast)}
                className={`flex min-h-[48px] w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 text-right text-xs font-extrabold transition-colors ${
                  prefs.highContrast
                    ? 'border-[#6C3DFF] bg-[#EDE7FF] text-[#0F0F17]'
                    : 'border-[#EAE6DF] bg-[#F8F6F3] text-[#0F0F17] hover:bg-white'
                }`}
              >
                <span className="flex items-center gap-2">
                  <Contrast
                    aria-hidden="true"
                    className="h-4 w-4 text-[#5B2EE6]"
                  />
                  <span>ניגודיות גבוהה</span>
                </span>
                <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-black text-[#0F0F17]">
                  {prefs.highContrast ? 'פעיל' : 'כבוי'}
                </span>
              </button>

              <button
                type="button"
                role="switch"
                aria-checked={prefs.highlightLinks}
                onClick={() =>
                  updatePref('highlightLinks', !prefs.highlightLinks)
                }
                className={`flex min-h-[48px] w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 text-right text-xs font-extrabold transition-colors ${
                  prefs.highlightLinks
                    ? 'border-[#6C3DFF] bg-[#EDE7FF] text-[#0F0F17]'
                    : 'border-[#EAE6DF] bg-[#F8F6F3] text-[#0F0F17] hover:bg-white'
                }`}
              >
                <span className="flex items-center gap-2">
                  <Link2
                    aria-hidden="true"
                    className="h-4 w-4 text-[#5B2EE6]"
                  />
                  <span>הדגשת קישורים בקו תחתון</span>
                </span>
                <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-black text-[#0F0F17]">
                  {prefs.highlightLinks ? 'פעיל' : 'כבוי'}
                </span>
              </button>
            </div>

            <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#EAE6DF] pt-3.5">
              <Link
                to="/accessibility"
                onClick={() => setToolbarOpen(false)}
                className="inline-flex min-h-[44px] items-center text-xs font-extrabold text-[#5B2EE6] underline hover:text-[#6C3DFF]"
              >
                הצהרת נגישות מלאה
              </Link>
              <button
                type="button"
                onClick={resetPrefs}
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl px-3 text-xs font-bold text-[#525266] hover:bg-[#F8F6F3] hover:text-[#0F0F17]"
              >
                <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
                <span>איפוס</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

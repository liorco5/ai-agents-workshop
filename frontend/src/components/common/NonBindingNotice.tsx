import { Info, ShieldCheck } from 'lucide-react';

interface NonBindingNoticeProps {
  compact?: boolean;
  className?: string;
}

export function NonBindingNotice({
  compact = false,
  className = '',
}: NonBindingNoticeProps) {
  if (compact) {
    return (
      <div
        role="note"
        className={`flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/90 px-3.5 py-2.5 text-sm text-amber-950 ${className}`}
      >
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
        <p className="leading-relaxed">
          <strong className="font-semibold">הבעת עניין בלבד:</strong> הצטרפות
          לקמפיין אינה מהווה התחייבות לרכישה או תשלום. רק לאחר קבלת הצעה סופית
          ומפורטת תחליטו אם ברצונכם לממש אותה.
        </p>
      </div>
    );
  }

  return (
    <div
      role="note"
      className={`flex flex-col gap-3 rounded-2xl border border-amber-200/90 bg-amber-50/90 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5 ${className}`}
    >
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
          <ShieldCheck className="h-5 w-5" />
        </div>
        <div>
          <p className="text-sm font-bold text-amber-950 sm:text-base">
            הצטרפות לקמפיין היא הבעת עניין בלבד – ללא התחייבות לרכישה
          </p>
          <p className="mt-0.5 text-sm leading-relaxed text-amber-900/90">
            איננו גובים תשלום בשלב איסוף הביקוש, ופרטיך האישיים אינם מועברים
            לבתי עסק ללא אישור מפורש. ספקים מקבלים נתוני ביקוש מרוכזים בלבד.
          </p>
        </div>
      </div>
    </div>
  );
}

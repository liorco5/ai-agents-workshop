import { ShieldCheck } from 'lucide-react';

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
        className={`flex items-start gap-3 border-r-[3px] border-[#6C3DFF] bg-[#EDE7FF]/55 px-4 py-3 text-sm text-[#0F0F17] rounded-l-2xl ${className}`}
      >
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#5B2EE6]" />
        <p className="leading-relaxed text-[#525266]">
          <strong className="font-extrabold text-[#0F0F17]">
            הבעת עניין בלבד:
          </strong>{' '}
          הצטרפות לקמפיין אינה מהווה התחייבות לרכישה או תשלום. מחליטים רק לאחר
          קבלת הצעה סופית ושקופה.
        </p>
      </div>
    );
  }

  return (
    <div
      role="note"
      className={`flex items-start gap-3.5 border-r-4 border-[#6C3DFF] bg-[#EDE7FF]/60 p-4 rounded-l-2xl sm:px-5 ${className}`}
    >
      <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#13111C] text-[#C8FF00]">
        <ShieldCheck className="h-4 w-4" />
      </div>
      <div>
        <p className="text-sm font-extrabold text-[#0F0F17] sm:text-base">
          הצטרפות לקמפיין היא הבעת עניין בלבד — ללא התחייבות לרכישה
        </p>
        <p className="mt-0.5 text-sm leading-relaxed text-[#525266]">
          איננו גובים תשלום בשלב איסוף הביקוש, ופרטיך האישיים אינם מועברים לבתי
          עסק ללא אישור מפורש.
        </p>
      </div>
    </div>
  );
}

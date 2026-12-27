import { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Ban,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Store,
  Ticket,
  User,
  X,
} from 'lucide-react';
import { useToast } from '../../context/toastStore';
import type { VoucherRedemption, VoucherStatus } from '../../types';
import { BrandLogo } from '../common/BrandLogo';

interface DigitalVoucherModalProps {
  voucher: VoucherRedemption;
  primaryColor?: string;
  secondaryColor?: string;
  onClose: () => void;
}

export function VoucherStatusBadge({ status }: { status: VoucherStatus }) {
  if (status === 'active') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-extrabold text-[#047857]">
        <CheckCircle2 className="h-3.5 w-3.5" />
        <span>בתוקף למימוש</span>
      </span>
    );
  }
  if (status === 'redeemed') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-100 px-3 py-1 text-xs font-extrabold text-[#525266]">
        <Check className="h-3.5 w-3.5" />
        <span>מומש</span>
      </span>
    );
  }
  if (status === 'revoked') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-3 py-1 text-xs font-extrabold text-[#DC2626]">
        <Ban className="h-3.5 w-3.5" />
        <span>בוטל</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-extrabold text-[#B45309]">
      <Clock className="h-3.5 w-3.5" />
      <span>פג תוקף</span>
    </span>
  );
}

import { useFocusTrap } from '../../hooks/useFocusTrap';

export function DigitalVoucherModal({
  voucher,
  primaryColor = '#6C3DFF',
  secondaryColor = '#A855F7',
  onClose,
}: DigitalVoucherModalProps) {
  const [copied, setCopied] = useState(false);
  const toast = useToast();
  const dialogRef = useFocusTrap<HTMLDivElement>(true, onClose);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(voucher.order_code);
      setCopied(true);
      toast.success('קוד ההזמנה הועתק ללוח');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('לא ניתן היה להעתיק את הקוד');
    }
  };

  const isActive = voucher.status === 'active';
  const formattedExpiry = voucher.expires_at
    ? new Date(voucher.expires_at).toLocaleDateString('he-IL')
    : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#13111C]/70 p-3 backdrop-blur-sm sm:p-4"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="voucher-modal-title"
        tabIndex={-1}
        className="relative flex max-h-[90dvh] w-[calc(100%-1.5rem)] max-w-md flex-col overflow-hidden rounded-3xl border border-[#EAE6DF] bg-white shadow-2xl focus:outline-none sm:w-full"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden">
          {/* Top Branded Pass Header */}
          <div
            className="relative px-5 pb-6 pt-5 text-white sm:px-6"
            style={{
              background: `linear-gradient(135deg, #13111C 0%, ${primaryColor} 68%, ${secondaryColor} 100%)`,
            }}
          >
            <div className="flex items-center justify-between gap-3">
              <BrandLogo inverted size="sm" />
              <button
                id="close-voucher-modal-btn"
                type="button"
                onClick={onClose}
                aria-label="סגור שובר"
                className="flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/25 cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-5 flex items-start justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-[#C8FF00] px-3 py-1 text-xs font-black text-[#0F0F17]">
                  <Ticket className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{voucher.discount_label}</span>
                </div>
                <h2
                  id="voucher-modal-title"
                  className="pt-1 text-xl font-black leading-snug"
                >
                  {voucher.benefit_title}
                </h2>
                <p className="inline-flex items-center gap-1.5 text-sm font-medium text-white/90">
                  <Store className="h-4 w-4" aria-hidden="true" />
                  <span>{voucher.merchant_name}</span>
                </p>
              </div>

              <div className="shrink-0 rounded-2xl border border-white/15 bg-white/12 px-3.5 py-2 text-center backdrop-blur-sm tabular-nums">
                <p className="text-[11px] font-medium text-white/85">מחיר הטבה</p>
                <p className="text-xl font-black">
                  {voucher.price === 0 ? 'חינם' : `₪${voucher.price.toLocaleString('he-IL')}`}
                </p>
              </div>
            </div>
          </div>

          {/* Ticket Body + Perforation Divider */}
          <div className="bg-white px-5 py-6 sm:px-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0F0F17]">
                <User className="h-4 w-4 text-[#6C3DFF]" aria-hidden="true" />
                <span>{voucher.student_name}</span>
              </div>
              <VoucherStatusBadge status={voucher.status} />
            </div>

            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#525266]">
              <span>{voucher.student_campus}</span>
              {formattedExpiry && (
                <span className="inline-flex items-center gap-1 font-semibold tabular-nums">
                  <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                  בתוקף עד {formattedExpiry}
                </span>
              )}
            </div>

            {voucher.status === 'revoked' && voucher.revoke_reason && (
              <div className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-[#DC2626]">
                סיבת ביטול: {voucher.revoke_reason}
              </div>
            )}

            <div className="ticket-divider my-5" />

            {/* Scannable QR Code */}
            <div className="flex flex-col items-center text-center">
              <div
                className={`rounded-2xl border-2 border-[#EAE6DF] bg-[#F8F6F3] p-4 ${
                  !isActive ? 'opacity-45 grayscale' : ''
                }`}
              >
                <QRCodeSVG
                  value={voucher.qr_token}
                  size={172}
                  level="M"
                  bgColor="#F8F6F3"
                  fgColor="#0F0F17"
                />
              </div>

              <p className="mt-3 text-xs font-medium text-[#525266]">
                הציגו קוד זה לסריקה בקופת בית העסק למימוש מיידי
              </p>

              {/* Human-Readable Personal Order ID */}
              <div className="mt-4 flex w-full items-center justify-between gap-2 rounded-2xl border border-[#EAE6DF] bg-[#F8F6F3] px-3.5 py-3 sm:px-4">
                <div className="min-w-0 text-right">
                  <p className="text-[11px] font-semibold text-[#525266]">
                    מספר הזמנה אישי
                  </p>
                  <p
                    id="voucher-order-code"
                    dir="ltr"
                    className="whitespace-nowrap font-mono text-base font-black tracking-wide text-[#0F0F17] tabular-nums sm:text-lg sm:tracking-wider"
                  >
                    {voucher.order_code}
                  </p>
                </div>
                <button
                  id="copy-order-code-btn"
                  type="button"
                  onClick={handleCopyCode}
                  className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#EAE6DF] bg-white px-3 py-2 text-xs font-bold text-[#5B2EE6] transition-colors hover:bg-[#EDE7FF] cursor-pointer sm:px-3.5"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#047857]" aria-hidden="true" />
                      <span className="text-[#047857]">הועתק!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>העתק קוד</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="shrink-0 border-t border-[#EAE6DF] bg-white px-5 py-3 sp-safe-bottom sm:px-6">
          <button
            type="button"
            onClick={onClose}
            className="sp-btn-secondary w-full py-2.5 text-sm cursor-pointer"
          >
            סגירה וחזרה לפורטל
          </button>
        </div>
      </div>
    </div>
  );
}

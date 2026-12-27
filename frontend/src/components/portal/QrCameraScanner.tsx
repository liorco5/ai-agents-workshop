import { useEffect, useId, useRef, useState } from 'react';
import type { Html5Qrcode } from 'html5-qrcode';
import { Camera, CameraOff, Loader2 } from 'lucide-react';

interface QrCameraScannerProps {
  onScan: (decodedText: string) => void;
  disabled?: boolean;
}

export function QrCameraScanner({ onScan, disabled = false }: QrCameraScannerProps) {
  const rawId = useId();
  const elementId = `qr-reader-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const onScanRef = useRef(onScan);

  useEffect(() => {
    onScanRef.current = onScan;
  }, [onScan]);

  const [isActive, setIsActive] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const stopScanner = async () => {
    const instance = scannerRef.current;
    scannerRef.current = null;
    if (instance) {
      try {
        if (instance.isScanning) {
          await instance.stop();
        }
      } catch {
        // Ignore teardown error if camera already stopped
      }
      try {
        instance.clear();
      } catch {
        // Ignore clear errors
      }
    }
    setIsActive(false);
    setIsStarting(false);
  };

  useEffect(() => {
    return () => {
      void stopScanner();
    };
  }, []);

  const handleToggleCamera = async () => {
    if (isActive || isStarting) {
      await stopScanner();
      return;
    }

    setCameraError(null);
    setIsStarting(true);

    try {
      const { Html5Qrcode: Html5QrcodeCtor } = await import('html5-qrcode');
      const scanner = new Html5QrcodeCtor(elementId);
      scannerRef.current = scanner;
      await scanner.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 220, height: 220 } },
        (decodedText) => {
          const cleaned = decodedText.trim();
          if (!cleaned) return;
          void stopScanner().then(() => {
            onScanRef.current(cleaned);
          });
        },
        () => {
          // Per-frame non-match is normal while aiming the camera
        },
      );
      setIsActive(true);
    } catch {
      await stopScanner();
      setCameraError(
        'לא ניתן להפעיל את המצלמה. ודאו שניתנה הרשאת מצלמה בדפדפן או הזינו את קוד ההזמנה ידנית.',
      );
    } finally {
      setIsStarting(false);
    }
  };

  return (
    <div className="space-y-3">
      <button
        type="button"
        disabled={disabled || isStarting}
        onClick={() => void handleToggleCamera()}
        className={`inline-flex min-h-[44px] items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-extrabold transition-all cursor-pointer ${
          isActive
            ? 'border border-red-200 bg-red-50 text-[#DC2626] hover:bg-red-100'
            : 'border border-[#DDD6FE] bg-[#EDE7FF] text-[#5B2EE6] hover:bg-[#6C3DFF] hover:text-white'
        }`}
      >
        {isStarting ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : isActive ? (
          <CameraOff className="h-4 w-4" />
        ) : (
          <Camera className="h-4 w-4" />
        )}
        <span>
          {isStarting
            ? 'מפעיל מצלמה...'
            : isActive
              ? 'כבה סורק מצלמה'
              : 'סריקת QR באמצעות מצלמה'}
        </span>
      </button>

      {cameraError && (
        <p
          role="alert"
          className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-[#B45309]"
        >
          {cameraError}
        </p>
      )}

      <div
        id={elementId}
        className={`overflow-hidden rounded-2xl border border-[#EAE6DF] bg-[#0F0F17] ${
          isActive || isStarting ? 'min-h-[260px]' : 'hidden'
        }`}
      />
    </div>
  );
}

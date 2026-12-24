import { useRef, useState, type ChangeEvent } from 'react';
import { Image as ImageIcon, Loader2, Trash2, Upload } from 'lucide-react';
import { uploadMediaImage } from '../../api/portal';
import { useToast } from '../../context/toastStore';

interface ImageUploaderProps {
  label?: string;
  value: string;
  onChange: (nextUrl: string) => void;
  placeholder?: string;
}

const MAX_BYTES = 3 * 1024 * 1024;
const ALLOWED_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);

export function ImageUploader({
  label = 'תמונה (העלאת קובץ או קישור URL)',
  value,
  onChange,
  placeholder = 'https://images.unsplash.com/...',
}: ImageUploaderProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const toast = useToast();

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_TYPES.has(file.type)) {
      toast.error('ניתן להעלות רק קבצי PNG, JPG או WEBP');
      e.target.value = '';
      return;
    }
    if (file.size > MAX_BYTES) {
      toast.error('גודל התמונה חורג מהמותר (מקסימום 3MB)');
      e.target.value = '';
      return;
    }

    setIsUploading(true);
    try {
      const uploadedUrl = await uploadMediaImage(file);
      onChange(uploadedUrl);
      toast.success('התמונה הועלתה בהצלחה');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'שגיאה בהעלאת התמונה');
    } finally {
      setIsUploading(false);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-2">
      <label className="block text-xs font-bold text-slate-700">{label}</label>

      <div className="flex flex-wrap items-center gap-2">
        <input
          type="text"
          dir="ltr"
          value={value.startsWith('data:image/') ? '' : value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={
            value.startsWith('data:image/')
              ? 'תמונה הועלתה מהמכשיר (לחצו למחיקה או הזינו URL חלופי)'
              : placeholder
          }
          className="sp-input min-w-0 flex-1 text-left text-xs"
        />

        <input
          ref={fileRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={handleFileChange}
          className="hidden"
        />

        <button
          type="button"
          disabled={isUploading}
          onClick={() => fileRef.current?.click()}
          className="sp-btn-secondary inline-flex shrink-0 items-center gap-1.5 px-3.5 py-2.5 text-xs cursor-pointer"
        >
          {isUploading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#6C3DFF]" />
          ) : (
            <Upload className="h-3.5 w-3.5 text-[#6C3DFF]" />
          )}
          <span>העלאת תמונה</span>
        </button>

        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            title="הסר תמונה"
            className="rounded-xl border border-[#EAE6DF] bg-white p-2.5 text-slate-500 hover:bg-red-50 hover:text-[#EF4444] cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {value ? (
        <div className="overflow-hidden rounded-2xl border border-[#EAE6DF] bg-[#F8F6F3]">
          <img
            src={value}
            alt="תצוגה מקדימה"
            className="max-h-36 w-full object-cover"
          />
        </div>
      ) : (
        <p className="inline-flex items-center gap-1 text-[11px] text-slate-400">
          <ImageIcon className="h-3 w-3" />
          <span>PNG / JPG / WEBP עד 3MB או קישור חיצוני</span>
        </p>
      )}
    </div>
  );
}

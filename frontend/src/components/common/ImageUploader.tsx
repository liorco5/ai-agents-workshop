import { useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { Image as ImageIcon, Loader2, Trash2, Upload } from 'lucide-react';
import { resolveMediaUrl } from '../../api/client';
import { uploadMediaImage } from '../../api/portal';
import { useToast } from '../../context/toastStore';

interface ImageUploaderProps {
  label?: string;
  value: string;
  onChange: (nextUrl: string) => void;
  placeholder?: string;
}

const MAX_BYTES = 2 * 1024 * 1024;
const ALLOWED_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);

export function ImageUploader({
  label = 'תמונה (גרירה, העלאת קובץ או קישור URL)',
  value,
  onChange,
  placeholder = 'https://images.unsplash.com/...',
}: ImageUploaderProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const toast = useToast();

  const processFile = async (file: File) => {
    if (!ALLOWED_TYPES.has(file.type)) {
      toast.error('ניתן להעלות רק קבצי PNG, JPG או WEBP');
      return;
    }
    if (file.size > MAX_BYTES) {
      toast.error('גודל התמונה חורג מהמותר (מקסימום 2MB)');
      return;
    }

    setIsUploading(true);
    try {
      const uploadedUrl = await uploadMediaImage(file);
      onChange(uploadedUrl);
      toast.success('התמונה נשמרה בהצלחה בשרת');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'שגיאה בהעלאת התמונה');
    } finally {
      setIsUploading(false);
    }
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) await processFile(file);
  };

  const handleDrop = async (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) await processFile(file);
  };

  const isUploadedAsset =
    value.startsWith('/api/v1/media/') || value.startsWith('data:image/');

  return (
    <div className="space-y-2.5">
      <label className="block text-xs font-bold text-[#0F0F17]">{label}</label>

      {/* Drag & Drop + File Picker Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-4 text-center transition-colors ${
          isDragging
            ? 'border-[#6C3DFF] bg-[#EDE7FF]/60'
            : 'border-[#EAE6DF] bg-[#F8F6F3]/80 hover:border-[#6C3DFF]/50'
        }`}
      >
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
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#EAE6DF] bg-white px-4 py-2 text-xs font-extrabold text-[#5B2EE6] shadow-xs transition-colors hover:bg-[#EDE7FF] cursor-pointer"
        >
          {isUploading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Upload className="h-4 w-4" />
          )}
          <span>{isUploading ? 'מעלה תמונה...' : 'גררו תמונה לכאן או לחצו לבחירה'}</span>
        </button>
        <p className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium text-[#525266]">
          <ImageIcon className="h-3 w-3" />
          <span>PNG / JPG / WEBP עד 2MB • נשמר קבוע במסד הנתונים</span>
        </p>
      </div>

      {/* Direct URL Input + Clear */}
      <div className="flex items-center gap-2">
        <input
          type="text"
          dir="ltr"
          value={isUploadedAsset ? '' : value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={
            isUploadedAsset
              ? 'תמונה נשמרה מהמכשיר (אפשר להדביק URL חלופי)'
              : placeholder
          }
          aria-label="קישור חיצוני לתמונה"
          className="sp-input min-w-0 flex-1 text-left text-xs"
        />
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            aria-label="הסר תמונה"
            title="הסר תמונה"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[#EAE6DF] bg-white text-[#525266] hover:bg-red-50 hover:text-[#DC2626] cursor-pointer"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </div>

      {value && (
        <div className="overflow-hidden rounded-2xl border border-[#EAE6DF] bg-[#F8F6F3]">
          <img
            src={resolveMediaUrl(value)}
            alt="תצוגה מקדימה של התמונה"
            className="max-h-40 w-full object-cover"
          />
        </div>
      )}
    </div>
  );
}

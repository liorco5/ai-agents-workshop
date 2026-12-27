import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Eye,
  EyeOff,
  FileText,
  Home,
  Layout,
  Loader2,
  LogIn,
  Monitor,
  Palette,
  Plus,
  RotateCcw,
  Save,
  Smartphone,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { resolveMediaUrl } from '../../api/client';
import { resetSiteConfig, updateSiteConfig } from '../../api/siteConfig';
import { useSiteConfig } from '../../context/siteConfigStore';
import { useToast } from '../../context/toastStore';
import { LandingPageView } from '../../pages/LandingPage';
import type {
  Benefit,
  Campaign,
  HeroStyle,
  LandingSectionKey,
  SiteConfigPayload,
} from '../../types';
import { ConfirmModal } from '../common/ConfirmModal';
import { ImageUploader } from '../common/ImageUploader';

type CmsSubTab = 'theme' | 'landing' | 'auth' | 'portal' | 'legal';

const SECTION_LABELS: Record<LandingSectionKey, string> = {
  hero: 'בנד 1 — Hero ראשי',
  marquee: 'בנד 2 — סרט כותרות נע (Marquee)',
  how_it_works: 'בנד 3 — איך זה עובד (גלילה דביקה)',
  live_pulse: 'בנד 4 — מה קורה בפלטפורמה (כהה)',
  campus_hub: 'בנד 5 — יכולות הקמפוס (לבנדר)',
  active_campuses: 'בנד 6 — הקמפוסים הפעילים בפלטפורמה',
  faq: 'בנד 7 — שאלות נפוצות וקריאה לפעולה',
};

const COLOR_PRESETS: Array<{
  name: string;
  primary_color: string;
  dark_band_color: string;
  accent_color: string;
  canvas_color: string;
}> = [
  {
    name: 'ויולט חשמלי (ברירת מחדל)',
    primary_color: '#6C3DFF',
    dark_band_color: '#13111C',
    accent_color: '#C8FF00',
    canvas_color: '#F8F6F3',
  },
  {
    name: 'קובלט עמוק + קורל',
    primary_color: '#2563EB',
    dark_band_color: '#0B1220',
    accent_color: '#FF6B4A',
    canvas_color: '#F7F8FA',
  },
  {
    name: 'אזמרגד קמפוס + ליים',
    primary_color: '#059669',
    dark_band_color: '#0E1A16',
    accent_color: '#C8FF00',
    canvas_color: '#F6F7F4',
  },
  {
    name: 'מג׳נטה עריכתית + זהב',
    primary_color: '#9333EA',
    dark_band_color: '#181024',
    accent_color: '#FACC15',
    canvas_color: '#FAF7F5',
  },
];

function clonePayload(src: SiteConfigPayload): SiteConfigPayload {
  return JSON.parse(JSON.stringify({ theme: src.theme, pages: src.pages }));
}

function reorderArray<T>(list: T[], index: number, direction: -1 | 1): T[] {
  const nextIndex = index + direction;
  if (nextIndex < 0 || nextIndex >= list.length) return list;
  const copy = [...list];
  const [moved] = copy.splice(index, 1);
  copy.splice(nextIndex, 0, moved);
  return copy;
}

interface SiteCmsEditorProps {
  campaigns: Campaign[];
  benefits: Benefit[];
}

export function SiteCmsEditor({ campaigns, benefits }: SiteCmsEditorProps) {
  const { config, setConfig } = useSiteConfig();
  const toast = useToast();

  const [draft, setDraft] = useState<SiteConfigPayload>(() =>
    clonePayload(config),
  );
  const [subTab, setSubTab] = useState<CmsSubTab>('theme');
  const [previewMode, setPreviewMode] = useState<'desktop' | 'mobile'>(
    'desktop',
  );
  const [mobilePane, setMobilePane] = useState<'editor' | 'preview'>('editor');
  const [isSaving, setIsSaving] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const isDirty =
    JSON.stringify({ theme: config.theme, pages: config.pages }) !==
    JSON.stringify(draft);

  const handlePublish = async () => {
    setIsSaving(true);
    try {
      const saved = await updateSiteConfig(draft);
      setConfig(saved);
      toast.success('העיצוב והתוכן נשמרו ופורסמו לאתר בזמן אמת!');
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'שגיאה בשמירת הגדרות האתר',
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = async () => {
    setIsSaving(true);
    try {
      const restored = await resetSiteConfig();
      setConfig(restored);
      setDraft(clonePayload(restored));
      toast.success('ברירות המחדל של העיצוב והתוכן שוחזרו בהצלחה');
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'שגיאה בשחזור ברירות מחדל',
      );
    } finally {
      setIsSaving(false);
    }
  };

  const updateTheme = (patch: Partial<SiteConfigPayload['theme']>) => {
    setDraft((prev) => ({
      ...prev,
      theme: { ...prev.theme, ...patch },
    }));
  };

  const updateLanding = (
    patch: Partial<SiteConfigPayload['pages']['landing']>,
  ) => {
    setDraft((prev) => ({
      ...prev,
      pages: {
        ...prev.pages,
        landing: { ...prev.pages.landing, ...patch },
      },
    }));
  };

  const updateAuth = (patch: Partial<SiteConfigPayload['pages']['auth']>) => {
    setDraft((prev) => ({
      ...prev,
      pages: {
        ...prev.pages,
        auth: { ...prev.pages.auth, ...patch },
      },
    }));
  };

  const updatePortal = (
    patch: Partial<SiteConfigPayload['pages']['portal']>,
  ) => {
    setDraft((prev) => ({
      ...prev,
      pages: {
        ...prev.pages,
        portal: { ...prev.pages.portal, ...patch },
      },
    }));
  };

  const updateLegal = (patch: Partial<SiteConfigPayload['pages']['legal']>) => {
    setDraft((prev) => ({
      ...prev,
      pages: {
        ...prev.pages,
        legal: { ...prev.pages.legal, ...patch },
      },
    }));
  };

  const updateAccessibility = (
    patch: Partial<SiteConfigPayload['pages']['accessibility']>,
  ) => {
    setDraft((prev) => ({
      ...prev,
      pages: {
        ...prev.pages,
        accessibility: { ...prev.pages.accessibility, ...patch },
      },
    }));
  };

  const subTabs: Array<{ id: CmsSubTab; label: string; icon: React.ReactNode }> =
    [
      { id: 'theme', label: 'עיצוב וצבעים', icon: <Palette className="h-4 w-4" aria-hidden="true" /> },
      { id: 'landing', label: 'עמוד הבית', icon: <Home className="h-4 w-4" aria-hidden="true" /> },
      {
        id: 'auth',
        label: 'התחברות והרשמה',
        icon: <LogIn className="h-4 w-4" aria-hidden="true" />,
      },
      {
        id: 'portal',
        label: 'פורטל סטודנטים',
        icon: <Layout className="h-4 w-4" aria-hidden="true" />,
      },
      {
        id: 'legal',
        label: 'תקנון, פרטיות ונגישות',
        icon: <FileText className="h-4 w-4" aria-hidden="true" />,
      },
    ];

  return (
    <div id="admin-site-cms" className="space-y-6">
      {/* Top Action Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EAE6DF] pb-5">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-2xl font-black text-[#0F0F17]">
              עיצוב ותוכן האתר (CMS)
            </h2>
            {isDirty && (
              <span className="rounded-full bg-amber-100 px-3 py-0.5 text-xs font-extrabold text-amber-900">
                שינויים שלא פורסמו
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-[#525266]">
            ערכו צבעים, מבנה עמוד הבית, כותרות, תמונות ותקנון עם תצוגה מקדימה
            חיה ופרסום מיידי.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            id="cms-reset-btn"
            type="button"
            disabled={isSaving}
            onClick={() => setResetConfirmOpen(true)}
            className="sp-btn-secondary inline-flex cursor-pointer items-center gap-1.5 px-4 py-2.5 text-xs"
          >
            <RotateCcw className="h-4 w-4" />
            <span>שחזר ברירת מחדל</span>
          </button>
          <button
            id="cms-publish-btn"
            type="button"
            disabled={isSaving}
            onClick={() => void handlePublish()}
            className="sp-btn-primary inline-flex cursor-pointer items-center gap-2 px-5 py-2.5 text-sm disabled:opacity-60"
          >
            {isSaving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            <span>שמור ופרסם לאתר</span>
          </button>
        </div>
      </div>

      {/* Horizontally Scrollable Sub-Tabs on Mobile */}
      <div
        role="tablist"
        aria-label="אזורי עריכת אתר"
        className="flex flex-nowrap gap-2 overflow-x-auto pb-1 no-scrollbar sm:flex-wrap"
      >
        {subTabs.map((tab) => {
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              id={`cms-subtab-${tab.id}`}
              role="tab"
              aria-selected={active}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-full px-4 py-2 text-xs font-extrabold transition-colors ${
                active
                  ? 'bg-[#13111C] text-[#C8FF00]'
                  : 'border border-[#EAE6DF] bg-white text-[#525266] hover:border-[#13111C] hover:text-[#0F0F17]'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Mobile/Tablet Segmented Mode Switcher (< xl) */}
      <div
        role="group"
        aria-label="מעבר בין עריכה לתצוגה מקדימה"
        className="grid grid-cols-2 rounded-full border border-[#EAE6DF] bg-white p-1 xl:hidden"
      >
        <button
          type="button"
          onClick={() => setMobilePane('editor')}
          className={`min-h-[44px] rounded-full px-4 py-2 text-xs font-extrabold transition-colors cursor-pointer ${
            mobilePane === 'editor'
              ? 'bg-[#13111C] text-[#C8FF00]'
              : 'text-[#525266]'
          }`}
        >
          עריכת תוכן ועיצוב
        </button>
        <button
          type="button"
          onClick={() => setMobilePane('preview')}
          className={`min-h-[44px] rounded-full px-4 py-2 text-xs font-extrabold transition-colors cursor-pointer ${
            mobilePane === 'preview'
              ? 'bg-[#13111C] text-[#C8FF00]'
              : 'text-[#525266]'
          }`}
        >
          תצוגה מקדימה
        </button>
      </div>

      {/* Split Editor + Live Side-by-Side Preview */}
      <div className="grid gap-6 xl:grid-cols-12">
        {/* Editor Form Column */}
        <div
          className={`space-y-6 xl:col-span-6 ${
            mobilePane === 'preview' ? 'hidden xl:block' : 'block'
          }`}
        >
          {/* 1. THEME & DESIGN TOKENS */}
          {subTab === 'theme' && (
            <div className="space-y-6">
              <section className="sp-card space-y-4 p-5">
                <h3 className="flex items-center gap-2 text-base font-black text-[#0F0F17]">
                  <Sparkles className="h-4 w-4 text-[#6C3DFF]" />
                  <span>פלטות עיצוב מהירות</span>
                </h3>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {COLOR_PRESETS.map((preset) => {
                    const selected =
                      draft.theme.primary_color.toLowerCase() ===
                        preset.primary_color.toLowerCase() &&
                      draft.theme.dark_band_color.toLowerCase() ===
                        preset.dark_band_color.toLowerCase();
                    return (
                      <button
                        key={preset.name}
                        type="button"
                        onClick={() =>
                          updateTheme({
                            primary_color: preset.primary_color,
                            dark_band_color: preset.dark_band_color,
                            accent_color: preset.accent_color,
                            canvas_color: preset.canvas_color,
                          })
                        }
                        className={`flex min-h-[54px] cursor-pointer items-center justify-between gap-2 rounded-2xl border p-3 text-right transition-colors ${
                          selected
                            ? 'border-[#6C3DFF] bg-[#EDE7FF]/50'
                            : 'border-[#EAE6DF] bg-[#F8F6F3]/60 hover:bg-white'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-extrabold text-[#0F0F17]">
                            {preset.name}
                          </p>
                          <div className="mt-1.5 flex items-center gap-1.5">
                            {[
                              preset.primary_color,
                              preset.dark_band_color,
                              preset.accent_color,
                              preset.canvas_color,
                            ].map((hex, i) => (
                              <span
                                key={`${hex}-${i}`}
                                className="h-4 w-4 rounded-full border border-black/15"
                                style={{ backgroundColor: hex }}
                              />
                            ))}
                          </div>
                        </div>
                        {selected && (
                          <Check className="h-4 w-4 shrink-0 text-[#6C3DFF]" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className="sp-card space-y-4 p-5">
                <h3 className="text-base font-black text-[#0F0F17]">
                  צבעי מותג מותאמים אישית
                </h3>
                <div className="grid gap-4 sm:grid-cols-2">
                  {(
                    [
                      ['primary_color', 'צבע ראשי (מותג)'],
                      ['dark_band_color', 'רקע בנד כהה'],
                      ['accent_color', 'צבע הדגשה (Accent)'],
                      ['canvas_color', 'צבע רקע כללי (Canvas)'],
                    ] as const
                  ).map(([field, label]) => (
                    <div key={field} className="space-y-1.5">
                      <label className="block text-xs font-extrabold text-[#525266]">
                        {label}
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          aria-label={label}
                          value={draft.theme[field]}
                          onChange={(e) =>
                            updateTheme({ [field]: e.target.value.toUpperCase() })
                          }
                          className="h-11 w-12 shrink-0 cursor-pointer rounded-xl border border-[#EAE6DF] bg-white p-1"
                        />
                        <input
                          dir="ltr"
                          aria-label={`קוד HEX — ${label}`}
                          value={draft.theme[field]}
                          onChange={(e) =>
                            updateTheme({ [field]: e.target.value })
                          }
                          className="sp-input text-left font-mono text-xs"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <section className="sp-card space-y-4 p-5">
                <h3 className="text-base font-black text-[#0F0F17]">
                  סגנון Hero וסרט כותרות
                </h3>
                <div className="grid gap-2.5 sm:grid-cols-3">
                  {(
                    [
                      ['diagonal', 'אלכסוני עריכתי', 'חיתוך אלכסוני פתוח'],
                      ['minimal', 'מינימלי טיפוגרפי', 'קנבס פתוח ונקי'],
                      ['bold_dark', 'כהה דרמטי', 'רקע כהה עם הדגשה'],
                    ] as Array<[HeroStyle, string, string]>
                  ).map(([styleVal, title, desc]) => {
                    const active = draft.theme.hero_style === styleVal;
                    return (
                      <button
                        key={styleVal}
                        type="button"
                        onClick={() => updateTheme({ hero_style: styleVal })}
                        className={`cursor-pointer rounded-2xl border p-3.5 text-right transition-colors ${
                          active
                            ? 'border-[#6C3DFF] bg-[#EDE7FF]/60'
                            : 'border-[#EAE6DF] bg-white hover:border-[#13111C]'
                        }`}
                      >
                        <p className="text-xs font-black text-[#0F0F17]">
                          {title}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#525266]">
                          {desc}
                        </p>
                      </button>
                    );
                  })}
                </div>

                <label className="flex min-h-[44px] cursor-pointer items-center justify-between rounded-2xl border border-[#EAE6DF] bg-[#F8F6F3] px-4 py-2.5">
                  <span className="text-xs font-extrabold text-[#0F0F17]">
                    הצג סרט כותרות נע (Marquee) מתחת ל-Hero
                  </span>
                  <input
                    type="checkbox"
                    checked={draft.theme.show_marquee}
                    onChange={(e) =>
                      updateTheme({ show_marquee: e.target.checked })
                    }
                    className="h-4 w-4 accent-[#6C3DFF]"
                  />
                </label>
              </section>

              <section className="sp-card space-y-3 p-5">
                <h3 className="text-base font-black text-[#0F0F17]">
                  סדר ונראות מקטעים בעמוד הבית
                </h3>
                <div className="divide-y divide-[#EAE6DF] border-y border-[#EAE6DF]">
                  {draft.theme.section_order.map((secKey, idx) => {
                    const visible =
                      draft.theme.section_visibility[secKey] !== false;
                    return (
                      <div
                        key={secKey}
                        className="flex items-center justify-between gap-3 py-3"
                      >
                        <span className="text-xs font-extrabold text-[#0F0F17]">
                          {SECTION_LABELS[secKey]}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            aria-label="הזז למעלה"
                            disabled={idx === 0}
                            onClick={() =>
                              updateTheme({
                                section_order: reorderArray(
                                  draft.theme.section_order,
                                  idx,
                                  -1,
                                ),
                              })
                            }
                            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-[#EAE6DF] bg-white text-[#0F0F17] disabled:opacity-35"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-label="הזז למטה"
                            disabled={
                              idx === draft.theme.section_order.length - 1
                            }
                            onClick={() =>
                              updateTheme({
                                section_order: reorderArray(
                                  draft.theme.section_order,
                                  idx,
                                  1,
                                ),
                              })
                            }
                            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-[#EAE6DF] bg-white text-[#0F0F17] disabled:opacity-35"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-pressed={visible}
                            aria-label={
                              visible
                                ? `מוצג — הסתר ${SECTION_LABELS[secKey]}`
                                : `מוסתר — הצג ${SECTION_LABELS[secKey]}`
                            }
                            onClick={() =>
                              updateTheme({
                                section_visibility: {
                                  ...draft.theme.section_visibility,
                                  [secKey]: !visible,
                                },
                              })
                            }
                            className={`inline-flex h-9 cursor-pointer items-center gap-1 rounded-xl px-3 text-xs font-extrabold ${
                              visible
                                ? 'bg-emerald-50 text-emerald-800'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {visible ? (
                              <>
                                <Eye className="h-3.5 w-3.5" />
                                <span>מוצג</span>
                              </>
                            ) : (
                              <>
                                <EyeOff className="h-3.5 w-3.5" />
                                <span>מוסתר</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>
          )}

          {/* 2. LANDING PAGE CONTENT */}
          {subTab === 'landing' && (
            <div className="space-y-6">
              <section className="sp-card space-y-4 p-5">
                <h3 className="text-base font-black text-[#0F0F17]">
                  Hero ראשי ותמונה
                </h3>
                <div className="space-y-3">
                  <div>
                    <label className="mb-1 block text-xs font-extrabold text-[#525266]">
                      תגית עליונה (Hero Badge)
                    </label>
                    <input
                      id="cms-landing-hero-badge"
                      value={draft.pages.landing.hero_badge}
                      onChange={(e) =>
                        updateLanding({ hero_badge: e.target.value })
                      }
                      className="sp-input text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-extrabold text-[#525266]">
                      כותרת ראשית (H1)
                    </label>
                    <textarea
                      id="cms-landing-hero-title"
                      rows={2}
                      value={draft.pages.landing.hero_title}
                      onChange={(e) =>
                        updateLanding({ hero_title: e.target.value })
                      }
                      className="sp-input text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-extrabold text-[#525266]">
                      תת-כותרת
                    </label>
                    <textarea
                      rows={3}
                      value={draft.pages.landing.hero_subtitle}
                      onChange={(e) =>
                        updateLanding({ hero_subtitle: e.target.value })
                      }
                      className="sp-input text-sm"
                    />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-extrabold text-[#525266]">
                        טקסט כפתור ראשי
                      </label>
                      <input
                        value={draft.pages.landing.primary_cta_label}
                        onChange={(e) =>
                          updateLanding({ primary_cta_label: e.target.value })
                        }
                        className="sp-input text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-extrabold text-[#525266]">
                        טקסט כפתור משני
                      </label>
                      <input
                        value={draft.pages.landing.secondary_cta_label}
                        onChange={(e) =>
                          updateLanding({ secondary_cta_label: e.target.value })
                        }
                        className="sp-input text-sm"
                      />
                    </div>
                  </div>
                  <ImageUploader
                    label="תמונת Hero אלכסונית (אופציונלי — ריק מציג גרפיקה אדריכלית)"
                    value={draft.pages.landing.hero_image_url}
                    onChange={(url) => updateLanding({ hero_image_url: url })}
                  />
                  <div>
                    <label className="mb-1 block text-xs font-extrabold text-[#525266]">
                      טקסט חלופי לתמונת Hero (נגישות — alt)
                    </label>
                    <input
                      value={draft.pages.landing.hero_image_alt}
                      onChange={(e) =>
                        updateLanding({ hero_image_alt: e.target.value })
                      }
                      placeholder="תיאור התמונה לקוראי מסך"
                      className="sp-input text-xs"
                    />
                  </div>
                </div>
              </section>

              {/* Marquee Phrases */}
              <section className="sp-card space-y-3 p-5">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-black text-[#0F0F17]">
                    משפטי סרט הכותרות (Marquee)
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      updateLanding({
                        marquee_items: [
                          ...draft.pages.landing.marquee_items,
                          'כיתוב חדש בקמפוס',
                        ],
                      })
                    }
                    className="inline-flex min-h-[38px] cursor-pointer items-center gap-1 rounded-full bg-[#EDE7FF] px-3 py-1.5 text-xs font-extrabold text-[#5B2EE6]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>הוסף משפט</span>
                  </button>
                </div>
                <div className="space-y-2">
                  {draft.pages.landing.marquee_items.map((phrase, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        value={phrase}
                        onChange={(e) => {
                          const next = [...draft.pages.landing.marquee_items];
                          next[idx] = e.target.value;
                          updateLanding({ marquee_items: next });
                        }}
                        className="sp-input text-xs"
                      />
                      <button
                        type="button"
                        aria-label="מחק משפט"
                        onClick={() =>
                          updateLanding({
                            marquee_items:
                              draft.pages.landing.marquee_items.filter(
                                (_, i) => i !== idx,
                              ),
                          })
                        }
                        className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-red-200 bg-red-50 text-[#DC2626]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </section>

              {/* How It Works Steps */}
              <section className="sp-card space-y-4 p-5">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-black text-[#0F0F17]">
                    שלבי ״איך זה עובד״
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      updateLanding({
                        how_it_works_steps: [
                          ...draft.pages.landing.how_it_works_steps,
                          {
                            kicker: 'שלב חדש',
                            title: 'כותרת השלב',
                            body: 'תיאור קצר של השלב.',
                          },
                        ],
                      })
                    }
                    className="inline-flex min-h-[38px] cursor-pointer items-center gap-1 rounded-full bg-[#EDE7FF] px-3 py-1.5 text-xs font-extrabold text-[#5B2EE6]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>הוסף שלב</span>
                  </button>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    value={draft.pages.landing.how_it_works_kicker}
                    onChange={(e) =>
                      updateLanding({ how_it_works_kicker: e.target.value })
                    }
                    placeholder="כיתוב מקדים"
                    className="sp-input text-xs"
                  />
                  <input
                    value={draft.pages.landing.how_it_works_title}
                    onChange={(e) =>
                      updateLanding({ how_it_works_title: e.target.value })
                    }
                    placeholder="כותרת המקטע"
                    className="sp-input text-xs"
                  />
                </div>

                <div className="space-y-3">
                  {draft.pages.landing.how_it_works_steps.map((step, idx) => (
                    <div
                      key={idx}
                      className="space-y-2 rounded-2xl border border-[#EAE6DF] bg-[#F8F6F3]/70 p-3.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-black text-[#6C3DFF]">
                          שלב {String(idx + 1).padStart(2, '0')}
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            aria-label="הזז שלב למעלה"
                            disabled={idx === 0}
                            onClick={() =>
                              updateLanding({
                                how_it_works_steps: reorderArray(
                                  draft.pages.landing.how_it_works_steps,
                                  idx,
                                  -1,
                                ),
                              })
                            }
                            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#EAE6DF] bg-white disabled:opacity-35"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-label="הזז שלב למטה"
                            disabled={
                              idx ===
                              draft.pages.landing.how_it_works_steps.length - 1
                            }
                            onClick={() =>
                              updateLanding({
                                how_it_works_steps: reorderArray(
                                  draft.pages.landing.how_it_works_steps,
                                  idx,
                                  1,
                                ),
                              })
                            }
                            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#EAE6DF] bg-white disabled:opacity-35"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-label="מחק שלב"
                            onClick={() =>
                              updateLanding({
                                how_it_works_steps:
                                  draft.pages.landing.how_it_works_steps.filter(
                                    (_, i) => i !== idx,
                                  ),
                              })
                            }
                            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-red-200 bg-red-50 text-[#DC2626]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                      <input
                        value={step.kicker}
                        onChange={(e) => {
                          const next = [...draft.pages.landing.how_it_works_steps];
                          next[idx] = { ...step, kicker: e.target.value };
                          updateLanding({ how_it_works_steps: next });
                        }}
                        placeholder="תגית שלב"
                        className="sp-input py-1.5 text-xs"
                      />
                      <input
                        value={step.title}
                        onChange={(e) => {
                          const next = [...draft.pages.landing.how_it_works_steps];
                          next[idx] = { ...step, title: e.target.value };
                          updateLanding({ how_it_works_steps: next });
                        }}
                        placeholder="כותרת השלב"
                        className="sp-input py-1.5 text-xs font-bold"
                      />
                      <textarea
                        rows={2}
                        value={step.body}
                        onChange={(e) => {
                          const next = [...draft.pages.landing.how_it_works_steps];
                          next[idx] = { ...step, body: e.target.value };
                          updateLanding({ how_it_works_steps: next });
                        }}
                        placeholder="פירוט השלב"
                        className="sp-input py-1.5 text-xs"
                      />
                    </div>
                  ))}
                </div>
              </section>

              {/* Campus Hub Rows */}
              <section className="sp-card space-y-4 p-5">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-black text-[#0F0F17]">
                    שורות יכולות הקמפוס (בנד לבנדר)
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      updateLanding({
                        campus_hub_rows: [
                          ...draft.pages.landing.campus_hub_rows,
                          {
                            tag: 'חדש',
                            title: 'יכולת חדשה',
                            description: 'תיאור קצר.',
                          },
                        ],
                      })
                    }
                    className="inline-flex min-h-[38px] cursor-pointer items-center gap-1 rounded-full bg-[#EDE7FF] px-3 py-1.5 text-xs font-extrabold text-[#5B2EE6]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>הוסף שורה</span>
                  </button>
                </div>
                <div className="space-y-3">
                  {draft.pages.landing.campus_hub_rows.map((row, idx) => (
                    <div
                      key={idx}
                      className="space-y-2 rounded-2xl border border-[#EAE6DF] bg-[#F8F6F3]/70 p-3.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-black text-[#6C3DFF]">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <button
                          type="button"
                          aria-label="מחק שורה"
                          onClick={() =>
                            updateLanding({
                              campus_hub_rows:
                                draft.pages.landing.campus_hub_rows.filter(
                                  (_, i) => i !== idx,
                                ),
                            })
                          }
                          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-red-200 bg-red-50 text-[#DC2626]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <div className="grid gap-2 sm:grid-cols-2">
                        <input
                          value={row.title}
                          onChange={(e) => {
                            const next = [...draft.pages.landing.campus_hub_rows];
                            next[idx] = { ...row, title: e.target.value };
                            updateLanding({ campus_hub_rows: next });
                          }}
                          className="sp-input py-1.5 text-xs font-bold"
                        />
                        <input
                          value={row.tag}
                          onChange={(e) => {
                            const next = [...draft.pages.landing.campus_hub_rows];
                            next[idx] = { ...row, tag: e.target.value };
                            updateLanding({ campus_hub_rows: next });
                          }}
                          className="sp-input py-1.5 text-xs"
                        />
                      </div>
                      <textarea
                        rows={2}
                        value={row.description}
                        onChange={(e) => {
                          const next = [...draft.pages.landing.campus_hub_rows];
                          next[idx] = { ...row, description: e.target.value };
                          updateLanding({ campus_hub_rows: next });
                        }}
                        className="sp-input py-1.5 text-xs"
                      />
                    </div>
                  ))}
                </div>
              </section>

              {/* FAQ & Closing */}
              <section className="sp-card space-y-4 p-5">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-black text-[#0F0F17]">
                    שאלות נפוצות (FAQ)
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      updateLanding({
                        faq_items: [
                          ...draft.pages.landing.faq_items,
                          { question: 'שאלה חדשה?', answer: 'תשובה ברורה כאן.' },
                        ],
                      })
                    }
                    className="inline-flex min-h-[38px] cursor-pointer items-center gap-1 rounded-full bg-[#EDE7FF] px-3 py-1.5 text-xs font-extrabold text-[#5B2EE6]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>הוסף שאלה</span>
                  </button>
                </div>

                <div className="space-y-3">
                  {draft.pages.landing.faq_items.map((item, idx) => (
                    <div
                      key={idx}
                      className="space-y-2 rounded-2xl border border-[#EAE6DF] bg-[#F8F6F3]/70 p-3.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold text-[#525266]">
                          שאלה {idx + 1}
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            aria-label="הזז למעלה"
                            disabled={idx === 0}
                            onClick={() =>
                              updateLanding({
                                faq_items: reorderArray(
                                  draft.pages.landing.faq_items,
                                  idx,
                                  -1,
                                ),
                              })
                            }
                            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#EAE6DF] bg-white disabled:opacity-35"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-label="הזז למטה"
                            disabled={
                              idx === draft.pages.landing.faq_items.length - 1
                            }
                            onClick={() =>
                              updateLanding({
                                faq_items: reorderArray(
                                  draft.pages.landing.faq_items,
                                  idx,
                                  1,
                                ),
                              })
                            }
                            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#EAE6DF] bg-white disabled:opacity-35"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-label="מחק שאלה"
                            onClick={() =>
                              updateLanding({
                                faq_items: draft.pages.landing.faq_items.filter(
                                  (_, i) => i !== idx,
                                ),
                              })
                            }
                            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-red-200 bg-red-50 text-[#DC2626]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                      <input
                        value={item.question}
                        onChange={(e) => {
                          const next = [...draft.pages.landing.faq_items];
                          next[idx] = { ...item, question: e.target.value };
                          updateLanding({ faq_items: next });
                        }}
                        className="sp-input py-1.5 text-xs font-bold"
                      />
                      <textarea
                        rows={2}
                        value={item.answer}
                        onChange={(e) => {
                          const next = [...draft.pages.landing.faq_items];
                          next[idx] = { ...item, answer: e.target.value };
                          updateLanding({ faq_items: next });
                        }}
                        className="sp-input py-1.5 text-xs"
                      />
                    </div>
                  ))}
                </div>
              </section>

              <section className="sp-card space-y-3 p-5">
                <h3 className="text-base font-black text-[#0F0F17]">
                  בנד סגירה ופוטר
                </h3>
                <input
                  value={draft.pages.landing.closing_title}
                  onChange={(e) =>
                    updateLanding({ closing_title: e.target.value })
                  }
                  placeholder="כותרת סגירה"
                  className="sp-input text-xs font-bold"
                />
                <textarea
                  rows={2}
                  value={draft.pages.landing.closing_subtitle}
                  onChange={(e) =>
                    updateLanding({ closing_subtitle: e.target.value })
                  }
                  placeholder="טקסט סגירה"
                  className="sp-input text-xs"
                />
                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    value={draft.pages.landing.closing_cta_label}
                    onChange={(e) =>
                      updateLanding({ closing_cta_label: e.target.value })
                    }
                    placeholder="טקסט כפתור סגירה"
                    className="sp-input text-xs"
                  />
                  <input
                    value={draft.pages.landing.footer_tagline}
                    onChange={(e) =>
                      updateLanding({ footer_tagline: e.target.value })
                    }
                    placeholder="שורת פוטר"
                    className="sp-input text-xs"
                  />
                </div>
              </section>
            </div>
          )}

          {/* 3. AUTH PAGE CONTENT */}
          {subTab === 'auth' && (
            <section className="sp-card space-y-4 p-5">
              <h3 className="text-base font-black text-[#0F0F17]">
                עמוד התחברות והרשמה (`/login`, `/register`)
              </h3>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-extrabold text-[#525266]">
                    כותרת התחברות
                  </label>
                  <input
                    value={draft.pages.auth.login_headline}
                    onChange={(e) =>
                      updateAuth({ login_headline: e.target.value })
                    }
                    className="sp-input text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-extrabold text-[#525266]">
                    כותרת הרשמה
                  </label>
                  <input
                    value={draft.pages.auth.register_headline}
                    onChange={(e) =>
                      updateAuth({ register_headline: e.target.value })
                    }
                    className="sp-input text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-extrabold text-[#525266]">
                  תת-כותרת התחברות
                </label>
                <input
                  value={draft.pages.auth.login_subtitle}
                  onChange={(e) =>
                    updateAuth({ login_subtitle: e.target.value })
                  }
                  className="sp-input text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-extrabold text-[#525266]">
                  תת-כותרת הרשמה
                </label>
                <input
                  value={draft.pages.auth.register_subtitle}
                  onChange={(e) =>
                    updateAuth({ register_subtitle: e.target.value })
                  }
                  className="sp-input text-sm"
                />
              </div>
              <div className="border-t border-[#EAE6DF] pt-4 space-y-3">
                <p className="text-xs font-extrabold text-[#5B2EE6]">
                  פאנל צד עריכתי (Showcase)
                </p>
                <input
                  value={draft.pages.auth.showcase_title}
                  onChange={(e) =>
                    updateAuth({ showcase_title: e.target.value })
                  }
                  placeholder="כותרת פאנל צד"
                  className="sp-input text-sm font-bold"
                />
                <textarea
                  rows={2}
                  value={draft.pages.auth.showcase_subtitle}
                  onChange={(e) =>
                    updateAuth({ showcase_subtitle: e.target.value })
                  }
                  placeholder="טקסט פאנל צד"
                  className="sp-input text-sm"
                />
                <ImageUploader
                  label="תמונת רקע לפאנל הצד (אופציונלי)"
                  value={draft.pages.auth.showcase_image_url}
                  onChange={(url) => updateAuth({ showcase_image_url: url })}
                />
                <div>
                  <label className="mb-1 block text-xs font-extrabold text-[#525266]">
                    טקסט חלופי לתמונת פאנל הצד (נגישות — alt)
                  </label>
                  <input
                    value={draft.pages.auth.showcase_image_alt}
                    onChange={(e) =>
                      updateAuth({ showcase_image_alt: e.target.value })
                    }
                    placeholder="תיאור התמונה לקוראי מסך"
                    className="sp-input text-xs"
                  />
                </div>
              </div>
            </section>
          )}

          {/* 4. STUDENT PORTAL CONTENT */}
          {subTab === 'portal' && (
            <section className="sp-card space-y-4 p-5">
              <h3 className="text-base font-black text-[#0F0F17]">
                טקסטים גלובליים בפורטל הסטודנטים (`/portal`)
              </h3>
              <div>
                <label className="mb-1 block text-xs font-extrabold text-[#525266]">
                  כותרת משנה בסרגל הצד (Welcome Kicker)
                </label>
                <input
                  value={draft.pages.portal.welcome_kicker}
                  onChange={(e) =>
                    updatePortal({ welcome_kicker: e.target.value })
                  }
                  className="sp-input text-sm"
                />
              </div>
              <div className="space-y-2 border-t border-[#EAE6DF] pt-4">
                <p className="text-xs font-extrabold text-[#5B2EE6]">
                  הבהרת הבעת עניין ללא התחייבות
                </p>
                <input
                  value={draft.pages.portal.non_binding_title}
                  onChange={(e) =>
                    updatePortal({ non_binding_title: e.target.value })
                  }
                  className="sp-input text-sm font-bold"
                />
                <textarea
                  rows={2}
                  value={draft.pages.portal.non_binding_text}
                  onChange={(e) =>
                    updatePortal({ non_binding_text: e.target.value })
                  }
                  className="sp-input text-sm"
                />
              </div>
              <div className="grid gap-3 border-t border-[#EAE6DF] pt-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <p className="text-xs font-extrabold text-[#525266]">
                    מצב ריק — הטבות
                  </p>
                  <input
                    value={draft.pages.portal.empty_benefits_title}
                    onChange={(e) =>
                      updatePortal({ empty_benefits_title: e.target.value })
                    }
                    className="sp-input text-xs font-bold"
                  />
                  <textarea
                    rows={2}
                    value={draft.pages.portal.empty_benefits_description}
                    onChange={(e) =>
                      updatePortal({
                        empty_benefits_description: e.target.value,
                      })
                    }
                    className="sp-input text-xs"
                  />
                </div>
                <div className="space-y-2">
                  <p className="text-xs font-extrabold text-[#525266]">
                    מצב ריק — קמפיינים
                  </p>
                  <input
                    value={draft.pages.portal.empty_campaigns_title}
                    onChange={(e) =>
                      updatePortal({ empty_campaigns_title: e.target.value })
                    }
                    className="sp-input text-xs font-bold"
                  />
                  <textarea
                    rows={2}
                    value={draft.pages.portal.empty_campaigns_description}
                    onChange={(e) =>
                      updatePortal({
                        empty_campaigns_description: e.target.value,
                      })
                    }
                    className="sp-input text-xs"
                  />
                </div>
              </div>
            </section>
          )}

          {/* 5. LEGAL & ACCESSIBILITY PAGES (/terms, /privacy, /accessibility) */}
          {subTab === 'legal' && (
            <div className="space-y-6">
              <section className="sp-card space-y-4 p-5">
                <h3 className="text-base font-black text-[#0F0F17]">
                  הצהרת נגישות ורכז נגישות (`/accessibility`) — ת״י 5568 AA
                </h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-extrabold text-[#525266]">
                      שם רכז/ת הנגישות
                    </label>
                    <input
                      id="cms-a11y-coordinator-name"
                      value={draft.pages.accessibility.coordinator_name}
                      onChange={(e) =>
                        updateAccessibility({ coordinator_name: e.target.value })
                      }
                      className="sp-input text-xs font-bold"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-extrabold text-[#525266]">
                      תאריך עדכון הצהרת הנגישות
                    </label>
                    <input
                      value={draft.pages.accessibility.last_updated}
                      onChange={(e) =>
                        updateAccessibility({ last_updated: e.target.value })
                      }
                      className="sp-input text-xs"
                    />
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-extrabold text-[#525266]">
                      דוא״ל רכז/ת נגישות
                    </label>
                    <input
                      dir="ltr"
                      type="email"
                      value={draft.pages.accessibility.coordinator_email}
                      onChange={(e) =>
                        updateAccessibility({ coordinator_email: e.target.value })
                      }
                      className="sp-input text-left text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-extrabold text-[#525266]">
                      טלפון רכז/ת נגישות
                    </label>
                    <input
                      dir="ltr"
                      value={draft.pages.accessibility.coordinator_phone}
                      onChange={(e) =>
                        updateAccessibility({ coordinator_phone: e.target.value })
                      }
                      className="sp-input text-left text-xs"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-extrabold text-[#525266]">
                    הערות והבהרות נוספות להצהרת הנגישות
                  </label>
                  <textarea
                    rows={3}
                    value={draft.pages.accessibility.statement_notes}
                    onChange={(e) =>
                      updateAccessibility({ statement_notes: e.target.value })
                    }
                    className="sp-input text-xs"
                  />
                </div>
              </section>

              <section className="sp-card space-y-4 p-5">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-black text-[#0F0F17]">
                    תקנון ותנאי שימוש (`/terms`)
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      updateLegal({
                        terms_sections: [
                          ...draft.pages.legal.terms_sections,
                          { title: 'סעיף חדש', body: 'תוכן הסעיף.', highlight: '' },
                        ],
                      })
                    }
                    className="inline-flex min-h-[38px] cursor-pointer items-center gap-1 rounded-full bg-[#EDE7FF] px-3 py-1.5 text-xs font-extrabold text-[#5B2EE6]"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>הוסף סעיף</span>
                  </button>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    id="cms-legal-terms-title"
                    value={draft.pages.legal.terms_title}
                    onChange={(e) =>
                      updateLegal({ terms_title: e.target.value })
                    }
                    placeholder="כותרת התקנון"
                    className="sp-input text-xs font-bold"
                  />
                  <input
                    value={draft.pages.legal.terms_updated_label}
                    onChange={(e) =>
                      updateLegal({ terms_updated_label: e.target.value })
                    }
                    placeholder="תאריך עדכון"
                    className="sp-input text-xs"
                  />
                </div>
                <textarea
                  rows={2}
                  value={draft.pages.legal.terms_intro}
                  onChange={(e) => updateLegal({ terms_intro: e.target.value })}
                  placeholder="פסקת פתיחה"
                  className="sp-input text-xs"
                />

                <div className="space-y-3">
                  {draft.pages.legal.terms_sections.map((sec, idx) => (
                    <div
                      key={idx}
                      className="space-y-2 rounded-2xl border border-[#EAE6DF] bg-[#F8F6F3]/70 p-3.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-black text-[#6C3DFF]">
                          סעיף {String(idx + 1).padStart(2, '0')}
                        </span>
                        <button
                          type="button"
                          aria-label="מחק סעיף תקנון"
                          onClick={() =>
                            updateLegal({
                              terms_sections:
                                draft.pages.legal.terms_sections.filter(
                                  (_, i) => i !== idx,
                                ),
                            })
                          }
                          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-red-200 bg-red-50 text-[#DC2626]"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                      <input
                        value={sec.title}
                        onChange={(e) => {
                          const next = [...draft.pages.legal.terms_sections];
                          next[idx] = { ...sec, title: e.target.value };
                          updateLegal({ terms_sections: next });
                        }}
                        placeholder="כותרת סעיף"
                        className="sp-input py-1.5 text-xs font-bold"
                      />
                      <input
                        value={sec.highlight}
                        onChange={(e) => {
                          const next = [...draft.pages.legal.terms_sections];
                          next[idx] = { ...sec, highlight: e.target.value };
                          updateLegal({ terms_sections: next });
                        }}
                        placeholder="הדגשה משפטית (אופציונלי)"
                        className="sp-input py-1.5 text-xs"
                      />
                      <textarea
                        rows={3}
                        value={sec.body}
                        onChange={(e) => {
                          const next = [...draft.pages.legal.terms_sections];
                          next[idx] = { ...sec, body: e.target.value };
                          updateLegal({ terms_sections: next });
                        }}
                        placeholder="תוכן הסעיף"
                        className="sp-input py-1.5 text-xs"
                      />
                    </div>
                  ))}
                </div>
              </section>

              <section className="sp-card space-y-4 p-5">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-black text-[#0F0F17]">
                    מדיניות פרטיות (`/privacy`)
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      updateLegal({
                        privacy_sections: [
                          ...draft.pages.legal.privacy_sections,
                          { title: 'סעיף פרטיות חדש', body: 'תוכן הסעיף.', highlight: '' },
                        ],
                      })
                    }
                    className="inline-flex min-h-[38px] cursor-pointer items-center gap-1 rounded-full bg-[#EDE7FF] px-3 py-1.5 text-xs font-extrabold text-[#5B2EE6]"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>הוסף סעיף</span>
                  </button>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    value={draft.pages.legal.privacy_title}
                    onChange={(e) =>
                      updateLegal({ privacy_title: e.target.value })
                    }
                    placeholder="כותרת פרטיות"
                    className="sp-input text-xs font-bold"
                  />
                  <input
                    value={draft.pages.legal.privacy_updated_label}
                    onChange={(e) =>
                      updateLegal({ privacy_updated_label: e.target.value })
                    }
                    placeholder="תאריך עדכון"
                    className="sp-input text-xs"
                  />
                </div>
                <textarea
                  rows={2}
                  value={draft.pages.legal.privacy_intro}
                  onChange={(e) =>
                    updateLegal({ privacy_intro: e.target.value })
                  }
                  className="sp-input text-xs"
                />
                <div className="space-y-3">
                  {draft.pages.legal.privacy_sections.map((sec, idx) => (
                    <div
                      key={idx}
                      className="space-y-2 rounded-2xl border border-[#EAE6DF] bg-[#F8F6F3]/70 p-3.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-black text-[#6C3DFF]">
                          סעיף {String(idx + 1).padStart(2, '0')}
                        </span>
                        <button
                          type="button"
                          aria-label="מחק סעיף פרטיות"
                          onClick={() =>
                            updateLegal({
                              privacy_sections:
                                draft.pages.legal.privacy_sections.filter(
                                  (_, i) => i !== idx,
                                ),
                            })
                          }
                          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-red-200 bg-red-50 text-[#DC2626]"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                      <input
                        value={sec.title}
                        onChange={(e) => {
                          const next = [...draft.pages.legal.privacy_sections];
                          next[idx] = { ...sec, title: e.target.value };
                          updateLegal({ privacy_sections: next });
                        }}
                        className="sp-input py-1.5 text-xs font-bold"
                      />
                      <textarea
                        rows={2}
                        value={sec.body}
                        onChange={(e) => {
                          const next = [...draft.pages.legal.privacy_sections];
                          next[idx] = { ...sec, body: e.target.value };
                          updateLegal({ privacy_sections: next });
                        }}
                        className="sp-input py-1.5 text-xs"
                      />
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}
        </div>

        {/* Live Side-by-Side Preview Column */}
        <div
          className={`xl:col-span-6 ${
            mobilePane === 'editor' ? 'hidden xl:block' : 'block'
          }`}
        >
          <div className="sp-card sticky top-24 overflow-hidden">
            <div className="flex items-center justify-between gap-3 border-b border-[#EAE6DF] bg-[#13111C] px-4 py-3 text-white">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-[#C8FF00]" />
                <span className="text-xs font-extrabold">
                  תצוגה מקדימה בזמן אמת
                </span>
              </div>
              <div className="inline-flex rounded-full bg-white/10 p-0.5">
                <button
                  type="button"
                  onClick={() => setPreviewMode('desktop')}
                  className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-3 py-1 text-[11px] font-extrabold transition-colors ${
                    previewMode === 'desktop'
                      ? 'bg-[#C8FF00] text-[#0F0F17]'
                      : 'text-white/80 hover:text-white'
                  }`}
                >
                  <Monitor className="h-3.5 w-3.5" />
                  <span>דסקטופ</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMode('mobile')}
                  className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-3 py-1 text-[11px] font-extrabold transition-colors ${
                    previewMode === 'mobile'
                      ? 'bg-[#C8FF00] text-[#0F0F17]'
                      : 'text-white/80 hover:text-white'
                  }`}
                >
                  <Smartphone className="h-3.5 w-3.5" />
                  <span>מובייל</span>
                </button>
              </div>
            </div>

            <div className="max-h-[75vh] overflow-y-auto bg-[#E8E4DC] p-3">
              <div
                id="cms-live-preview-frame"
                className={`mx-auto overflow-hidden rounded-2xl border border-black/10 bg-white shadow-lg transition-all ${
                  previewMode === 'mobile' ? 'max-w-[375px]' : 'w-full'
                }`}
              >
                {(subTab === 'theme' || subTab === 'landing') && (
                  <div
                    className="overflow-hidden"
                    style={
                      previewMode === 'desktop'
                        ? { width: '100%' }
                        : undefined
                    }
                  >
                    <div
                      style={
                        previewMode === 'desktop'
                          ? { width: '1080px', zoom: 0.35 }
                          : { width: '100%', zoom: 0.92 }
                      }
                    >
                      <LandingPageView
                        config={draft}
                        isPreview
                        previewViewport={previewMode}
                        liveStats={{
                          active_campuses: 1,
                          active_campaigns: campaigns.length,
                          active_benefits: benefits.length,
                          registered_students: 0,
                          total_demand_requests: 0,
                          total_vouchers_claimed: 0,
                        }}
                        liveCampaigns={campaigns.slice(0, 2)}
                        liveBenefits={benefits.slice(0, 2)}
                      />
                    </div>
                  </div>
                )}

                {subTab === 'auth' && (
                  <div
                    className="grid md:grid-cols-2"
                    style={{ backgroundColor: draft.theme.canvas_color }}
                  >
                    <div className="space-y-3 p-6">
                      <span
                        className="inline-block rounded-full px-3 py-1 text-[11px] font-extrabold text-white"
                        style={{ backgroundColor: draft.theme.primary_color }}
                      >
                        התחברות / הרשמה
                      </span>
                      <h4 className="text-xl font-black text-[#0F0F17]">
                        {draft.pages.auth.login_headline}
                      </h4>
                      <p className="text-xs text-[#525266]">
                        {draft.pages.auth.login_subtitle}
                      </p>
                      <div className="border-t border-[#DCD6CC] pt-3">
                        <p className="text-sm font-black text-[#0F0F17]">
                          {draft.pages.auth.register_headline}
                        </p>
                        <p className="text-xs text-[#525266]">
                          {draft.pages.auth.register_subtitle}
                        </p>
                      </div>
                    </div>
                    <div
                      className="space-y-3 p-6 text-white"
                      style={{
                        backgroundColor: draft.theme.dark_band_color,
                        backgroundImage: draft.pages.auth.showcase_image_url
                          ? `linear-gradient(145deg, ${draft.theme.dark_band_color}DD, ${draft.theme.primary_color}AA), url(${resolveMediaUrl(draft.pages.auth.showcase_image_url)})`
                          : undefined,
                        backgroundSize: 'cover',
                      }}
                    >
                      <span
                        className="inline-block rounded-full px-2.5 py-0.5 text-[11px] font-black text-[#0F0F17]"
                        style={{ backgroundColor: draft.theme.accent_color }}
                      >
                        פאנל צד
                      </span>
                      <h4 className="text-lg font-black leading-snug">
                        {draft.pages.auth.showcase_title}
                      </h4>
                      <p className="text-xs leading-relaxed text-white/80">
                        {draft.pages.auth.showcase_subtitle}
                      </p>
                    </div>
                  </div>
                )}

                {subTab === 'portal' && (
                  <div
                    className="space-y-5 p-6"
                    style={{ backgroundColor: draft.theme.canvas_color }}
                  >
                    <span
                      className="inline-block rounded-full px-3 py-1 text-xs font-extrabold text-white"
                      style={{ backgroundColor: draft.theme.primary_color }}
                    >
                      {draft.pages.portal.welcome_kicker}
                    </span>
                    <div
                      className="rounded-l-2xl border-r-4 bg-[#EDE7FF]/70 p-4"
                      style={{ borderColor: draft.theme.primary_color }}
                    >
                      <p className="text-sm font-extrabold text-[#0F0F17]">
                        {draft.pages.portal.non_binding_title}
                      </p>
                      <p className="mt-1 text-xs text-[#525266]">
                        {draft.pages.portal.non_binding_text}
                      </p>
                    </div>
                    <div className="divide-y divide-[#DCD6CC] border-y border-[#DCD6CC]">
                      <div className="py-4">
                        <p className="text-sm font-black text-[#0F0F17]">
                          {draft.pages.portal.empty_benefits_title}
                        </p>
                        <p className="mt-1 text-xs text-[#525266]">
                          {draft.pages.portal.empty_benefits_description}
                        </p>
                      </div>
                      <div className="py-4">
                        <p className="text-sm font-black text-[#0F0F17]">
                          {draft.pages.portal.empty_campaigns_title}
                        </p>
                        <p className="mt-1 text-xs text-[#525266]">
                          {draft.pages.portal.empty_campaigns_description}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {subTab === 'legal' && (
                  <div
                    className="space-y-5 p-6"
                    style={{ backgroundColor: draft.theme.canvas_color }}
                  >
                    <span
                      className="inline-block rounded-full px-3 py-1 text-[11px] font-black"
                      style={{
                        backgroundColor: draft.theme.dark_band_color,
                        color: draft.theme.accent_color,
                      }}
                    >
                      {draft.pages.legal.terms_updated_label}
                    </span>
                    <h4 className="text-xl font-black text-[#0F0F17]">
                      {draft.pages.legal.terms_title}
                    </h4>
                    <p className="text-xs leading-relaxed text-[#525266]">
                      {draft.pages.legal.terms_intro}
                    </p>
                    <div className="divide-y divide-[#DCD6CC] border-y border-[#DCD6CC]">
                      {draft.pages.legal.terms_sections.map((sec, idx) => (
                        <div key={idx} className="py-3.5">
                          <p className="text-sm font-black text-[#0F0F17]">
                            <span
                              className="ml-2 font-mono"
                              style={{ color: draft.theme.primary_color }}
                            >
                              {String(idx + 1).padStart(2, '0')}
                            </span>
                            {sec.title}
                          </p>
                          <p className="mt-1 text-xs leading-relaxed text-[#525266]">
                            {sec.body}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {resetConfirmOpen && (
        <ConfirmModal
          title="שחזור עיצוב ותוכן לברירת מחדל"
          description="פעולה זו תשחזר את כל הצבעים, סדר המקטעים והטקסטים בכל עמודי האתר להגדרות המקוריות. ניתן לערוך שוב בכל עת."
          confirmLabel="שחזר ברירת מחדל"
          tone="warning"
          isBusy={isSaving}
          onCancel={() => setResetConfirmOpen(false)}
          onConfirm={async () => {
            await handleReset();
            setResetConfirmOpen(false);
          }}
        />
      )}
    </div>
  );
}

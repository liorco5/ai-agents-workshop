import { Link } from 'react-router-dom';
import { ArrowRight, FileText, ShieldCheck } from 'lucide-react';
import { BrandLogo } from '../components/common/BrandLogo';
import { useSiteConfig } from '../context/siteConfigStore';

export function TermsPage() {
  const { config } = useSiteConfig();
  const legal = config.pages.legal;

  return (
    <div className="min-h-screen bg-[var(--sp-canvas)] text-[#0F0F17]">
      <header className="sticky top-0 z-30 border-b border-[#DCD6CC] bg-[var(--sp-canvas)]/92 backdrop-blur-md">
        <div className="mx-auto flex min-h-[72px] max-w-4xl items-center justify-between gap-3 px-4 py-2 sm:px-6">
          <Link to="/">
            <BrandLogo size="sm" subtitle="תקנון ותנאי שימוש" />
          </Link>
          <Link
            to="/"
            className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-bold text-[#525266] transition-colors hover:text-[var(--sp-primary)]"
          >
            <ArrowRight className="h-4 w-4" />
            <span>חזרה לדף הבית</span>
          </Link>
        </div>
      </header>

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto max-w-4xl px-4 py-12 outline-none sm:px-6 sm:py-16"
      >
        <div className="space-y-4 pb-10">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--sp-dark)] px-3.5 py-1 text-xs font-extrabold text-[var(--sp-accent)]">
            <FileText aria-hidden="true" className="h-3.5 w-3.5" />
            <span>{legal.terms_updated_label}</span>
          </span>
          <h1 className="sp-display-section text-[#0F0F17]">
            {legal.terms_title}
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-[#525266]">
            {legal.terms_intro}
          </p>
        </div>

        <div className="divide-y divide-[#DCD6CC] border-y border-[#DCD6CC]">
          {legal.terms_sections.map((sec, idx) => (
            <section
              key={`${sec.title}-${idx}`}
              className="grid gap-4 py-8 sm:grid-cols-12 sm:gap-8"
            >
              <div className="flex items-baseline gap-3 sm:col-span-4">
                <span className="font-mono text-lg font-black text-[var(--sp-primary)] tabular-nums">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <h2 className="text-lg font-black leading-snug text-[#0F0F17]">
                  {sec.title}
                </h2>
              </div>
              <div className="space-y-3 sm:col-span-8">
                {sec.highlight && (
                  <div className="rounded-l-2xl border-r-4 border-[var(--sp-primary)] bg-[#EDE7FF]/65 p-4 text-sm font-semibold leading-relaxed text-[#0F0F17]">
                    <span className="inline-flex items-center gap-1.5 font-extrabold text-[var(--sp-primary)]">
                      <ShieldCheck aria-hidden="true" className="h-4 w-4" />
                      הבהרה מחייבת:
                    </span>{' '}
                    {sec.highlight}
                  </div>
                )}
                <p className="whitespace-pre-line text-sm leading-relaxed text-[#525266] sm:text-base">
                  {sec.body}
                </p>
              </div>
            </section>
          ))}
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-5">
            <Link
              to="/privacy"
              className="inline-flex min-h-[44px] items-center text-sm font-extrabold text-[var(--sp-primary)] hover:underline"
            >
              מעבר למדיניות הפרטיות
            </Link>
            <Link
              to="/accessibility"
              className="inline-flex min-h-[44px] items-center text-sm font-extrabold text-[var(--sp-primary)] hover:underline"
            >
              הצהרת נגישות
            </Link>
          </div>
          <Link
            to="/register"
            className="sp-btn-dark inline-flex items-center px-6 py-3 text-sm"
          >
            להרשמה ל-Student Power
          </Link>
        </div>
      </main>
    </div>
  );
}

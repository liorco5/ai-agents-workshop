import { BrandLogo } from '../common/BrandLogo';

export function Footer() {
  return (
    <footer className="mt-16 border-t border-[#EAE6DF] bg-white">
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 py-8 text-sm text-slate-500 sm:flex-row sm:items-center sm:px-6 lg:px-8">
        <BrandLogo
          size="sm"
          subtitle="פלטפורמת ריכוז ביקוש והטבות סטודנטים • הבעת עניין אינה התחייבות לרכישה"
        />
        <p className="text-xs text-slate-400">
          Student Power • המכללה האקדמית תל אביב-יפו, אוניברסיטת תל אביב, אוניברסיטת בן-גוריון
        </p>
      </div>
    </footer>
  );
}

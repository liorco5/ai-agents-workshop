export function Footer() {
  return (
    <footer className="mt-16 border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 py-8 text-sm text-slate-500 sm:flex-row sm:items-center sm:px-6 lg:px-8">
        <div>
          <p className="font-bold text-[#0F213D]">Student Power — MVP 1</p>
          <p className="mt-0.5 text-xs text-slate-500">
            פלטפורמת ריכוז ביקוש סטודנטיאלי. הבעת עניין בקמפיין אינה התחייבות
            לרכישה.
          </p>
        </div>
        <p className="text-xs text-slate-400">
          נבנה עבור קהילת הסטודנטים • המכללה האקדמית תל אביב-יפו והסביבה
        </p>
      </div>
    </footer>
  );
}

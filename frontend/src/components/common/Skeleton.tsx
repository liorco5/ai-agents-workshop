import type { ReactNode } from 'react';

export function CardGridSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="h-64 animate-pulse rounded-3xl border border-[#EAE6DF] bg-white p-5"
        >
          <div className="h-28 rounded-2xl bg-[#F8F6F3]" />
          <div className="mt-4 h-4 w-3/4 rounded-lg bg-[#EAE6DF]" />
          <div className="mt-2 h-3 w-1/2 rounded-lg bg-[#F8F6F3]" />
        </div>
      ))}
    </div>
  );
}

export function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-2.5 rounded-3xl border border-[#EAE6DF] bg-white p-6">
      {Array.from({ length: rows }).map((_, idx) => (
        <div
          key={idx}
          className="h-11 animate-pulse rounded-xl bg-[#F8F6F3]"
        />
      ))}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="sp-card flex flex-col items-center justify-center px-6 py-12 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EDE7FF] text-[#6C3DFF]">
        {icon}
      </div>
      <h3 className="mt-4 text-base font-extrabold text-[#0F0F17]">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-slate-500">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

import type { ReactNode } from 'react';

export function CardGridSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="h-64 animate-pulse rounded-3xl border border-[#EAE6DF] bg-white/80 p-5"
        >
          <div className="h-28 rounded-2xl bg-[#EAE6DF]/60" />
          <div className="mt-4 h-4 w-3/4 rounded-lg bg-[#EAE6DF]" />
          <div className="mt-2 h-3 w-1/2 rounded-lg bg-[#EAE6DF]/60" />
        </div>
      ))}
    </div>
  );
}

export function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-2.5 border-y border-[#EAE6DF] py-5">
      {Array.from({ length: rows }).map((_, idx) => (
        <div
          key={idx}
          className="h-11 animate-pulse rounded-xl bg-white/80"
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
    <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-[#D6CFC5] bg-white/55 px-6 py-12 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#EDE7FF] text-[#5B2EE6]">
        {icon}
      </div>
      <h3 className="mt-4 text-base font-extrabold text-[#0F0F17]">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm leading-relaxed text-[#525266]">
        {description}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

import type { ReactNode } from "react";

export function ProgramCard({ title, description, color, icon, children }: {
  title: string;
  description?: string | null;
  color: string;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <article className="flex min-w-0 flex-col overflow-hidden rounded-[24px] border border-[#DCE7F5] bg-white shadow-[0_12px_32px_-22px_rgba(7,28,58,0.45)]">
      <div className={`relative isolate flex min-h-22 items-start gap-3 overflow-hidden bg-linear-to-br px-5 py-4 text-white ${color}`}>
        <span aria-hidden="true" className="absolute -right-10 -top-16 -z-10 size-44 rounded-full border-[24px] border-white/10" />
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-white/25 bg-white/15">
          {icon}
        </span>
        <div className="min-w-0">
          <h3 className="wrap-break-word text-lg font-bold leading-tight">{title}</h3>
          {description && (
            <p className="mt-1 line-clamp-2 wrap-break-word text-xs leading-relaxed text-white/85">{description}</p>
          )}
        </div>
      </div>
      {children}
    </article>
  );
}

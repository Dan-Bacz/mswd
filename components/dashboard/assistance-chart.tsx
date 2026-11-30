import Link from "next/link";
import type { CSSProperties } from "react";
import { ArrowUpRight, ChartBar } from "lucide-react";
import { categoryColors } from "./pie-chart";
import styles from "./assistance-chart.module.css";

export function AssistanceChart({ categories, href = "/officer/assistance", emptyMessage = "No categories assigned." }: {
  href?: string;
  emptyMessage?: string;
  categories: { id: string; name: string; count: number }[];
}) {
  const ranked = categories
    .map((category, index) => ({ ...category, color: categoryColors[index % categoryColors.length] }))
    .sort((first, second) => second.count - first.count);
  const total = ranked.reduce((sum, category) => sum + category.count, 0);
  const maxCount = ranked[0]?.count ?? 0;
  const scale = Math.max(1, maxCount);

  return (
    <section aria-labelledby="assistance-chart-title" className="relative isolate min-w-0 overflow-hidden rounded-[28px] border border-[#21476C] bg-[#0A2340] p-5 text-white shadow-[0_22px_40px_-28px_#0a2340] sm:p-6">
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_right,#1b5470_0%,transparent_60%)]" />
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-white/15 bg-white/10 text-[#9AF0D8]">
            <ChartBar className="size-5" aria-hidden="true" />
          </span>
          <h2 id="assistance-chart-title" className="text-lg font-bold">Assistance by category</h2>
        </div>
        <p className="rounded-xl border border-white/15 bg-white/10 px-3 py-1.5 text-xs text-[#C3DAEF]">
          <span className="mr-1 text-base font-extrabold tabular-nums text-white">{total.toLocaleString()}</span>
          records
        </p>
      </header>

      {ranked.length ? (
        <figure className="mt-5">
          <figcaption className="text-xs text-[#B7D1E8]">
            {total ? "Recorded assistance, highest to lowest" : "No assistance records yet"}
          </figcaption>
          <ol className="mt-3 space-y-1">
            {ranked.map(({ id, name, count, color }, index) => (
              <li key={id}>
                <Link
                  href={`${href}?categoryId=${encodeURIComponent(id)}`}
                  className="group -mx-2 block rounded-xl px-2 py-2.5 hover:bg-white/8 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#9AF0D8]"
                >
                  <div className="mb-2 flex items-baseline justify-between gap-3">
                    <span className="min-w-0 wrap-break-word text-sm font-semibold text-[#EDF6FF]">{name}</span>
                    <span className="flex shrink-0 items-center gap-2 text-sm font-bold tabular-nums">
                      <span className="sr-only">Assistance records </span>{count.toLocaleString()}
                      <ArrowUpRight className="size-3.5 text-[#A7D6EE] motion-safe:transition-transform motion-safe:group-hover:-translate-y-0.5 motion-safe:group-hover:translate-x-0.5" aria-hidden="true" />
                    </span>
                  </div>
                  <div className={styles.track} aria-hidden="true">
                    <div
                      className={styles.bar}
                      style={{
                        width: `${(count / scale) * 100}%`,
                        "--bar-color": color,
                        animationDelay: `${Math.min(index, 8) * 55}ms`,
                      } as CSSProperties}
                    />
                  </div>
                </Link>
              </li>
            ))}
          </ol>
          {maxCount > 0 && (
            <div aria-hidden="true" className="mt-2 flex justify-between border-t border-white/15 pt-2 text-xs tabular-nums text-[#B7D1E8]">
              <span>0</span>
              <span>{maxCount.toLocaleString()} records</span>
            </div>
          )}
        </figure>
      ) : (
        <p className="mt-6 text-sm text-[#B7D1E8]">{emptyMessage}</p>
      )}
    </section>
  );
}

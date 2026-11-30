import type { CSSProperties } from "react";
import styles from "./pie-chart.module.css";

export const categoryColors = ["#347EF2", "#15B5A4", "#996EEB", "#EFA744", "#E96897", "#2FB6DF", "#85AD46", "#DF775B"];
const depthLayers = Array.from({ length: 24 }, (_, index) => index + 1);
const percent = new Intl.NumberFormat("en-PH", { style: "percent", maximumFractionDigits: 1 });

export function PieChart({
  title,
  totalLabel,
  categories,
  emptyMessage = "No categories assigned.",
}: {
  title: string;
  totalLabel: string;
  emptyMessage?: string;
  categories: { id: string; name: string; count: number }[];
}) {
  const total = categories.reduce((sum, category) => sum + category.count, 0);
  const slices: (typeof categories[number] & { color: string; from: number; to: number })[] = [];
  let position = 0;
  for (const [index, category] of categories.entries()) {
    const start = position;
    position += category.count;
    slices.push({
      ...category,
      color: categoryColors[index % categoryColors.length],
      from: total ? (start / total) * 100 : 0,
      to: total ? (position / total) * 100 : 0,
    });
  }
  const visibleSlices = slices.filter((slice) => slice.count > 0);
  const stops = visibleSlices.map((slice) => `${slice.color} ${slice.from}% ${slice.to}%`);
  const background = visibleSlices.length > 1
    ? `conic-gradient(from -36deg, ${stops.join(", ")})`
    : visibleSlices[0]?.color ?? "#CBD9EA";

  return (
    <figure className="min-w-0 overflow-hidden rounded-[28px] border border-[#D3E4F1] bg-linear-to-b from-[#F0F7FE] to-white shadow-[0_18px_42px_-33px_#153d6b]">
      <figcaption className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3 px-5 pt-5 sm:px-6 sm:pt-6">
        <h2 className="text-lg font-bold text-[#0B1A3E]">{title}</h2>
        <div className="rounded-xl bg-[#EAF2FC] px-3 py-1.5 text-xs font-semibold text-[#36567B]">
          <span className="mr-1 text-base font-extrabold tabular-nums text-[#0B1A3E]">{total.toLocaleString()}</span>
          {totalLabel}
        </div>
      </figcaption>
      <div className={styles.stage} aria-hidden="true">
        <div className={styles.scene}>
          <div className={styles.shadow} />
          <div className={styles.pie} style={{ "--pie-fill": background } as CSSProperties}>
            {depthLayers.map((layer) => (
              <div key={layer} className={styles.wall} style={{ transform: `translateZ(-${layer}px)` }} />
            ))}
            <div className={styles.surface} />
          </div>
        </div>
      </div>
      {slices.length ? (
        <ul className="mx-5 mb-5 divide-y divide-[#E6EDF6] border-t border-[#DCE7F5] sm:mx-6 sm:mb-6">
          {slices.map((slice) => (
            <li key={slice.id} className="grid grid-cols-[minmax(0,1fr)_auto_3.6rem] items-center gap-3 py-2.5 text-sm">
              <span className="flex min-w-0 items-center gap-2.5 font-medium text-[#253F60]">
                <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: slice.color }} aria-hidden="true" />
                <span className="min-w-0 wrap-break-word">{slice.name}</span>
              </span>
              <span className="font-bold tabular-nums text-[#0B1A3E]">{slice.count.toLocaleString()}</span>
              <span className="text-right text-xs tabular-nums text-[#4D6482]">{percent.format(total ? slice.count / total : 0)}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="px-6 pb-6 text-sm text-[#4D6482]">{emptyMessage}</p>
      )}
    </figure>
  );
}

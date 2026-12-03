import { db } from "@/lib/db";
import { officerCategoryColor } from "@/lib/officer-category-colors";

export const categoryNameOrder = { name: "asc" } as const;

export const categoryAnalyticsSelect = {
  id: true,
  name: true,
  description: true,
  _count: { select: { beneficiaries: true } },
} as const;

type Category = {
  id: string;
  name: string;
  description: string | null;
  _count: { beneficiaries: number };
};

const officeDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Manila",
  year: "numeric",
  month: "numeric",
});
const monthLabel = new Intl.DateTimeFormat("en-PH", { month: "short", timeZone: "UTC" });

export async function getCategoryAnalytics(categories: Category[]) {
  const dateParts = officeDate.formatToParts(new Date());
  const year = Number(dateParts.find((part) => part.type === "year")?.value);
  const month = Number(dateParts.find((part) => part.type === "month")?.value) - 1;
  const months = Array.from({ length: 6 }, (_, index) => new Date(Date.UTC(year, month - 5 + index, 1)));
  const nextMonth = new Date(Date.UTC(year, month + 1, 1));

  return Promise.all(
    categories.map(async (category, index) => {
      const beneficiary = { categoryId: category.id };
      const [outcomes, visits, beneficiariesReached] = await Promise.all([
        db.beneficiaryAssistance.groupBy({
          by: ["outcome"],
          where: { beneficiary },
          _count: { _all: true },
        }),
        db.beneficiaryAssistance.groupBy({
          by: ["visitDate"],
          where: { beneficiary, visitDate: { gte: months[0], lt: nextMonth } },
          _count: { _all: true },
        }),
        db.beneficiary.count({
          where: { ...beneficiary, assistanceRecords: { some: { outcome: "PROVIDED" } } },
        }),
      ]);
      const monthlyCounts = new Map<string, number>();
      for (const visit of visits) {
        const key = visit.visitDate.toISOString().slice(0, 7);
        monthlyCounts.set(key, (monthlyCounts.get(key) ?? 0) + visit._count._all);
      }
      return {
        ...category,
        colors: officerCategoryColor(index),
        beneficiariesReached,
        assistanceTotal: outcomes.reduce((total, row) => total + row._count._all, 0),
        outcomeCounts: new Map(outcomes.map((row) => [row.outcome, row._count._all])),
        activity: months.map((date) => ({
          key: date.toISOString().slice(0, 7),
          label: monthLabel.format(date),
          count: monthlyCounts.get(date.toISOString().slice(0, 7)) ?? 0,
        })),
      };
    }),
  );
}

export type CategoryAnalytics = Awaited<ReturnType<typeof getCategoryAnalytics>>[number];

export const categorySortOptions = [
  { id: "category", label: "Category A–Z" },
  { id: "category-desc", label: "Category Z–A" },
  { id: "beneficiaries", label: "Most beneficiaries" },
  { id: "assistance", label: "Most assistance records" },
] as const;

export function sortCategoryAnalytics(categories: CategoryAnalytics[], sort: (typeof categorySortOptions)[number]["id"]) {
  switch (sort) {
    case "category-desc":
      return [...categories].reverse();
    case "beneficiaries":
      return [...categories].sort((first, second) => second._count.beneficiaries - first._count.beneficiaries);
    case "assistance":
      return [...categories].sort((first, second) => second.assistanceTotal - first.assistanceTotal);
    default:
      return categories;
  }
}

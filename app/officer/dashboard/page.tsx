import { requireRole } from "@/lib/auth/permissions";
import { db } from "@/lib/db";
import { AssistanceChart } from "@/components/dashboard/assistance-chart";
import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import { DashboardActivity } from "@/components/dashboard/dashboard-activity";
import { PieChart } from "@/components/dashboard/pie-chart";

export const dynamic = "force-dynamic";

const activityLimit = 6;
export default async function OfficerDashboardPage() {
  const user = await requireRole("OFFICER");
  const categoryScope = { in: user.categoryIds };

  const [categories, registrations, assistance, notifications] = await Promise.all([
    db.category.findMany({
      where: { id: categoryScope },
      orderBy: [{ name: "asc" }, { id: "asc" }],
      select: { id: true, name: true, _count: { select: { beneficiaries: true } } },
    }),
    db.beneficiary.findMany({
      where: { categoryId: categoryScope },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: activityLimit,
      select: {
        id: true, beneficiaryNumber: true, createdAt: true,
        category: { select: { name: true } },
      },
    }),
    db.beneficiaryAssistance.findMany({
      where: { beneficiary: { categoryId: categoryScope } },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: activityLimit,
      select: {
        id: true, referenceNumber: true, createdAt: true,
        beneficiary: { select: { category: { select: { id: true, name: true } } } },
      },
    }),
    db.notification.findMany({
      where: { userId: user.id },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: activityLimit,
      select: { id: true, title: true, createdAt: true },
    }),
  ]);

  const beneficiaryData = categories.map(({ id, name, _count }) => ({ id, name, count: _count.beneficiaries }));
  const assistanceData = await Promise.all(categories.map(async ({ id, name }) => ({
    id,
    name,
    count: await db.beneficiaryAssistance.count({ where: { beneficiary: { categoryId: id } } }),
  })));

  const events = [
    ...registrations.map((entry) => ({
      key: `beneficiary-${entry.id}`,
      kind: "beneficiary" as const,
      title: "Beneficiary registered",
      detail: `${entry.category.name} · ${entry.beneficiaryNumber}`,
      href: `/officer/beneficiaries/${encodeURIComponent(entry.id)}`,
      date: entry.createdAt,
    })),
    ...assistance.map((entry) => ({
      key: `assistance-${entry.id}`,
      kind: "assistance" as const,
      title: "Assistance recorded",
      detail: `${entry.beneficiary.category.name} · ${entry.referenceNumber}`,
      href: `/officer/assistance?categoryId=${encodeURIComponent(entry.beneficiary.category.id)}`,
      date: entry.createdAt,
    })),
    ...notifications.map((entry) => ({
      key: `notification-${entry.id}`,
      kind: "notification" as const,
      title: entry.title,
      detail: "Notification",
      href: "/officer/notifications",
      date: entry.createdAt,
    })),
  ].sort((first, second) => second.date.getTime() - first.date.getTime()).slice(0, activityLimit);

  return (
    <div className="space-y-6">
      <DashboardHeader title="Officer dashboard" name={user.name} initialTime={new Date().toISOString()} href="/officer/select-category" action="My assigned categories" />

      <section aria-label="Category overview" className="grid items-start gap-5 xl:grid-cols-2">
        <PieChart title="Beneficiaries by category" totalLabel="beneficiaries" categories={beneficiaryData} />
        <AssistanceChart categories={assistanceData} />
      </section>

      <DashboardActivity events={events} />
    </div>
  );
}

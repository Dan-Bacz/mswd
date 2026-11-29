import Link from "next/link";
import { notFound } from "next/navigation";
import { AssistanceManagement } from "@/components/assistance/assistance-management";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth/permissions";

export const dynamic = "force-dynamic";

export default async function OfficerAssistancePage({
  searchParams,
}: {
  searchParams: Promise<{ categoryId?: string | string[] }>;
}) {
  const user = await requireRole("OFFICER");
  const { categoryId } = await searchParams;
  if (categoryId !== undefined && (typeof categoryId !== "string" || !user.categoryIds.includes(categoryId))) notFound();

  const scope = { categoryId: categoryId ?? { in: user.categoryIds } };
  const [beneficiaries, records, category] = await Promise.all([
    db.beneficiary.findMany({
      where: scope,
      include: { category: true },
      orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
    }),
    db.beneficiaryAssistance.findMany({
      where: { beneficiary: scope },
      include: {
        beneficiary: { include: { category: true } },
        providedBy: { select: { name: true } },
      },
      orderBy: [{ visitDate: "desc" }, { createdAt: "desc" }],
    }),
    categoryId ? db.category.findUnique({ where: { id: categoryId }, select: { name: true } }) : null,
  ]);
  if (categoryId && !category) notFound();

  return (
    <div className="space-y-4">
      {category && (
        <Link href="/officer/select-category" className="inline-flex text-sm font-semibold text-[#0B4599] hover:underline">
          Back to my assigned categories
        </Link>
      )}
      <AssistanceManagement
        key={categoryId}
        beneficiaries={beneficiaries}
        records={records}
        officers={[]}
        isAdmin={false}
        subtitle={category ? `Assistance records for ${category.name}` : "Record and manage in-person assistance requested by beneficiaries in your assigned categories."}
        newRecordHref={categoryId ? `/officer/assistance/new?categoryId=${encodeURIComponent(categoryId)}` : undefined}
      />
    </div>
  );
}

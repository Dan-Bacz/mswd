import Link from "next/link";
import { notFound } from "next/navigation";
import { AssistanceManagement } from "@/components/assistance/assistance-management";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth/permissions";

export const dynamic = "force-dynamic";

export default async function OfficerAssistancePage({
  searchParams,
}: {
  searchParams: Promise<{ categoryId?: string | string[]; view?: string | string[] }>;
}) {
  const user = await requireRole("OFFICER");
  const { categoryId, view } = await searchParams;
  if (categoryId !== undefined && (typeof categoryId !== "string" || !user.categoryIds.includes(categoryId))) notFound();

  const categoryScope = { categoryId: categoryId ?? { in: user.categoryIds } };
  const beneficiaryScope = { ...categoryScope, status: "ACTIVE" as const };
  const [beneficiaries, records, categories] = await Promise.all([
    db.beneficiary.findMany({
      where: beneficiaryScope,
      include: { category: true },
      orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
    }),
    db.beneficiaryAssistance.findMany({
      where: { beneficiary: beneficiaryScope },
      include: {
        beneficiary: { include: { category: true } },
        providedBy: { select: { name: true } },
        caseDocuments: { select: { id: true, documentKey: true, originalName: true }, orderBy: { uploadedAt: "asc" } },
      },
      orderBy: [{ visitDate: "desc" }, { createdAt: "desc" }],
    }),
    db.category.findMany({
      where: { id: categoryScope.categoryId },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
  ]);
  const category = categoryId ? categories[0] : undefined;
  if (categoryId && !category) notFound();

  return (
    <div className="space-y-4">
      {category && (
        <Link href="/officer/select-category" className="inline-flex text-sm font-semibold text-[#0B4599] hover:underline">
          Back to my assigned categories
        </Link>
      )}
      <AssistanceManagement
        key={`${categoryId ?? ""}:${view === "pending" ? "pending" : "all"}`}
        beneficiaries={beneficiaries}
        records={records.map((record) => ({ ...record, financialAmount: record.financialAmount?.toString() ?? null }))}
        isAdmin={false}
        initialPendingFilter={view === "pending"}
        categoryOptions={category ? undefined : categories}
        subtitle={category ? `Assistance records for ${category.name}` : "Record and manage in-person assistance requested by beneficiaries in your assigned categories."}
        newRecordHref={categoryId ? `/officer/assistance/new?categoryId=${encodeURIComponent(categoryId)}` : undefined}
      />
    </div>
  );
}

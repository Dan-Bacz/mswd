import { BeneficiaryRegistry } from "@/components/admin/beneficiary-registry";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth/permissions";

export const dynamic = "force-dynamic";

export default async function OfficerBeneficiariesPage({
  searchParams,
}: {
  searchParams: Promise<{ categoryId?: string | string[]; q?: string | string[]; status?: string | string[] }>;
}) {
  const params = await searchParams;
  const initialSearch = typeof params.q === "string" ? params.q : "";
  const requestedCategoryId = params.categoryId;
  const statusFilter = params.status === "pending" ? "pending" : params.status === "closed" ? "closed" : "active";
  const user = await requireRole("OFFICER");

  const categories = await db.category.findMany({
    where: { id: { in: user.categoryIds } },
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });
  const selectedCategory = categories.find((category) => category.id === requestedCategoryId);
  if (requestedCategoryId !== undefined && !selectedCategory) notFound();
  const scope = selectedCategory
    ? { categoryId: selectedCategory.id }
    : { categoryId: { in: user.categoryIds } };

  const [beneficiaries, activeCount, pendingCount, closedCount] = await Promise.all([
    db.beneficiary.findMany({
      where: {
        ...scope,
        status: statusFilter === "pending" ? "PENDING_APPROVAL" : statusFilter === "closed" ? { in: ["INACTIVE", "ARCHIVED"] as const } : ("ACTIVE" as const),
      },
      include: { category: true },
      orderBy: { registrationDate: "desc" },
      take: selectedCategory ? undefined : 25,
    }),
    db.beneficiary.count({ where: { ...scope, status: "ACTIVE" } }),
    db.beneficiary.count({ where: { ...scope, status: "PENDING_APPROVAL" } }),
    db.beneficiary.count({ where: { ...scope, status: { in: ["INACTIVE", "ARCHIVED"] } } }),
  ]);

  return (
    <div className="space-y-4">
      {selectedCategory && (
        <Link href="/officer/select-category" className="inline-flex items-center gap-2 rounded-lg border border-[#D4E3F0] bg-white px-3 py-2 text-sm font-semibold text-[#0B4599] hover:bg-[#ECF5FF]">
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to my assigned categories
        </Link>
      )}
      <BeneficiaryRegistry
        categories={categories}
        filterCategories={selectedCategory ? [] : categories}
        officers={[]}
        beneficiaries={beneficiaries.map((beneficiary) => ({
          id: beneficiary.id,
          beneficiaryNumber: beneficiary.beneficiaryNumber,
          fullName: `${beneficiary.firstName} ${beneficiary.lastName}`,
          categoryId: beneficiary.category.id,
          categoryName: beneficiary.category.name,
          barangay: beneficiary.barangay,
          officerName: user.name,
          status: beneficiary.status,
          reviewNote: beneficiary.reviewNote,
        }))}
        selectedCategoryId={selectedCategory?.id}
        statusFilter={statusFilter}
        activeCount={activeCount}
        pendingCount={pendingCount}
        closedCount={closedCount}
        officerMode
        initialSearch={initialSearch}
      />
    </div>
  );
}

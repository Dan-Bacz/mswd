import { BeneficiaryRegistry } from "@/components/admin/beneficiary-registry";
import { db } from "@/lib/db";
import { shouldShowBeneficiaryCategory } from "@/lib/utils";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function BeneficiariesPage({
  searchParams,
}: {
  searchParams?:
    | Promise<{ category?: string; categoryId?: string; q?: string; status?: string }>
    | { category?: string; categoryId?: string; q?: string; status?: string };
}) {
  const params = await Promise.resolve(searchParams ?? {});
  const requestedCategory = typeof params.category === "string" ? params.category : undefined;
  const requestedCategoryId = typeof params.categoryId === "string" ? params.categoryId : undefined;
  const initialSearch = typeof params.q === "string" ? params.q : "";
  if (params.status === "closed") redirect("/admin/beneficiaries");
  const statusFilter = params.status === "pending" ? "pending" : params.status === "closed" ? "closed" : "active";

  const [categories, officers] = await Promise.all([
    db.category.findMany({ orderBy: { name: "asc" } }),
    db.user.findMany({
      where: { role: { name: "OFFICER" } },
      orderBy: { name: "asc" },
      select: { id: true, name: true, userCategories: { select: { categoryId: true } } },
    }),
  ]);
  const filterCategories = categories.filter((category) => shouldShowBeneficiaryCategory(category.name));
  const activeCategories = filterCategories.map(({ id, name }) => ({ id, name }));
  const selectedCategory =
    filterCategories.find((category) => category.id === requestedCategoryId) ??
    filterCategories.find((category) => category.name === requestedCategory);
  const categoryScope = selectedCategory ? { categoryId: selectedCategory.id } : {};
  const [beneficiaries, activeCount, pendingCount, closedCount] = await Promise.all([
    db.beneficiary.findMany({
      where: { ...categoryScope, status: statusFilter === "pending" ? "PENDING_APPROVAL" : statusFilter === "closed" ? { in: ["INACTIVE", "ARCHIVED"] as const } : "ACTIVE" as const },
      include: { category: { select: { id: true, name: true } }, assignedOfficer: { select: { name: true } } },
      orderBy: { registrationDate: "desc" },
    }),
    db.beneficiary.count({ where: { ...categoryScope, status: "ACTIVE" } }),
    db.beneficiary.count({ where: { ...categoryScope, status: "PENDING_APPROVAL" } }),
    db.beneficiary.count({ where: { ...categoryScope, status: { in: ["INACTIVE", "ARCHIVED"] } } }),
  ]);

  return (
    <BeneficiaryRegistry
      categories={activeCategories}
      filterCategories={filterCategories.map(({ id, name }) => ({ id, name }))}
      officers={officers.map((officer) => ({
        id: officer.id,
        name: officer.name,
        categoryIds: officer.userCategories.map((assignment) => assignment.categoryId),
      }))}
      beneficiaries={beneficiaries.map((beneficiary) => ({
        id: beneficiary.id,
        beneficiaryNumber: beneficiary.beneficiaryNumber,
        fullName: `${beneficiary.firstName} ${beneficiary.lastName}`,
        categoryId: beneficiary.category.id,
        categoryName: beneficiary.category.name,
        barangay: beneficiary.barangay,
        officerName: beneficiary.assignedOfficer?.name ?? null,
        status: beneficiary.status,
        reviewNote: beneficiary.reviewNote,
      }))}
      selectedCategoryId={selectedCategory?.id}
      statusFilter={statusFilter}
      activeCount={activeCount}
      pendingCount={pendingCount}
      closedCount={closedCount}
      initialSearch={initialSearch}
    />
  );
}

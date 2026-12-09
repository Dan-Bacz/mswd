import { notFound } from "next/navigation";
import { GeneralIntakePageForm } from "@/components/beneficiaries/general-intake-page-form";
import { BeneficiaryRegistrationWizard } from "@/components/beneficiaries/beneficiary-registration-wizard";
import { requireOfficerCategory, requireRole } from "@/lib/auth/permissions";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function NewGeneralIntakeBeneficiaryPage({ searchParams }: { searchParams?: Promise<{ categoryId?: string }> | { categoryId?: string } }) {
  const user = await requireRole("OFFICER");
  const params = await Promise.resolve(searchParams ?? {});
  const categoryId = await requireOfficerCategory(user, typeof params.categoryId === "string" ? params.categoryId : null);
  const category = await db.category.findUnique({ where: { id: categoryId }, select: { id: true, name: true } });
  const categoryName = category?.name.toLowerCase() ?? "";
  if (!category || categoryName.includes("solo parent") || categoryName.includes("vawc") || (categoryName.includes("special protection") && !categoryName.includes("children in need of special protection"))) notFound();
  return <BeneficiaryRegistrationWizard category={category} backHref={`/officer/beneficiaries?categoryId=${category.id}`} />;
}

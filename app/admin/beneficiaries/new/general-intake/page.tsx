import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth/permissions";

export const dynamic = "force-dynamic";

export default async function AdminGeneralIntakeRedirect() {
  await requireAdmin();
  redirect("/admin/beneficiaries");
}

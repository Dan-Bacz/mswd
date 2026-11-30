import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, UserRound } from "lucide-react";
import { db } from "@/lib/db";
import { setCategoryOfficersAction } from "@/app/actions/auth";
import { isPwdCategory } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminCategoryDetailsPage({
  params,
}: {
  params: Promise<{ categoryId: string }>;
}) {
  const { categoryId } = await params;
  const category = await db.category.findUnique({
    where: { id: categoryId },
    select: { id: true, name: true, description: true },
  });

  if (!category || isPwdCategory(category.name)) {
    notFound();
  }

  const [officers, assignedOfficers] = await Promise.all([
    db.user.findMany({
      where: { role: { name: "OFFICER" }, status: { not: "PENDING_APPROVAL" } },
      orderBy: { name: "asc" },
      select: { id: true, name: true, email: true },
    }),
    db.user.findMany({
      where: { role: { name: "OFFICER" }, userCategories: { some: { categoryId } } },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
  ]);

  const assignedOfficerIds = new Set(assignedOfficers.map((officer) => officer.id));

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/admin/categories"
          className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-sky-700 hover:text-sky-800"
        >
          <ArrowLeft className="h-4 w-4" /> Back to categories
        </Link>
        <header className="rounded-[28px] bg-linear-to-br from-[#071C3A] via-[#103B70] to-[#1763AB] px-6 py-8 text-white shadow-lg sm:px-8">
          <h1 className="text-3xl font-bold tracking-tight">{category.name}</h1>
          <p className="mt-2 max-w-3xl whitespace-pre-wrap wrap-break-word text-sm leading-relaxed text-blue-100">
            {category.description?.trim() || "No description has been added for this category."}
          </p>
        </header>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center gap-3">
          <UserRound className="h-5 w-5 text-sky-700" />
          <h2 className="text-xl font-semibold text-slate-900">Officer assignments</h2>
        </div>
        <form action={setCategoryOfficersAction} className="space-y-4">
          <input type="hidden" name="categoryId" value={category.id} />
          <fieldset className="space-y-2">
            <legend className="mb-2 block text-sm font-medium text-slate-700">
              Select the officers who should have access to this category
            </legend>
            {officers.length > 0 ? (
              officers.map((officer) => (
                <label
                  key={officer.id}
                  className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 transition hover:border-sky-300 hover:bg-sky-50"
                >
                  <input
                    type="checkbox"
                    name="officerIds"
                    value={officer.id}
                    defaultChecked={assignedOfficerIds.has(officer.id)}
                    className="mt-1 h-4 w-4 rounded border-slate-300 text-sky-700 focus:ring-sky-600"
                  />
                  <span className="flex-1">
                    <span className="block text-sm font-medium text-slate-800">{officer.name}</span>
                    <span className="mt-0.5 block text-xs text-slate-500">{officer.email}</span>
                  </span>
                </label>
              ))
            ) : (
              <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-3 py-4 text-sm text-slate-500">
                No approved officers are available for assignment.
              </p>
            )}
          </fieldset>
          <button
            type="submit"
            className="w-full rounded-xl bg-sky-700 px-4 py-3 font-semibold text-white hover:bg-sky-800"
          >
            Save officer assignments
          </button>
        </form>
        {assignedOfficers.length > 0 && (
          <ul aria-label="Currently assigned officers" className="mt-5 space-y-2 border-t border-slate-200 pt-4">
            {assignedOfficers.map((officer) => (
              <li key={officer.id} className="flex items-center justify-between gap-3">
                <span className="text-sm text-slate-700">{officer.name}</span>
                <Link
                  href={`/admin/officers/${officer.id}`}
                  className="text-xs font-medium text-sky-700 hover:text-sky-800"
                >
                  View officer
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

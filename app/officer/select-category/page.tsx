import Link from "next/link";
import { requireRole } from "@/lib/auth/permissions";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function OfficerSelectCategoryPage() {
  const user = await requireRole("OFFICER");
  const categories = await db.category.findMany({
    where: { id: { in: user.categoryIds } },
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });

  return (
    <section className="space-y-5">
      <h1 className="text-3xl font-bold text-[#0B1A3E]">My assigned categories</h1>
      <div className="overflow-hidden rounded-xl border border-[#DCE3EE] bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#F4F7FB] text-[#405B80]">
            <tr>
              <th scope="col" className="px-4 py-3 font-semibold">Category</th>
              <th scope="col" className="px-4 py-3 font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E8EDF4]">
            {categories.map((category) => {
              const categoryQuery = `categoryId=${encodeURIComponent(category.id)}`;
              const href = `/officer/beneficiaries?${categoryQuery}`;
              return (
                <tr key={category.id} className="hover:bg-[#FAFBFD]">
                  <th scope="row" className="px-4 py-3 font-semibold text-[#0B4599]">
                    <Link href={href} className="hover:underline">{category.name}</Link>
                  </th>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-2">
                      <Link href={href} className="inline-flex rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-xs font-semibold text-sky-700 hover:bg-sky-100">
                        View beneficiaries
                      </Link>
                      <Link href={`/officer/assistance?${categoryQuery}`} className="inline-flex rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-xs font-semibold text-sky-700 hover:bg-sky-100">
                        Assistance records
                      </Link>
                    </div>
                  </td>
                </tr>
              );
            })}
            {categories.length === 0 && (
              <tr>
                <td colSpan={2} className="px-4 py-8 text-center text-[#405B80]">No categories assigned.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

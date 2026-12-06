import { OfficerProfileForm } from "@/components/officer/officer-profile-form";
import { OfficerAccountSettingsForm } from "@/components/officer/officer-account-settings-form";
import { OfficerProfileTabs } from "@/components/officer/officer-profile-tabs";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth/permissions";
import Image from "next/image";
import { ChevronDown, FolderTree, IdCard, KeyRound, ShieldCheck, UserRound } from "lucide-react";
import { officerCategoryColor } from "@/lib/officer-category-colors";

export const dynamic = "force-dynamic";

export default async function OfficerProfilePage() {
  const user = await requireRole("OFFICER");
  const account = await db.user.findUniqueOrThrow({
    where: { id: user.id },
    select: {
      firstName: true, middleName: true, lastName: true,
      email: true, employeeId: true,
      profile: { select: { photoContent: true } },
      staffIdDocument: { select: { frontContent: true, backContent: true, content: true } },
    },
  });

  const { profile, staffIdDocument, ...identity } = account;
  const assignedCategories = await db.category.findMany({
    where: { id: { in: user.categoryIds } },
    orderBy: { name: "asc" },
    select: { id: true, name: true, description: true },
  });
  const idSides = [
    { side: "front", available: Boolean(staffIdDocument?.frontContent || staffIdDocument?.content) },
    { side: "back", available: Boolean(staffIdDocument?.backContent) },
  ].filter(({ available }) => available);

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-10">
      <header className="relative isolate overflow-hidden rounded-[28px] border border-[#173F6B] bg-linear-to-br from-[#071C3A] via-[#0D3765] to-[#1E6097] px-5 py-7 text-white shadow-[0_22px_45px_-25px_rgba(7,28,58,0.75)] sm:px-8 sm:py-8">
        <span aria-hidden="true" className="pointer-events-none absolute -right-12 -top-28 -z-10 size-72 rounded-full border-[36px] border-white/10" />
        <span aria-hidden="true" className="pointer-events-none absolute bottom-0 left-1/3 -z-10 h-24 w-56 rounded-full bg-[#FFD21F]/10 blur-3xl" />
        <div className="flex min-w-0 items-center gap-3 sm:gap-4">
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl border border-white/25 bg-white/15 text-[#FFD86B] shadow-inner sm:size-14"><UserRound className="size-6 sm:size-7" aria-hidden="true" /></span>
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#FFD86B]">Officer account</p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-4xl">My profile</h1>
            <p className="mt-2 wrap-anywhere text-sm text-[#D8EBFF]">Review your official registration and account details.</p>
          </div>
        </div>
        <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-white/15 pt-4 text-xs text-blue-100 sm:ml-[4.5rem] sm:mt-0 sm:border-t-0 sm:pt-0">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/25 bg-emerald-300/15 px-3 py-1.5 font-semibold text-emerald-100"><span className="size-1.5 rounded-full bg-emerald-300" />Active account</span>
          <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1.5">{user.name}</span>
        </div>
      </header>

      <OfficerProfileTabs
        profileInfo={
          <div className="space-y-6">
            <OfficerProfileForm
              profile={{
                ...identity,
              }}
              hasPhoto={Boolean(profile?.photoContent)}
            />
            <section aria-labelledby="staff-id-heading" className="overflow-hidden rounded-2xl border border-[#C9D9EA] bg-white shadow-[0_16px_35px_-28px_rgba(11,69,153,0.65)]">
              <header className="flex items-start gap-3 border-b border-[#EADFB8] bg-linear-to-r from-[#FFF9E8] to-[#F8FBFF] px-4 py-5 sm:px-6">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#FFF0BF] text-[#9A6B00]"><IdCard className="size-5" aria-hidden="true" /></span>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#9A6B00]">Identity verification</p>
                  <h2 id="staff-id-heading" className="mt-1 font-bold text-[#102A4C]">My National ID</h2>
                  <p className="mt-1 flex items-start gap-1.5 text-xs text-[#405B80]"><ShieldCheck className="mt-px size-3.5 shrink-0" aria-hidden="true" />Visible to you and authorized administrators.</p>
                </div>
              </header>
              {idSides.length ? (
                <details className="group">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 text-sm font-semibold text-[#0B4599] hover:bg-[#F8FBFE] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#0B4599] sm:px-5 [&::-webkit-details-marker]:hidden">
                    View saved ID images<ChevronDown className="size-4 shrink-0 group-open:rotate-180" aria-hidden="true" />
                  </summary>
                  <div className="grid gap-3 border-t border-[#D7E6F4] p-4 sm:grid-cols-2 sm:p-5">
                    {idSides.map(({ side }) => (
                      <figure key={side} className="overflow-hidden rounded-xl border border-[#D7E6F4] bg-[#F8FBFE]">
                        <figcaption className="border-b border-[#D7E6F4] px-3 py-2 text-xs font-semibold capitalize text-[#405B80]">{side} of ID</figcaption>
                        <Image src={`/api/profile/id?side=${side}`} alt={`National ID ${side}`} width={640} height={400} unoptimized className="h-auto max-h-72 w-full object-contain p-2" />
                      </figure>
                    ))}
                  </div>
                </details>
              ) : <p className="px-4 py-4 text-sm text-[#405B80] sm:px-5">No ID images are on file.</p>}
            </section>
          </div>
        }
        accountSettings={
          <section aria-labelledby="account-settings-heading" className="overflow-hidden rounded-2xl border border-[#C9D9EA] bg-white shadow-[0_16px_35px_-28px_rgba(11,69,153,0.65)]">

        <header className="flex items-start gap-3 border-b border-[#D7E6F4] bg-linear-to-r from-[#F3EEFF] via-[#F8F6FF] to-[#F8FBFF] px-4 py-5 sm:px-6">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#EAE0FF] text-[#6D3E9D]"><KeyRound className="size-5" aria-hidden="true" /></span>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#6D3E9D]">Security</p>
            <h2 id="account-settings-heading" className="mt-1 font-bold text-[#102A4C]">Account settings</h2>
            <p className="mt-1 text-xs text-[#405B80]">Update your sign-in email or create a new password.</p>
          </div>
        </header>
        <div className="p-4 sm:p-6">
          <OfficerAccountSettingsForm email={identity.email} />
        </div>
      </section>
        }
        assignedCategories={
      <section aria-labelledby="assigned-categories-heading" className="overflow-hidden rounded-2xl border border-[#C9D9EA] bg-white shadow-[0_16px_35px_-28px_rgba(11,69,153,0.65)]">
        <header className="flex items-start gap-3 border-b border-[#D7E6F4] bg-linear-to-r from-[#EEF6FF] via-[#F2FBFA] to-[#F8FBFF] px-4 py-5 sm:px-6">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#DDF4EB] text-[#116454]"><FolderTree className="size-5" aria-hidden="true" /></span>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#116454]">Work assignment</p>
            <h2 id="assigned-categories-heading" className="mt-1 font-bold text-[#102A4C]">Assigned categories</h2>
            <p className="mt-1 text-xs text-[#405B80]">MSWD program categories currently assigned to your account.</p>
          </div>
          <span className="ml-auto shrink-0 rounded-full bg-[#EAF8F3] px-3 py-1.5 text-xs font-bold tabular-nums text-[#116454]">{assignedCategories.length} {assignedCategories.length === 1 ? "category" : "categories"}</span>
        </header>
        {assignedCategories.length ? (
          <ul className="grid gap-3 p-4 sm:grid-cols-2 sm:p-6">
            {assignedCategories.map((category, index) => {
              const colors = officerCategoryColor(index);
              return (
                <li key={category.id} className="flex min-w-0 items-center gap-3 rounded-2xl border border-[#DCE8F5] bg-[#FBFDFF] p-3.5 transition hover:border-[#B7D0E8] hover:shadow-sm">
                  <span className={`grid size-11 shrink-0 place-items-center rounded-xl bg-linear-to-br text-white shadow-sm ${colors.header}`}><FolderTree className="size-5" aria-hidden="true" /></span>
                  <div className="min-w-0">
                    <p className="wrap-break-word text-sm font-bold text-[#102A4C]">{category.name}</p>
                    <p className="mt-1 line-clamp-2 text-xs leading-5 text-[#6480A9]">{category.description?.trim() || "Assigned MSWD program category"}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : <p className="px-4 py-6 text-sm text-[#405B80] sm:px-6">No program categories are assigned to your account yet.</p>}
      </section>
        }
      />
    </div>
  );
}

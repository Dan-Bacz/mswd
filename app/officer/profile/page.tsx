import { OfficerProfileForm } from "@/components/officer/officer-profile-form";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth/permissions";
import Image from "next/image";
import { ChevronDown, IdCard, ShieldCheck, UserRound } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function OfficerProfilePage() {
  const user = await requireRole("OFFICER");
  const account = await db.user.findUniqueOrThrow({
    where: { id: user.id },
    select: {
      firstName: true, middleName: true, lastName: true,
      email: true, employeeId: true,
      profile: { select: { contactNumber: true, address: true, barangay: true, municipality: true, province: true, photoContent: true } },
      staffIdDocument: { select: { frontContent: true, backContent: true, content: true } },
    },
  });

  const { profile, staffIdDocument, ...identity } = account;
  const idSides = [
    { side: "front", available: Boolean(staffIdDocument?.frontContent || staffIdDocument?.content) },
    { side: "back", available: Boolean(staffIdDocument?.backContent) },
  ].filter(({ available }) => available);

  return (
    <div className="mx-auto max-w-5xl space-y-5 pb-8">
      <header className="relative isolate overflow-hidden rounded-[28px] bg-linear-to-br from-[#081F40] via-[#123F72] to-[#216BA3] px-5 py-6 text-white shadow-[0_18px_36px_-22px_#102d4d] sm:px-7">
        <span aria-hidden="true" className="pointer-events-none absolute -right-12 -top-28 -z-10 size-72 rounded-full border-[36px] border-white/10" />
        <div className="flex items-center gap-3 sm:gap-4">
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl border border-white/25 bg-white/15 text-[#F5CF75]"><UserRound className="size-6" aria-hidden="true" /></span>
          <div className="min-w-0">
            <h1 className="text-2xl font-bold tracking-tight sm:text-4xl">My profile</h1>
            <p className="mt-1 wrap-anywhere text-sm text-[#D8EBFF]">{user.name}</p>
          </div>
        </div>
      </header>

      <OfficerProfileForm
        profile={{
          ...identity,
          contactNumber: profile?.contactNumber ?? null,
          address: profile?.address ?? null,
          barangay: profile?.barangay ?? null,
          municipality: profile?.municipality ?? null,
          province: profile?.province ?? null,
        }}
        hasPhoto={Boolean(profile?.photoContent)}
      />

      <section aria-labelledby="staff-id-heading" className="overflow-hidden rounded-2xl border border-[#D7E6F4] bg-white shadow-sm">
        <header className="flex items-start gap-3 border-b border-[#D7E6F4] bg-[#F1F7FE] px-4 py-4 sm:px-5">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#DFEDFD] text-[#0B4599]"><IdCard className="size-5" aria-hidden="true" /></span>
          <div>
            <h2 id="staff-id-heading" className="font-bold text-[#102A4C]">My National ID</h2>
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
  );
}

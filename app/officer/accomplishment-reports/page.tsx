import { requireRole } from "@/lib/auth/permissions";
import { db } from "@/lib/db";
import { OfficerAccomplishmentReports } from "./officer-accomplishment-reports";

export const dynamic = "force-dynamic";

export default async function OfficerAccomplishmentReportsPage() {
  const user = await requireRole("OFFICER");
  const [beneficiaries, assistance] = await Promise.all([
    db.beneficiary.findMany({
      where: { createdById: user.id },
      orderBy: { registrationDate: "desc" },
      select: {
        beneficiaryNumber: true,
        firstName: true,
        middleName: true,
        lastName: true,
        suffix: true,
        registrationDate: true,
        barangay: true,
        category: { select: { name: true } },
      },
    }),
    db.beneficiaryAssistance.findMany({
      where: { providedById: user.id, outcome: "PROVIDED" },
      orderBy: [{ providedAt: "desc" }, { visitDate: "desc" }, { createdAt: "desc" }],
      select: {
        referenceNumber: true,
        type: true,
        otherType: true,
        visitDate: true,
        providedAt: true,
        financialAmount: true,
        beneficiary: {
          select: {
            firstName: true,
            middleName: true,
            lastName: true,
            suffix: true,
            category: { select: { name: true } },
          },
        },
      },
    }),
  ]);

  return (
    <OfficerAccomplishmentReports
      officerName={user.name}
      beneficiaries={beneficiaries.map((beneficiary) => ({
        beneficiaryNumber: beneficiary.beneficiaryNumber,
        fullName: [beneficiary.firstName, beneficiary.middleName, beneficiary.lastName, beneficiary.suffix].filter(Boolean).join(" "),
        registrationDate: beneficiary.registrationDate.toISOString(),
        barangay: beneficiary.barangay ?? "",
        categoryName: beneficiary.category.name,
      }))}
      assistance={assistance.map((record) => ({
        referenceNumber: record.referenceNumber,
        type: record.type,
        otherType: record.otherType ?? "",
        visitDate: record.visitDate.toISOString().slice(0, 10),
        providedAt: record.providedAt?.toISOString().slice(0, 10) ?? "",
        financialAmount: record.financialAmount === null ? null : Number(record.financialAmount),
        beneficiaryName: [record.beneficiary.firstName, record.beneficiary.middleName, record.beneficiary.lastName, record.beneficiary.suffix].filter(Boolean).join(" "),
        categoryName: record.beneficiary.category.name,
      }))}
      generatedAt={new Intl.DateTimeFormat("en-PH", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Manila" }).format(new Date())}
    />
  );
}

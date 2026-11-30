import { notFound } from "next/navigation";
import { AssistanceCaseProgress } from "@/components/assistance/assistance-case-workflow";
import { AssistanceProof } from "@/components/assistance/assistance-management";
import { requireRole } from "@/lib/auth/permissions";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function OfficerAssistanceCasePage({ params }: { params: Promise<{ caseId: string }> }) {
  const user = await requireRole("OFFICER");
  const { caseId } = await params;
  const record = await db.beneficiaryAssistance.findFirst({
    where: { id: caseId, workflowStep: { not: null }, beneficiary: { categoryId: { in: user.categoryIds } } },
    include: {
      beneficiary: { include: { category: true } },
      providedBy: { select: { name: true } },
      caseDocuments: { select: { id: true, documentKey: true, originalName: true } },
    },
  });
  if (!record || record.workflowStep === null) notFound();
  const { caseDocuments, ...entry } = record;
  const { beneficiary } = entry;
  const backHref = `/officer/assistance?categoryId=${encodeURIComponent(beneficiary.categoryId)}`;

  return <AssistanceCaseProgress
    caseId={entry.id}
    step={record.workflowStep}
    type={entry.type}
    reference={entry.referenceNumber}
    purpose={entry.purpose}
    description={entry.requestedDescription}
    beneficiaryName={[beneficiary.firstName, beneficiary.middleName, beneficiary.lastName, beneficiary.suffix].filter(Boolean).join(" ")}
    documents={caseDocuments}
    requiredDocumentKeys={entry.requiredDocumentKeys}
    backHref={backHref}
    today={new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Manila" }).format(new Date())}
    visitDate={entry.visitDate.toISOString().slice(0, 10)}
    receipt={record.workflowStep === 4 ? <AssistanceProof preview record={{ ...entry, financialAmount: entry.financialAmount?.toString() ?? null }} /> : undefined}
  />;
}

import { getCurrentUser } from "@/lib/auth/permissions";
import { db } from "@/lib/db";

const headers = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };

export async function GET(_request: Request, { params }: { params: Promise<{ caseId: string; documentId: string }> }) {
  const user = await getCurrentUser();
  if (!user) return new Response(null, { status: 401, headers });
  const { caseId, documentId } = await params;
  const file = await db.assistanceCaseDocument.findFirst({
    where: {
      id: documentId,
      assistanceId: caseId,
      ...(user.role === "OFFICER" ? { assistance: { beneficiary: { categoryId: { in: user.categoryIds } } } } : {}),
    },
    select: { mimeType: true, content: true },
  });
  if (!file) return new Response(null, { status: 404, headers });

  return new Response(new Uint8Array(file.content), {
    headers: {
      ...headers,
      "Content-Type": file.mimeType,
      "Content-Disposition": file.mimeType === "application/pdf" ? 'attachment; filename="assistance-document.pdf"' : "inline",
    },
  });
}

import { getCurrentUser } from "@/lib/auth/permissions";
import { db } from "@/lib/db";

const imageTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
const privateHeaders = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ beneficiaryId: string; documentId: string }> },
) {
  const user = await getCurrentUser();
  if (!user) return new Response(null, { status: 401, headers: privateHeaders });
  const { beneficiaryId, documentId } = await params;
  const document = await db.document.findFirst({
    where: {
      id: documentId,
      beneficiaryId,
      fileType: { in: ["PROFILE_IMAGE", "VALID_ID_FRONT", "VALID_ID_BACK"] },
      storageUrl: "database",
      ...(user.role === "OFFICER"
        ? { beneficiary: { assignedOfficerId: user.id, categoryId: { in: user.categoryIds } } }
        : {}),
    },
    select: { content: true, mimeType: true },
  });
  if (!document?.content || !imageTypes.has(document.mimeType)) {
    return new Response(null, { status: 404, headers: privateHeaders });
  }

  return new Response(new Uint8Array(document.content), {
    headers: {
      ...privateHeaders,
      "Content-Type": document.mimeType,
      "Content-Disposition": "inline",
    },
  });
}

import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/permissions";
import { db } from "@/lib/db";

export async function GET(_: Request, { params }: { params: Promise<{ officerId: string }> }) {
  await requireAdmin();
  const { officerId } = await params;
  const profile = await db.userProfile.findUnique({ where: { userId: officerId }, select: { photoContent: true, photoMimeType: true, photoSize: true } });
  if (!profile?.photoContent || !profile.photoMimeType) return new NextResponse("Photo not found", { status: 404 });
  return new NextResponse(new Blob([new Uint8Array(profile.photoContent)], { type: profile.photoMimeType }), { headers: { "Content-Type": profile.photoMimeType, "Content-Length": String(profile.photoSize ?? profile.photoContent.byteLength), "Cache-Control": "private, no-store" } });
}

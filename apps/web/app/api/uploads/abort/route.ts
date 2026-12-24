import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@vp/db";
import { abortMultipartUpload } from "@vp/core/storage";
import { activeUpload } from "@/lib/request";

export const runtime = "nodejs";

// Cleanup when the user cancels: release the partial bytes that storage is
// holding, and drop the row so Studio doesn't fill up with abandoned uploads.
export async function POST(req: NextRequest) {
  const { videoId, key, uploadId } = await req.json().catch(() => ({}));
  const video = await activeUpload(videoId, key);
  if (!video) return NextResponse.json({ error: "not found" }, { status: 404 });

  if (uploadId) await abortMultipartUpload(video.sourceObjectKey, uploadId).catch(() => {});
  await prisma.video.delete({ where: { id: video.id } }).catch(() => {});
  return NextResponse.json({ ok: true });
}

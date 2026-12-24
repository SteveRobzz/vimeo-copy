import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@vp/db";
import { completeMultipartUpload, deletePrefix, objectSize, videoPrefix } from "@vp/core/storage";
import { transcodeQueue } from "@vp/core/queue";
import { JOB_NAMES } from "@vp/core";
import { activeUpload } from "@/lib/request";
import { MAX_UPLOAD_MB } from "@/lib/limits";

export const runtime = "nodejs";

// Finalizes the multipart upload, flips the Video to QUEUED, and enqueues the
// transcode job. jobId = videoId makes this idempotent (no duplicate jobs).
export async function POST(req: NextRequest) {
  const { videoId, key, uploadId, parts } = await req.json().catch(() => ({}));
  if (!uploadId || !Array.isArray(parts)) {
    return NextResponse.json({ error: "uploadId and parts[] are required" }, { status: 400 });
  }
  const video = await activeUpload(videoId, key);
  if (!video) return NextResponse.json({ error: "not found" }, { status: 404 });

  await completeMultipartUpload(video.sourceObjectKey, uploadId, parts);

  // The size sent at the start is only a claim, so check what actually arrived.
  if ((await objectSize(video.sourceObjectKey)) > MAX_UPLOAD_MB * 1024 * 1024) {
    await deletePrefix(videoPrefix(video.id));
    await prisma.video.delete({ where: { id: video.id } });
    return NextResponse.json({ error: `Videos can be up to ${MAX_UPLOAD_MB} MB.` }, { status: 413 });
  }

  await prisma.video.update({ where: { id: video.id }, data: { status: "QUEUED" } });
  await transcodeQueue().add(
    JOB_NAMES.TRANSCODE_VIDEO,
    { videoId: video.id, sourceObjectKey: video.sourceObjectKey },
    {
      jobId: video.id,
      attempts: 3,
      backoff: { type: "exponential", delay: 5000 },
      removeOnComplete: 100,
      removeOnFail: 500,
    }
  );

  return NextResponse.json({ ok: true, videoId: video.id, status: "QUEUED" });
}

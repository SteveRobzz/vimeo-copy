import { NextRequest, NextResponse } from "next/server";
import { listParts } from "@vp/core/storage";
import { activeUpload } from "@/lib/request";

export const runtime = "nodejs";

// Supports resume: tells the client which parts already made it to storage so it
// can skip re-uploading them after an interruption.
export async function POST(req: NextRequest) {
  const { videoId, key, uploadId } = await req.json().catch(() => ({}));
  if (!uploadId) return NextResponse.json({ error: "uploadId is required" }, { status: 400 });

  const video = await activeUpload(videoId, key);
  if (!video) return NextResponse.json({ error: "not found" }, { status: 404 });

  return NextResponse.json({ parts: await listParts(video.sourceObjectKey, uploadId) });
}

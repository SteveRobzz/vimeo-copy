import { NextRequest, NextResponse } from "next/server";
import { signUploadPart } from "@vp/core/storage";
import { activeUpload } from "@/lib/request";

export const runtime = "nodejs";

// Returns a short-lived presigned URL for one chunk. The browser PUTs the chunk
// bytes directly to object storage — they never pass through this function.
export async function POST(req: NextRequest) {
  const { videoId, key, uploadId, partNumber } = await req.json().catch(() => ({}));
  const n = Number(partNumber);
  if (!uploadId || !Number.isInteger(n) || n < 1 || n > 10000) {
    return NextResponse.json({ error: "uploadId and partNumber are required" }, { status: 400 });
  }
  const video = await activeUpload(videoId, key);
  if (!video) return NextResponse.json({ error: "not found" }, { status: 404 });

  return NextResponse.json({ url: await signUploadPart(video.sourceObjectKey, uploadId, n) });
}

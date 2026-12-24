import { NextRequest, NextResponse } from "next/server";
import { prisma, Privacy } from "@vp/db";
import { createMultipartUpload, sourceKey } from "@vp/core/storage";
import { underLimit } from "@vp/core/rate-limit";
import { getCurrentUser } from "@/lib/auth";
import { MAX_UPLOAD_MB } from "@/lib/limits";

export const runtime = "nodejs";

const PRIVACIES = new Set<string>(Object.values(Privacy));

// Begins a resumable upload: creates the Video row (status UPLOADING), opens an
// S3 multipart upload, and returns the ids the browser needs to push parts.
export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to upload." }, { status: 401 });

  const { filename, contentType, title, privacy, size } = await req.json().catch(() => ({}));
  if (typeof filename !== "string" || !filename || typeof contentType !== "string") {
    return NextResponse.json({ error: "filename and contentType are required" }, { status: 400 });
  }
  if (!contentType.startsWith("video/")) {
    return NextResponse.json({ error: "Only video files can be uploaded." }, { status: 415 });
  }
  if (typeof size === "number" && size > MAX_UPLOAD_MB * 1024 * 1024) {
    return NextResponse.json({ error: `Videos can be up to ${MAX_UPLOAD_MB} MB.` }, { status: 413 });
  }
  if (!(await underLimit(`upload:${user.id}`, 20, 3600))) {
    return NextResponse.json({ error: "Upload limit reached. Try again in an hour." }, { status: 429 });
  }

  const video = await prisma.video.create({
    data: {
      ownerId: user.id,
      title: ((typeof title === "string" && title.trim()) || filename).slice(0, 200),
      originalFilename: filename.slice(0, 255),
      status: "UPLOADING",
      // Fall back to the schema default (PRIVATE) if omitted/invalid.
      ...(PRIVACIES.has(privacy) ? { privacy: privacy as Privacy } : {}),
    },
  });

  const key = sourceKey(video.id, filename);
  const uploadId = await createMultipartUpload(key, contentType);
  await prisma.video.update({ where: { id: video.id }, data: { sourceObjectKey: key } });

  return NextResponse.json({ videoId: video.id, key, uploadId });
}

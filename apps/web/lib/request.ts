import type { NextRequest } from "next/server";
import { prisma } from "@vp/db";
import { getCurrentUser } from "./auth";

export function clientIp(req: NextRequest): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown"
  );
}

/** The video, if the signed-in user owns it; otherwise null. */
export async function ownedVideo(id: unknown) {
  const user = await getCurrentUser();
  if (!user || typeof id !== "string") return null;
  const video = await prisma.video.findUnique({ where: { id } });
  return video && video.ownerId === user.id ? video : null;
}

/**
 * The caller's own upload that is still in progress. The browser sends back the
 * storage key, so check it against the one we issued: without this, anyone could
 * ask us to sign writes to somebody else's files.
 */
export async function activeUpload(videoId: unknown, key: unknown) {
  const video = await ownedVideo(videoId);
  if (!video || video.status !== "UPLOADING" || video.sourceObjectKey !== key) return null;
  return video as typeof video & { sourceObjectKey: string };
}

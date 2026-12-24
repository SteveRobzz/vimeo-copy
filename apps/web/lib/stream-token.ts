import { signToken, verifyToken } from "./signing";

// Stateless "signed URL" for playback. A token grants time-limited read access to
// ONE video's files (videos/<id>/*). The watch page mints it after checking the
// viewer may watch; the stream proxy verifies it without a database round-trip.

const DEFAULT_TTL = 6 * 60 * 60; // long enough to watch, short enough to expire

export function signStreamToken(videoId: string, ttlSeconds = DEFAULT_TTL): string {
  return signToken("stream", videoId, ttlSeconds);
}

export function verifyStreamToken(
  token: string | null | undefined
): { videoId: string } | null {
  const videoId = verifyToken("stream", token);
  return videoId ? { videoId } : null;
}

/** Proxy URL for one of a video's stored files, with a token attached. */
export function streamUrl(key: string, videoId: string, token = signStreamToken(videoId)): string {
  return `/api/stream/${key.split("/").map(encodeURIComponent).join("/")}?t=${token}`;
}

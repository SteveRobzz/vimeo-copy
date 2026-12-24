import { prisma } from "@vp/db";
import { displayName, getCurrentUser } from "@/lib/auth";
import { streamUrl } from "@/lib/stream-token";
import LoopHeader from "@/components/loop-header";
import SiteFooter from "@/components/site-footer";
import VideoCard, { type CardVideo } from "@/components/video-card";
import { formatDuration, formatRelativeTime, formatViews } from "@/lib/format";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function HomePage({
  searchParams,
}: {
  searchParams: { q?: string };
}) {
  const user = await getCurrentUser();
  const q = (searchParams.q ?? "").trim().slice(0, 100);

  // The feed = ready videos that are public OR owned by the viewer.
  const rows = await prisma.video.findMany({
    where: {
      status: "READY",
      AND: [
        { OR: [{ privacy: "PUBLIC" }, ...(user ? [{ ownerId: user.id }] : [])] },
        q
          ? {
              OR: [
                { title: { contains: q, mode: "insensitive" } },
                { owner: { name: { contains: q, mode: "insensitive" } } },
              ],
            }
          : {},
      ],
    },
    orderBy: { createdAt: "desc" },
    take: 60,
    include: { owner: { select: { name: true } } },
  });

  const videos: CardVideo[] = rows.map((v) => ({
    href: `/watch/${v.id}`,
    title: v.title,
    channel: displayName(v.owner),
    thumbnailUrl: v.thumbnailKey ? streamUrl(v.thumbnailKey, v.id) : null,
    durationLabel: v.durationSeconds ? formatDuration(v.durationSeconds) : undefined,
    viewsLabel: formatViews(v.viewCount),
    timeAgo: formatRelativeTime(v.createdAt.toISOString()),
    seed: v.id,
  }));

  return (
    <div className="flex min-h-screen flex-col">
      <LoopHeader userLabel={user && displayName(user)} />

      <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 sm:px-8">
        {!user && !q && (
          <div className="mb-8 max-w-[62ch] pt-2">
            <h1 className="text-[26px] font-extrabold leading-tight tracking-tight">
              Video hosting, built from the upload up
            </h1>
            <p className="mt-2 text-[15px] leading-relaxed text-ink2">
              Uploads go straight to storage in chunks, an FFmpeg worker turns them into 360p to 1080p
              streams, and the player switches quality to match your connection.
            </p>
          </div>
        )}
        {q && (
          <h1 className="mb-5 text-lg font-bold">
            Results for “{q}”
          </h1>
        )}
        {videos.length > 0 ? (
          <div className="grid grid-cols-1 gap-x-5 gap-y-7 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {videos.map((v) => (
              <VideoCard key={v.href} v={v} />
            ))}
          </div>
        ) : (
          <div className="grid place-items-center gap-3 py-24 text-center">
            <p className="text-[15px] text-ink3">
              {q ? "No videos match your search." : "No videos here yet."}
            </p>
            {!q && (
              <a
                href="/upload"
                className="rounded-[9px] bg-accent px-4 py-2 text-sm font-bold text-white transition hover:bg-accent-hover"
              >
                Upload a video
              </a>
            )}
          </div>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}

import { cache } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@vp/db";
import { displayName, getCurrentUser } from "@/lib/auth";
import { signStreamToken, streamUrl } from "@/lib/stream-token";
import { avatarColors, initialOf, stripeBg } from "@/lib/loop";
import { formatDuration, formatRelativeTime, formatViews } from "@/lib/format";
import LoopHeader from "@/components/loop-header";
import { PrivacyBadge } from "@/components/privacy";
import SiteFooter from "@/components/site-footer";
import CopyLinkButton from "@/components/copy-link-button";
import Player, { type Track } from "./player";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// One query shared by the page and its <head> tags.
const getVideo = cache((id: string) =>
  prisma.video.findUnique({
    where: { id },
    include: {
      renditions: { orderBy: { height: "desc" } },
      captions: true,
      owner: { select: { id: true, name: true } },
    },
  })
);

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const video = await getVideo(params.id);
  // Don't leak the title of a private video through its page tags.
  if (!video || video.privacy === "PRIVATE") return { title: "Video" };
  const description = video.description ?? `Watch ${video.title} by ${displayName(video.owner)}.`;
  return {
    title: video.title,
    description,
    robots: video.privacy === "UNLISTED" ? { index: false } : undefined,
    openGraph: {
      title: video.title,
      description,
      type: "video.other",
      images:
        video.privacy === "PUBLIC" && video.thumbnailKey ? [`/api/stream/${video.thumbnailKey}`] : [],
    },
  };
}

export default async function WatchPage({ params }: { params: { id: string } }) {
  const [video, user] = await Promise.all([
    getVideo(params.id),
    getCurrentUser(),
  ]);

  if (!video) notFound();
  const isOwner = user?.id === video.ownerId;
  if (video.privacy === "PRIVATE" && !isOwner) notFound();

  const token = signStreamToken(video.id);
  const isReady = video.status === "READY" && video.hlsMasterKey;
  const channel = displayName(video.owner);
  const av = avatarColors(channel);

  // "Up next": other ready videos the viewer can see.
  const suggestionRows = await prisma.video.findMany({
    where: {
      status: "READY",
      id: { not: video.id },
      OR: [{ privacy: "PUBLIC" }, ...(user ? [{ ownerId: user.id }] : [])],
    },
    orderBy: { createdAt: "desc" },
    take: 8,
    include: { owner: { select: { name: true } } },
  });

  return (
    <div className="flex min-h-screen flex-col">
      <LoopHeader userLabel={user && displayName(user)} />

      <main className="mx-auto grid w-full max-w-[1400px] flex-1 grid-cols-1 items-start gap-8 px-4 py-7 sm:px-8 lg:grid-cols-[1fr_360px]">
        {/* Left column */}
        <div className="min-w-0">
          {isReady ? (
            <Player
              videoId={video.id}
              src={streamUrl(video.hlsMasterKey!, video.id, token)}
              poster={video.thumbnailKey ? streamUrl(video.thumbnailKey, video.id, token) : undefined}
              tracks={video.captions.map<Track>((c) => ({
                src: streamUrl(c.objectKey, video.id, token),
                srclang: c.language,
                label: c.label,
                default: c.isDefault,
              }))}
            />
          ) : (
            <NotReady status={video.status} message={isOwner ? video.errorMessage : null} />
          )}

          <h1 className="mb-2.5 mt-5 text-[21px] font-extrabold tracking-tight">
            {video.title}
          </h1>

          {/* Channel + actions */}
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex min-w-[220px] flex-1 items-center gap-2.5">
              <span
                className="flex h-[38px] w-[38px] items-center justify-center rounded-full text-[13px] font-bold"
                style={{ background: av.bg, color: av.fg }}
              >
                {initialOf(channel)}
              </span>
              <div>
                <div className="text-[14.5px] font-bold">{channel}</div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {isOwner && (
                <span className="flex h-[40px] items-center rounded-[9px] border border-line2 bg-white px-3">
                  <PrivacyBadge privacy={video.privacy} />
                </span>
              )}
              <CopyLinkButton />
            </div>
          </div>

          {/* Description */}
          <div className="mt-4 rounded-[10px] bg-panel px-4 py-3.5 text-[13.5px] leading-[1.6] text-ink2">
            <div className="mb-1 font-bold text-ink">
              {formatViews(video.viewCount)} · {formatRelativeTime(video.createdAt.toISOString())}
            </div>
            {video.description}
          </div>

        </div>

        {/* Up next */}
        <aside>
          <div className="mb-3.5 text-sm font-bold">Up next</div>
          <div className="flex flex-col gap-3.5">
            {suggestionRows.map((s) => {
              const thumb = s.thumbnailKey ? streamUrl(s.thumbnailKey, s.id) : null;
              return (
                <Link key={s.id} href={`/watch/${s.id}`} className="group flex gap-2.5">
                  <div
                    className="relative aspect-video w-[150px] flex-shrink-0 overflow-hidden rounded-[9px]"
                    style={{ background: thumb ? "#111" : stripeBg(s.id) }}
                  >
                    {thumb && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={thumb} alt="" className="h-full w-full object-cover" />
                    )}
                    {s.durationSeconds ? (
                      <span className="absolute bottom-1 right-1 rounded bg-black/70 px-1.5 py-px font-mono text-[10px] font-semibold text-white">
                        {formatDuration(s.durationSeconds)}
                      </span>
                    ) : null}
                  </div>
                  <div className="min-w-0">
                    <div className="clamp-2 text-[13px] font-bold leading-[1.35] group-hover:text-accent">
                      {s.title}
                    </div>
                    <div className="mt-1 truncate text-[11.5px] text-ink3">
                      {displayName(s.owner)}
                    </div>
                    <div className="text-[11.5px] text-ink3">{formatViews(s.viewCount)}</div>
                  </div>
                </Link>
              );
            })}
            {suggestionRows.length === 0 && (
              <p className="text-[13px] text-ink3">Nothing else to watch yet.</p>
            )}
          </div>
        </aside>
      </main>
      <SiteFooter />
    </div>
  );
}

function NotReady({ status, message }: { status: string; message: string | null }) {
  const isError = status === "ERROR";
  return (
    <div
      className={`grid aspect-video w-full place-items-center rounded-[14px] border ${
        isError ? "border-danger/30 bg-[oklch(0.97_0.03_25)]" : "border-line bg-panel"
      }`}
    >
      <div className="flex flex-col items-center gap-3 text-center">
        {!isError && (
          <span className="h-8 w-8 animate-spin rounded-full border-2 border-line2 border-t-accent" />
        )}
        <p className="text-sm font-bold text-ink">
          {isError ? "This video couldn’t be processed" : "This video is still being processed"}
        </p>
        <p className="max-w-sm text-xs text-ink3">
          {isError
            ? message ?? "Try uploading it again, or use a different file."
            : "Reload the page in a minute."}
        </p>
      </div>
    </div>
  );
}

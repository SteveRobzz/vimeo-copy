"use client";

import { useEffect, useRef, useState } from "react";
import Hls from "hls.js";

export type Track = { src: string; srclang: string; label: string; default: boolean };

type Props = {
  videoId: string;
  src: string; // master.m3u8 proxy URL (already tokenized)
  poster?: string;
  tracks?: Track[];
};

type Level = { height: number; bitrate: number; index: number };

// Seconds actually played. currentTime alone would count skipped-over parts.
function secondsWatched(video: HTMLVideoElement): number {
  let total = 0;
  for (let i = 0; i < video.played.length; i++) total += video.played.end(i) - video.played.start(i);
  return total;
}

// hls.js-backed player. Falls back to native HLS (Safari) when MSE isn't used.
// Exposes a small quality selector driven by the master playlist's levels.
export default function Player({ videoId, src, poster, tracks = [] }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);
  const [levels, setLevels] = useState<Level[]>([]);
  const [current, setCurrent] = useState<number>(-1); // -1 = Auto
  const [playing, setPlaying] = useState<number | null>(null); // height on screen now
  const [streamReady, setStreamReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Analytics: register a view on first play, then beacon watch time on exit.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    let viewId: string | null = null;
    let counted = false;

    const onPlay = async () => {
      if (counted) return;
      counted = true;
      try {
        const res = await fetch(`/api/videos/${videoId}/view`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: "{}",
        });
        viewId = (await res.json())?.viewId ?? null;
      } catch {
        /* analytics is best-effort */
      }
    };

    const flush = () => {
      if (!viewId) return;
      const payload = JSON.stringify({
        viewId,
        watchedSeconds: secondsWatched(video),
      });
      navigator.sendBeacon?.(`/api/videos/${videoId}/view`, payload);
    };

    video.addEventListener("play", onPlay);
    video.addEventListener("pause", flush);
    video.addEventListener("ended", flush);
    window.addEventListener("pagehide", flush);

    return () => {
      flush();
      video.removeEventListener("play", onPlay);
      video.removeEventListener("pause", flush);
      video.removeEventListener("ended", flush);
      window.removeEventListener("pagehide", flush);
    };
  }, [videoId]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    // Safari / iOS play HLS natively — no hls.js needed.
    if (!Hls.isSupported()) {
      if (video.canPlayType("application/vnd.apple.mpegurl")) {
        video.src = src;
        setStreamReady(true);
      } else {
        setError("This browser can’t play this video. Try Chrome, Edge, Firefox or Safari.");
      }
      return;
    }

    // The server adds the access token to every URL inside the playlists, so
    // hls.js and Safari's own player both work without special handling here.
    const hls = new Hls({ enableWorker: true, lowLatencyMode: false });
    hlsRef.current = hls;
    let triedMedia = false;
    let triedNetwork = false;
    hls.loadSource(src);
    hls.attachMedia(video);

    hls.on(Hls.Events.MANIFEST_PARSED, (_e, data) => {
      setStreamReady(true);
      setLevels(
        data.levels
          .map((l, index) => ({ height: Math.min(l.width, l.height), bitrate: l.bitrate, index }))
          .sort((a, b) => b.height - a.height)
      );
    });
    hls.on(Hls.Events.LEVEL_SWITCHED, (_e, data) => {
      const l = hls.levels[data.level];
      setPlaying(l ? Math.min(l.width, l.height) : null);
    });
    hls.on(Hls.Events.ERROR, (_e, data) => {
      if (!data.fatal) return;
      // Try hls.js's own recovery once per kind before giving up.
      if (data.type === Hls.ErrorTypes.MEDIA_ERROR && !triedMedia) {
        triedMedia = true;
        hls.recoverMediaError();
      } else if (data.type === Hls.ErrorTypes.NETWORK_ERROR && !triedNetwork) {
        triedNetwork = true;
        setTimeout(() => hls.startLoad(), 1000);
      } else {
        setError("Playback stopped. Reload the page to try again.");
      }
    });

    return () => {
      setStreamReady(false);
      hls.destroy();
      hlsRef.current = null;
    };
  }, [src]);

  function pickLevel(index: number) {
    setCurrent(index);
    if (hlsRef.current) hlsRef.current.currentLevel = index; // -1 → Auto
  }

  return (
    <div className="overflow-hidden rounded-[14px] border border-line bg-black shadow-card">
      <video
        ref={videoRef}
        poster={poster}
        controls
        playsInline
        className="aspect-video w-full bg-black"
        crossOrigin="anonymous"
      >
        {/* hls.js empties any caption track that's present while it loads the
            stream, so add ours once the stream is ready. */}
        {streamReady && tracks.map((t) => (
          <track
            key={t.srclang}
            kind="subtitles"
            src={t.src}
            srcLang={t.srclang}
            label={t.label}
            default={t.default}
          />
        ))}
      </video>

      {/* Quality selector */}
      {levels.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 border-t border-line bg-panel px-3 py-2.5">
          <span className="mr-1 text-xs font-semibold text-ink3">
            Quality
          </span>
          <QualityBtn active={current === -1} onClick={() => pickLevel(-1)}>
            {current === -1 && playing ? `Auto (${playing}p)` : "Auto"}
          </QualityBtn>
          {levels.map((l) => (
            <QualityBtn
              key={l.index}
              active={current === l.index}
              onClick={() => pickLevel(l.index)}
            >
              {l.height}p
            </QualityBtn>
          ))}
        </div>
      )}

      {error && (
        <p className="border-t border-danger/20 bg-[oklch(0.97_0.03_25)] px-3 py-2 text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

function QualityBtn({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
        active
          ? "bg-accent text-white"
          : "border border-line2 bg-white text-ink2 hover:bg-panel"
      }`}
    >
      {children}
    </button>
  );
}

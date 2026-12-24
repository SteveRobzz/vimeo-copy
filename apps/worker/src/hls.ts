import { QUALITY_LADDER, type LadderRung } from "@vp/core";

export interface VariantInfo {
  label: string;
  width: number;
  height: number;
  bandwidthBps: number;
}

/**
 * Build the HLS master playlist that points at each variant's index.m3u8.
 * Variants are listed low→high bandwidth so players pick a safe rung first.
 */
export function buildMasterPlaylist(variants: VariantInfo[]): string {
  const lines = ["#EXTM3U", "#EXT-X-VERSION:3", ""];
  for (const v of [...variants].sort((a, b) => a.bandwidthBps - b.bandwidthBps)) {
    lines.push(
      `#EXT-X-STREAM-INF:BANDWIDTH=${v.bandwidthBps},RESOLUTION=${v.width}x${v.height}`
    );
    lines.push(`${v.label}/index.m3u8`);
  }
  return lines.join("\n") + "\n";
}

const even = (n: number) => 2 * Math.round(n / 2); // x264 needs even dimensions

/**
 * Ladder rungs for a source. "720p" means the SHORT side is 720, so a portrait
 * phone video gets 720x1280 rather than a tiny 405x720. Never upscales, but always
 * returns at least one rung for sources smaller than the lowest one.
 */
export function selectRungs(width: number, height: number): LadderRung[] {
  const shortSide = Math.min(width, height);
  const fit = QUALITY_LADDER.filter((r) => r.height <= shortSide);
  if (fit.length > 0) return fit;
  const size = Math.max(2, shortSide - (shortSide % 2)); // round down: never upscale
  return [{ ...QUALITY_LADDER[0], height: size, label: `${size}p` }];
}

/** Output size for a rung, keeping the source's shape. */
export function rungSize(
  width: number,
  height: number,
  rung: LadderRung
): { width: number; height: number } {
  return width >= height
    ? { width: even((width * rung.height) / height), height: rung.height }
    : { width: rung.height, height: even((height * rung.height) / width) };
}

import { test } from "node:test";
import assert from "node:assert/strict";
import { signToken, verifyToken } from "../apps/web/lib/signing";
import { signStreamToken, verifyStreamToken } from "../apps/web/lib/stream-token";
import { tokenizePlaylist } from "../apps/web/lib/playlist";
import { formatDuration } from "../apps/web/lib/format";
import { buildMasterPlaylist, rungSize, selectRungs } from "../apps/worker/src/hls";
import { hashPassword, verifyPassword } from "../packages/core/src/password";

test("stream token opens only the video it was made for", () => {
  assert.equal(verifyStreamToken(signStreamToken("vid_a"))?.videoId, "vid_a");
});

test("expired, altered and malformed tokens are rejected", () => {
  const t = signStreamToken("vid_a");
  assert.equal(verifyStreamToken(signStreamToken("vid_a", -1)), null);
  assert.equal(verifyStreamToken(t.slice(0, -2) + "xy"), null);
  assert.equal(verifyStreamToken("AAAA" + t.slice(4)), null);
  for (const bad of ["", "nope", "a.b.c", null, undefined]) assert.equal(verifyStreamToken(bad), null);
});

test("a stream token can't be used as a sign-in session", () => {
  assert.equal(verifyToken("session", signStreamToken("user_1")), null);
  assert.equal(verifyToken("session", signToken("session", "user_1", 60)), "user_1");
});

test("the server refuses to sign with the default secret in production", () => {
  const env = process.env as Record<string, string | undefined>;
  const saved = { ...env };
  env.NODE_ENV = "production";
  env.STREAM_SIGNING_SECRET = "dev-only-change-me";
  assert.throws(() => signStreamToken("vid_a"), /STREAM_SIGNING_SECRET/);
  env.NODE_ENV = saved.NODE_ENV;
  env.STREAM_SIGNING_SECRET = saved.STREAM_SIGNING_SECRET;
  if (saved.NODE_ENV === undefined) delete env.NODE_ENV;
  if (saved.STREAM_SIGNING_SECRET === undefined) delete env.STREAM_SIGNING_SECRET;
});

test("playlist entries get the token and tags are left alone", () => {
  const out = tokenizePlaylist("#EXTM3U\n#EXTINF:6,\nseg_000.ts\n720p/index.m3u8?x=1\n", "TOK");
  assert.equal(out, "#EXTM3U\n#EXTINF:6,\nseg_000.ts?t=TOK\n720p/index.m3u8?x=1&t=TOK\n");
});

test("quality ladder follows the short side and never upscales", () => {
  const labels = (w: number, h: number) => selectRungs(w, h).map((r) => r.label);
  assert.deepEqual(labels(1920, 1080), ["360p", "480p", "720p", "1080p"]);
  assert.deepEqual(labels(1080, 1920), ["360p", "480p", "720p", "1080p"]);
  assert.deepEqual(labels(1280, 720), ["360p", "480p", "720p"]);
  assert.deepEqual(labels(320, 241), ["240p"]);
});

test("rung sizes keep the shape and stay even", () => {
  const [low] = selectRungs(1920, 1080);
  assert.deepEqual(rungSize(1920, 1080, low), { width: 640, height: 360 });
  assert.deepEqual(rungSize(1080, 1920, low), { width: 360, height: 640 });
  assert.equal(rungSize(1919, 1033, low).width % 2, 0);
});

test("master playlist lists the lowest bandwidth first", () => {
  const out = buildMasterPlaylist([
    { label: "720p", width: 1280, height: 720, bandwidthBps: 2_928_000 },
    { label: "360p", width: 640, height: 360, bandwidthBps: 896_000 },
  ]);
  assert.ok(out.indexOf("360p/index.m3u8") < out.indexOf("720p/index.m3u8"));
});

test("passwords verify, and wrong or missing ones don't", async () => {
  const hash = await hashPassword("correct horse");
  assert.ok(await verifyPassword("correct horse", hash));
  assert.ok(!(await verifyPassword("wrong", hash)));
  assert.ok(!(await verifyPassword("anything", null)));
});

test("durations never show 60 seconds", () => {
  assert.equal(formatDuration(59.6), "1:00");
  assert.equal(formatDuration(3725), "1:02:05");
});

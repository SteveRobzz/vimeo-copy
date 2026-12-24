# vimeo(copy)

A Vimeo-style video platform. Upload a video, and it's converted to several quality levels
and streamed back with a player that switches between them as your connection changes.

![Home feed](docs/home.jpg)

| Watch | Upload | Studio |
|---|---|---|
| ![Player with quality selector and captions](docs/watch.jpg) | ![Upload page showing a finished conversion](docs/upload.jpg) | ![Studio with library and view counts](docs/studio.jpg) |

## What it does

- **Resumable uploads.** The browser sends chunks straight to object storage using presigned
  URLs, so large files never pass through the web server.
- **Background conversion.** A queue hands each upload to an FFmpeg worker, which makes 360p,
  480p, 720p and 1080p HLS streams (never larger than the original) and a thumbnail.
- **Adaptive playback.** hls.js picks a quality to match the connection, or you can choose one.
- **Automatic captions** with Whisper, where the worker has it installed.
- **Public, unlisted and private videos.** Every playlist and segment of a non-public video needs
  a signed, expiring token.
- **Accounts and a Studio** for editing, deleting and seeing views and watch time.

## How it works

```mermaid
flowchart LR
  B[Browser] -- "1. ask to upload" --> W[Next.js on Vercel]
  B -- "2. send chunks" --> S[(Object storage)]
  W -- "3. queue a job" --> Q[(Redis / BullMQ)]
  Q --> K[FFmpeg worker]
  K -- "4. read original, write HLS" --> S
  K -- "status" --> D[(Postgres)]
  W --- D
  S -- "5. signed segments" --> W --> B
```

The web app and worker are separate programs because conversion takes minutes of CPU time, which a
serverless function can't give it. They share one job contract in `packages/core`, so a mismatch
between them fails type-checking.

```
apps/web          Next.js app: pages, API routes, stream proxy
apps/worker       BullMQ consumer: FFmpeg, HLS packaging, captions
packages/core     Job contract, quality ladder, storage, queue, password hashing
packages/db       Prisma schema and client
```

### A few decisions worth explaining

- **Tokens are written into the playlists.** A player drops the query string when it follows a
  playlist's relative links, so a token on the first URL would be lost. The stream route adds it to
  each entry, which works in hls.js and in Safari's built-in player.
- **"720p" means the short side.** A portrait phone video becomes 720×1280, not 405×720.
- **Everything is converted to 8-bit colour.** Phones record HDR in 10-bit, which most browsers
  can't play in H.264.
- **Keyframes are fixed at 48 frames** in every quality level, so the player can switch between them
  at any segment without a glitch.

## Run it locally

You need Node 20+, pnpm 9+, Docker and FFmpeg.

```bash
docker compose up -d                              # Postgres, Redis, S3-compatible storage
pnpm install

cp packages/db/.env.example packages/db/.env
cp apps/web/.env.example    apps/web/.env.local
cp apps/worker/.env.example apps/worker/.env
pnpm db:migrate:deploy

pnpm dev:web                                      # http://localhost:3000
pnpm dev:worker                                   # in a second terminal
```

Create an account, upload a clip and watch it convert. For captions, also
`pip install openai-whisper`; without it, videos simply have none.

```bash
pnpm test         # tokens, playlists, quality ladder, passwords
pnpm typecheck
```

## Deploy

See [DEPLOYMENT.md](DEPLOYMENT.md) for Vercel, Supabase, Upstash and a container host.

## Limits

- Segments are served through the web app. With real traffic, a CDN should sit in front of storage.
- The hosted worker runs without Whisper, so videos uploaded there have no captions.
- HDR video plays, but without tone mapping its colours can look flat.
- There is no email verification or password reset.

A portfolio project, not affiliated with Vimeo.

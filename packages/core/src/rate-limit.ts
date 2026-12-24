import { redisConnection } from "./queue";

/**
 * Fixed-window rate limit in Redis. Returns true while the caller is under the
 * limit. Fails open: if Redis is slow or down, a sign-in shouldn't hang on it.
 */
export async function underLimit(
  key: string,
  limit: number,
  windowSeconds: number
): Promise<boolean> {
  const bucket = Math.floor(Date.now() / 1000 / windowSeconds);
  const redisKey = `rl:${key}:${bucket}`;
  const count = redisConnection()
    .multi()
    .incr(redisKey)
    .expire(redisKey, windowSeconds)
    .exec()
    .then((r) => Number(r?.[0]?.[1] ?? 0))
    .catch(() => 0);
  const timeout = new Promise<number>((r) => setTimeout(() => r(0), 1500));
  return (await Promise.race([count, timeout])) <= limit;
}

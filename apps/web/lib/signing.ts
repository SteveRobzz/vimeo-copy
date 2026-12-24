import { createHmac, timingSafeEqual } from "node:crypto";

// HMAC-signed, expiring tokens. Used for sign-in sessions and for stream access.
// `purpose` is part of the signature, so one kind can't be passed off as the other.

function secret(): string {
  const s = process.env.STREAM_SIGNING_SECRET;
  if (s && s !== "dev-only-change-me") return s;
  if (process.env.NODE_ENV === "production") {
    // This repo is public: with a default secret, anyone could sign in as anyone.
    throw new Error("STREAM_SIGNING_SECRET must be set to a private value in production");
  }
  return "dev-insecure-secret";
}

function sign(purpose: string, body: string): string {
  return createHmac("sha256", secret()).update(`${purpose}:${body}`).digest("base64url");
}

export function signToken(purpose: string, subject: string, ttlSeconds: number): string {
  const payload = { s: subject, exp: Math.floor(Date.now() / 1000) + ttlSeconds };
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${body}.${sign(purpose, body)}`;
}

/** Returns the token's subject if the signature is valid and it hasn't expired. */
export function verifyToken(purpose: string, token: string | null | undefined): string | null {
  const [body, sig, extra] = (token ?? "").split(".");
  if (!body || !sig || extra !== undefined) return null;

  const a = Buffer.from(sig);
  const b = Buffer.from(sign(purpose, body));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;

  try {
    const { s, exp } = JSON.parse(Buffer.from(body, "base64url").toString());
    if (typeof s !== "string" || typeof exp !== "number") return null;
    return exp < Math.floor(Date.now() / 1000) ? null : s;
  } catch {
    return null;
  }
}

import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@vp/db";
import { signToken, verifyToken } from "./signing";

const COOKIE = "vp_session";
const MAX_AGE = 30 * 24 * 60 * 60; // 30 days

export type CurrentUser = { id: string; email: string; name: string | null };

/** The signed-in user, or null. Cached so one request does one lookup. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const userId = verifyToken("session", cookies().get(COOKIE)?.value);
  if (!userId) return null;
  return prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, name: true },
  });
});

/** For pages that need an account: sends visitors to sign in, then back again. */
export async function requireUser(returnTo: string): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(returnTo)}`);
  return user;
}

export function startSession(userId: string) {
  cookies().set(COOKIE, signToken("session", userId, MAX_AGE), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export function endSession() {
  cookies().delete(COOKIE);
}

/** Public name for a creator. Never falls back to the email address. */
export function displayName(user: { name: string | null }): string {
  return user.name?.trim() || "Creator";
}

/** Only allow same-site paths, so ?next= can't send people to another website. */
export function safeNext(next: string | undefined): string {
  return next && /^\/(?![/\\])/.test(next) ? next : "/";
}

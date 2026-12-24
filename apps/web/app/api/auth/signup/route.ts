import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@vp/db";
import { hashPassword } from "@vp/core/password";
import { underLimit } from "@vp/core/rate-limit";
import { startSession } from "@/lib/auth";
import { clientIp } from "@/lib/request";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const name = String(body.name ?? "").trim();
  const email = String(body.email ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");

  const problem =
    !name || name.length > 60
      ? "Enter a channel name of up to 60 characters."
      : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200
        ? "Enter a valid email address."
        : password.length < 8 || password.length > 200
          ? "Use a password of at least 8 characters."
          : null;
  if (problem) return NextResponse.json({ error: problem }, { status: 400 });

  if (!(await underLimit(`signup:${clientIp(req)}`, 5, 3600))) {
    return NextResponse.json({ error: "Too many new accounts. Try again in an hour." }, { status: 429 });
  }

  try {
    const user = await prisma.user.create({
      data: { name, email, passwordHash: await hashPassword(password) },
    });
    startSession(user.id);
    return NextResponse.json({ ok: true });
  } catch (err: any) {
    if (err?.code === "P2002") {
      return NextResponse.json(
        { error: "That email already has an account. Sign in instead." },
        { status: 409 }
      );
    }
    throw err;
  }
}

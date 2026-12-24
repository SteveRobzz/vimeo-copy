import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@vp/db";
import { verifyPassword } from "@vp/core/password";
import { underLimit } from "@vp/core/rate-limit";
import { startSession } from "@/lib/auth";
import { clientIp } from "@/lib/request";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const email = String(body.email ?? "").trim().toLowerCase();
  const password = String(body.password ?? "").slice(0, 200);

  if (!(await underLimit(`login:${clientIp(req)}`, 20, 600))) {
    return NextResponse.json({ error: "Too many attempts. Try again in 10 minutes." }, { status: 429 });
  }

  const user = email ? await prisma.user.findUnique({ where: { email } }) : null;
  const ok = await verifyPassword(password, user?.passwordHash);
  if (!user || !ok) {
    return NextResponse.json({ error: "Email or password is incorrect." }, { status: 401 });
  }
  startSession(user.id);
  return NextResponse.json({ ok: true });
}

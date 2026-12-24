import { NextResponse } from "next/server";
import { prisma } from "@vp/db";

export const runtime = "nodejs";
// Without this Next.js runs the handler once at build time and serves that answer
// forever, so the check would keep saying "ok" with the database down.
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({ ok: true, database: "up" });
  } catch {
    return NextResponse.json({ ok: false, database: "down" }, { status: 503 });
  }
}

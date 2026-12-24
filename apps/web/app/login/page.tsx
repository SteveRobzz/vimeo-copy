import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser, safeNext } from "@/lib/auth";
import LoopHeader from "@/components/loop-header";
import LoginForm from "./login-form";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: { next?: string } }) {
  const next = safeNext(searchParams.next);
  if (await getCurrentUser()) redirect(next);

  return (
    <div className="flex min-h-screen flex-col">
      <LoopHeader userLabel={null} />
      <main className="mx-auto w-full max-w-[400px] flex-1 px-4 py-12">
        <LoginForm next={next} />
      </main>
    </div>
  );
}

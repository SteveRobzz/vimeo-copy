import type { Metadata } from "next";
import { displayName, requireUser } from "@/lib/auth";
import LoopHeader from "@/components/loop-header";
import { MAX_UPLOAD_MB } from "@/lib/limits";
import UploadClient from "./upload-client";

export const metadata: Metadata = { title: "Upload" };
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function UploadPage() {
  const user = await requireUser("/upload");
  return (
    <div className="flex min-h-screen flex-col">
      <LoopHeader userLabel={displayName(user)} />
      <main className="flex-1">
        <UploadClient maxMb={MAX_UPLOAD_MB} />
      </main>
    </div>
  );
}

"use client";

import { REPO_URL } from "@/components/site-footer";

// Shown when a page can't load, which in practice means the database is unreachable.
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="grid min-h-screen place-items-center px-4 text-center">
      <div className="max-w-md">
        <h1 className="text-2xl font-extrabold tracking-tight">The video library isn’t responding</h1>
        <p className="mt-2 text-sm text-ink3">
          This demo runs on free hosting, which can be offline at times. Try again in a minute, or
          look at how it works on GitHub.
        </p>
        <div className="mt-5 flex justify-center gap-3">
          <button
            onClick={() => (reset(), window.location.reload())}
            className="rounded-[9px] bg-accent px-4 py-2.5 text-sm font-bold text-white hover:bg-accent-hover"
          >
            Try again
          </button>
          <a
            href={REPO_URL}
            className="rounded-[9px] border border-line2 bg-white px-4 py-2.5 text-sm font-semibold hover:bg-panel"
          >
            View source
          </a>
        </div>
      </div>
    </main>
  );
}

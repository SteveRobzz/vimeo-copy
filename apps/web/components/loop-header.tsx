"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { initialOf } from "@/lib/loop";
import Icon from "./icons";

// Global header: brand, search, Studio + Upload, and the account menu.
export default function LoopHeader({ userLabel }: { userLabel: string | null }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [query, setQuery] = useState("");

  // Keep the box in sync with the URL's ?q= when on the home feed.
  useEffect(() => {
    setQuery(params.get("q") ?? "");
  }, [params]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const q = query.trim();
    router.push(q ? `/?q=${encodeURIComponent(q)}` : "/");
  }

  const onStudio = pathname.startsWith("/dashboard");

  return (
    <header className="sticky top-0 z-30 flex flex-wrap items-center gap-x-6 gap-y-2.5 border-b border-line bg-[oklch(0.99_0.004_250/0.92)] px-4 py-2.5 backdrop-blur-md sm:flex-nowrap sm:px-8">
      <Link href="/" className="flex flex-shrink-0 items-center gap-2">
        <span className="flex h-[26px] w-[26px] items-center justify-center rounded-lg bg-accent">
          <span className="ml-0.5 h-0 w-0 border-y-[5px] border-l-[8px] border-y-transparent border-l-white" />
        </span>
        <span className="text-[19px] font-extrabold tracking-tight">vimeo(copy)</span>
      </Link>

      <form
        onSubmit={submit}
        role="search"
        className="relative order-last w-full sm:order-none sm:mx-auto sm:max-w-[560px] sm:flex-1"
      >
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search videos and channels"
          aria-label="Search videos and channels"
          className="w-full rounded-[10px] border border-line2 bg-panel py-[9px] pl-9 pr-3.5 text-base outline-none focus:border-accent sm:text-sm"
        />
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink3">
          <Icon name="search" size={15} />
        </span>
      </form>

      <nav className="ml-auto flex flex-shrink-0 items-center gap-3 sm:ml-0 sm:gap-[18px]">
        {userLabel ? (
          <Link
            href="/dashboard"
            className={`text-sm font-semibold ${onStudio ? "text-accent" : "text-ink2 hover:text-ink"}`}
          >
            Studio
          </Link>
        ) : (
          <Link href="/login" className="text-sm font-semibold text-ink2 hover:text-ink">
            Sign in
          </Link>
        )}
        <Link
          href="/upload"
          className="rounded-[9px] bg-accent px-4 py-[9px] text-sm font-bold text-white transition hover:bg-accent-hover"
        >
          Upload
        </Link>
        {userLabel && <AccountMenu label={userLabel} />}
      </nav>
    </header>
  );
}

function AccountMenu({ label }: { label: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  async function signOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/";
  }

  const item = "block w-full px-3.5 py-2 text-left text-sm text-ink2 hover:bg-panel hover:text-ink";

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label="Account menu"
        aria-expanded={open}
        className="flex h-[34px] w-[34px] items-center justify-center rounded-full bg-accent-soft text-[13px] font-bold text-[oklch(0.3_0.08_264)]"
      >
        {initialOf(label)}
      </button>
      {open && (
        <div className="absolute right-0 mt-2 w-48 overflow-hidden rounded-lg border border-line bg-white py-1 shadow-pop">
          <div className="truncate border-b border-line px-3.5 pb-2 pt-1.5 text-sm font-bold">{label}</div>
          <Link href="/profile" className={item}>
            Your channel
          </Link>
          <button onClick={signOut} className={item}>
            Sign out
          </button>
        </div>
      )}
    </div>
  );
}

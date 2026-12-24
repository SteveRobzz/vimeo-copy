"use client";

import { useState } from "react";

const field =
  "mt-1 w-full rounded-lg border border-line2 bg-panel px-3 py-2.5 text-base outline-none focus:border-accent sm:text-sm";

export default function LoginForm({ next }: { next: string }) {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const signup = mode === "signup";

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const values = Object.fromEntries(new FormData(e.currentTarget));
    try {
      const res = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(values),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.error ?? "Something went wrong. Try again.");
      }
      window.location.href = next; // full load, so every page sees the session
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Try again.");
      setBusy(false);
    }
  }

  return (
    <>
      <h1 className="text-2xl font-extrabold tracking-tight">
        {signup ? "Create an account" : "Sign in"}
      </h1>
      <p className="mt-1.5 text-sm text-ink3">
        Watching is open to everyone. You need an account to upload.
      </p>

      <form onSubmit={submit} className="mt-6 rounded-2xl border border-line bg-white p-5 shadow-card">
        {signup && (
          <label className="mb-4 block text-[13px] font-semibold text-ink2">
            Channel name
            <input name="name" required maxLength={60} autoComplete="nickname" className={field} />
          </label>
        )}
        <label className="block text-[13px] font-semibold text-ink2">
          Email
          <input name="email" type="email" required autoComplete="email" className={field} />
        </label>
        <label className="mt-4 block text-[13px] font-semibold text-ink2">
          Password
          <input
            name="password"
            type="password"
            required
            minLength={signup ? 8 : undefined}
            autoComplete={signup ? "new-password" : "current-password"}
            className={field}
          />
        </label>
        {signup && <p className="mt-1.5 text-xs text-ink3">At least 8 characters.</p>}

        {error && (
          <p role="alert" className="mt-4 text-[13px] text-danger">
            {error}
          </p>
        )}

        <button
          disabled={busy}
          className="mt-5 w-full rounded-[9px] bg-accent py-2.5 text-sm font-bold text-white transition hover:bg-accent-hover disabled:opacity-60"
        >
          {busy ? "One moment…" : signup ? "Create account" : "Sign in"}
        </button>
      </form>

      <p className="mt-4 text-center text-sm text-ink3">
        {signup ? "Already have an account?" : "New here?"}{" "}
        <button
          onClick={() => {
            setMode(signup ? "login" : "signup");
            setError(null);
          }}
          className="font-bold text-accent"
        >
          {signup ? "Sign in" : "Create an account"}
        </button>
      </p>
    </>
  );
}

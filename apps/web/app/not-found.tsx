import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center px-4 text-center">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">This page isn’t available</h1>
        <p className="mt-2 text-sm text-ink3">The video may be private, or it may have been deleted.</p>
        <Link
          href="/"
          className="mt-5 inline-block rounded-[9px] bg-accent px-4 py-2.5 text-sm font-bold text-white hover:bg-accent-hover"
        >
          Browse videos
        </Link>
      </div>
    </main>
  );
}

export const REPO_URL = "https://github.com/SteveRobzz/vimeo-copy";

export default function SiteFooter() {
  return (
    <footer className="mt-12 border-t border-line">
      <div className="mx-auto flex w-full max-w-[1400px] flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-5 text-[13px] text-ink3 sm:px-8">
        <span>A portfolio project. Not affiliated with Vimeo.</span>
        <a href={REPO_URL} className="font-semibold text-ink2 hover:text-accent">
          Source on GitHub
        </a>
      </div>
    </footer>
  );
}

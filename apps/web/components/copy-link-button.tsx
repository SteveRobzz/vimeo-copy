"use client";

import { useState } from "react";
import Icon from "./icons";

// Copies the current page URL to the clipboard.
export default function CopyLinkButton() {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      window.prompt("Copy this link:", window.location.href);
    }
  }

  return (
    <button
      onClick={copy}
      className="flex h-[40px] items-center gap-1.5 rounded-[9px] border border-line2 bg-white px-3.5 text-[13.5px] font-semibold transition hover:bg-panel"
    >
      <Icon name={copied ? "check" : "share"} size={15} />
      {copied ? "Link copied" : "Copy link"}
    </button>
  );
}

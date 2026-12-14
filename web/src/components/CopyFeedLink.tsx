"use client";

import { useState } from "react";
import { FEED_URL } from "@/lib/site";

export function CopyFeedLink() {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(FEED_URL);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable — the link is still selectable/visible below.
    }
  };

  return (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        gap: 12,
        background: "var(--gold-dark)",
        padding: "18px 20px",
      }}
    >
      <code
        style={{
          fontSize: 14,
          color: "var(--gold-cream)",
          flex: "1 1 260px",
          wordBreak: "break-all",
        }}
      >
        {FEED_URL}
      </code>
      <button
        type="button"
        onClick={handleCopy}
        className="btn-live"
        style={{ flexShrink: 0 }}
      >
        {copied ? "Copied!" : "Copy link"}
      </button>
    </div>
  );
}

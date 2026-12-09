"use client";

import { useState } from "react";
import { Check, Share2, ExternalLink } from "lucide-react";

interface ShareButtonProps {
  path: string;
  label?: string;
  shareText?: string;
  variant?: "primary" | "subtle" | "icon";
  showXShare?: boolean;
}

export function ShareButton({
  path,
  label = "URLをコピー",
  shareText,
  variant = "subtle",
  showXShare = false,
}: ShareButtonProps) {
  const [copied, setCopied] = useState(false);

  const getFullUrl = () => {
    if (typeof window === "undefined") return path;
    if (path.startsWith("http://") || path.startsWith("https://")) return path;
    return `${window.location.origin}${path.startsWith("/") ? path : `/${path}`}`;
  };

  const handleCopy = async () => {
    const url = getFullUrl();
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
      window.prompt("URLをコピーしてください:", url);
    }
  };

  const handleXShare = () => {
    const url = getFullUrl();
    const text = shareText ?? "新しく聞いた曲☆";
    const intentUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(
      text
    )}&url=${encodeURIComponent(url)}`;
    window.open(intentUrl, "_blank", "noopener,noreferrer");
  };

  const baseClass =
    variant === "primary"
      ? "inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-rose-500 to-fuchsia-600 px-3.5 py-2 text-xs font-semibold text-white shadow-md shadow-rose-500/20 transition hover:brightness-110 cursor-pointer"
      : variant === "icon"
      ? "inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-zinc-300 transition hover:bg-white/10 hover:text-white cursor-pointer"
      : "inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-zinc-200 transition hover:bg-white/10 hover:text-white cursor-pointer";

  return (
    <div className="inline-flex items-center gap-1.5">
      <button
        type="button"
        onClick={handleCopy}
        className={baseClass}
        title={label}
      >
        {copied ? (
          <>
            <Check className="h-3.5 w-3.5 text-emerald-400" />
            {variant !== "icon" && <span>コピーしました!</span>}
          </>
        ) : (
          <>
            <Share2 className="h-3.5 w-3.5" />
            {variant !== "icon" && <span>{label}</span>}
          </>
        )}
      </button>

      {showXShare && (
        <button
          type="button"
          onClick={handleXShare}
          className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-zinc-300 transition hover:bg-white/10 hover:text-white cursor-pointer"
          title="Xでシェア"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          <span>Xでシェア</span>
        </button>
      )}
    </div>
  );
}

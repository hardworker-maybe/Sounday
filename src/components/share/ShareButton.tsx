"use client";

import { useState } from "react";
import { Check, Share2, ExternalLink } from "lucide-react";

interface ShareButtonProps {
  path: string;
  label?: string;
  shareText?: string;
  variant?: "primary" | "subtle" | "icon";
  showXShare?: boolean;
  className?: string;
}

export function ShareButton({
  path,
  label = "URLをコピー",
  shareText,
  variant = "subtle",
  showXShare = false,
  className = "",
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
    const text = shareText ?? "Sounday";
    const intentUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(
      text
    )}&url=${encodeURIComponent(url)}`;
    window.open(intentUrl, "_blank", "noopener,noreferrer");
  };

  const baseClass =
    variant === "primary"
      ? "liquid-cta inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer"
      : variant === "icon"
      ? "liquid-pill inline-flex h-9 w-9 items-center justify-center rounded-xl text-white transition cursor-pointer"
      : "liquid-pill inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-2 text-xs font-medium text-white transition cursor-pointer";

  return (
    <div className={`inline-flex items-center gap-1.5 ${className}`}>
      <button
        type="button"
        onClick={handleCopy}
        className={`${baseClass} ${className ? "w-full" : ""}`}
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
          className="liquid-pill inline-flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-medium text-white transition cursor-pointer"
          title="Xでシェア"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          <span>Xでシェア</span>
        </button>
      )}
    </div>
  );
}

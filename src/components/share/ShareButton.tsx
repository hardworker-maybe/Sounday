"use client";

import { useState } from "react";
import { Check, Share2, ExternalLink } from "lucide-react";
import { useI18n } from "@/components/i18n/I18nProvider";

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
  label,
  shareText,
  variant = "subtle",
  showXShare = false,
  className = "",
}: ShareButtonProps) {
  const { t } = useI18n();
  const resolvedLabel = label ?? t("share.copyUrlDefault");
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
      window.prompt(t("share.copyUrlPrompt"), url);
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
      ? "liquid-cta inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-2.5 text-xs font-semibold cursor-pointer sm:py-2"
      : variant === "icon"
      ? "liquid-pill inline-flex h-9 w-9 items-center justify-center rounded-xl text-white transition cursor-pointer"
      : "liquid-pill inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-2.5 text-xs font-semibold text-white transition cursor-pointer sm:py-2";

  return (
    <div className={`inline-flex items-center gap-2 ${className}`}>
      <button
        type="button"
        onClick={handleCopy}
        className={`${baseClass} ${variant !== "icon" ? "flex-1 sm:flex-none" : ""}`}
        title={resolvedLabel}
      >
        {copied ? (
          <>
            <Check className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
            {variant !== "icon" && <span>{t("common.copied")}</span>}
          </>
        ) : (
          <>
            <Share2 className="h-3.5 w-3.5 shrink-0" />
            {variant !== "icon" && <span>{resolvedLabel}</span>}
          </>
        )}
      </button>

      {showXShare && (
        <button
          type="button"
          onClick={handleXShare}
          className="liquid-pill inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-2.5 text-xs font-semibold text-white transition cursor-pointer sm:flex-none sm:py-2"
          title={t("share.shareOnX")}
        >
          <ExternalLink className="h-3.5 w-3.5 shrink-0" />
          <span>{t("share.shareOnX")}</span>
        </button>
      )}
    </div>
  );
}

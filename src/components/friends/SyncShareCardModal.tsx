"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  Copy,
  Download,
  Loader2,
  RectangleHorizontal,
  RectangleVertical,
  Share2,
  Smartphone,
  Sparkles,
  X,
} from "lucide-react";
import {
  SYNC_CARD_THEMES,
  renderSyncCardToCanvas,
  type SyncCardAspect,
  type SyncCardPayload,
  type SyncCardTheme,
} from "@/lib/syncCardCanvas";
import { useTheme } from "@/components/theme/ThemeProvider";
import { useI18n } from "@/components/i18n/I18nProvider";

interface SyncShareCardModalProps {
  payload: SyncCardPayload | null;
  onClose: () => void;
}

export function SyncShareCardModal({
  payload,
  onClose,
}: SyncShareCardModalProps) {
  const { t } = useI18n();
  const { themeId: appThemeId, resolvedFontId } = useTheme();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [theme, setTheme] = useState<SyncCardTheme>("replay");
  const [aspect, setAspect] = useState<SyncCardAspect>("portrait");
  const [isRendering, setIsRendering] = useState(false);
  const [copiedImage, setCopiedImage] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const canNativeShareFile = useMemo(() => {
    if (
      typeof navigator !== "undefined" &&
      typeof navigator.share === "function" &&
      typeof navigator.canShare === "function"
    ) {
      try {
        const testFile = new File(["test"], "sync.png", { type: "image/png" });
        return navigator.canShare({ files: [testFile] });
      } catch {
        return false;
      }
    }
    return false;
  }, []);

  useEffect(() => {
    if (!payload) return;
    const defaultByAppTheme: Partial<Record<string, SyncCardTheme>> = {
      asahi: "frosted",
      yumekawa: "soft_wave",
      shinkai: "liquid",
    };
    const nextTheme = defaultByAppTheme[appThemeId] ?? "replay";
    queueMicrotask(() => {
      setTheme(nextTheme);
      setStatusMessage(null);
      setCopiedImage(false);
    });
  }, [payload, appThemeId]);

  useEffect(() => {
    if (!payload) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [payload, onClose]);

  useEffect(() => {
    if (!payload || !canvasRef.current) return;
    let cancelled = false;
    setIsRendering(true);

    const activeFontFamily =
      typeof document !== "undefined"
        ? getComputedStyle(document.body).fontFamily
        : undefined;

    renderSyncCardToCanvas(canvasRef.current, payload, {
      theme,
      aspect,
      fontFamily: activeFontFamily,
    })
      .catch((err) => {
        console.error("Failed to render sync card:", err);
      })
      .finally(() => {
        if (!cancelled) setIsRendering(false);
      });

    return () => {
      cancelled = true;
    };
  }, [payload, theme, aspect, resolvedFontId]);

  if (!payload) return null;

  const myName = payload.me.display_name || payload.me.username;
  const friendName = payload.friend.display_name || payload.friend.username;
  const fileName = `sounday-sync-${payload.friend.username}.png`;

  const canvasToBlob = (): Promise<Blob | null> =>
    new Promise((resolve) => {
      if (!canvasRef.current) return resolve(null);
      canvasRef.current.toBlob((blob) => resolve(blob), "image/png");
    });

  const handleDownload = async () => {
    const blob = await canvasToBlob();
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMessage(t("share.cardStatusPngSaved"));
  };

  const handleCopyImage = async () => {
    const blob = await canvasToBlob();
    if (!blob) return;
    if (
      typeof navigator !== "undefined" &&
      navigator.clipboard &&
      typeof ClipboardItem !== "undefined"
    ) {
      try {
        await navigator.clipboard.write([
          new ClipboardItem({ "image/png": blob }),
        ]);
        setCopiedImage(true);
        setStatusMessage(t("share.cardStatusImageCopied"));
        setTimeout(() => setCopiedImage(false), 2000);
        return;
      } catch {
        // fallback below
      }
    }
    setStatusMessage(t("share.cardStatusImageCopyUnsupported"));
  };

  const handleNativeShare = async () => {
    const blob = await canvasToBlob();
    if (!blob) return;
    const file = new File([blob], fileName, { type: "image/png" });
    try {
      await navigator.share({
        title: `${myName} & ${friendName} | Sounday`,
        text: `${myName} & ${friendName} ${payload.match.score}% ${t("share.hashtag")}`,
        files: [file],
      });
    } catch {
      // user cancelled
    }
  };

  const xShareText = `${myName} & ${friendName} ✨ ${payload.match.score}%\n${t("share.hashtag")}`;
  const xShareUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(xShareText)}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-md sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="liquid-glass-strong flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-t-[32px] sm:rounded-[32px]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
          <div className="flex items-center gap-2 text-sm font-extrabold text-white">
            <Sparkles className="h-4 w-4 text-rose-300" />
            <span>{t("friends.syncCardTitle")}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("common.close")}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white/80 transition hover:bg-white/20 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {/* Live Canvas Preview */}
          <div className="relative flex items-center justify-center rounded-2xl bg-black/30 p-3 ring-1 ring-white/10">
            <canvas
              ref={canvasRef}
              className="max-h-[42vh] w-auto max-w-full rounded-xl shadow-2xl"
            />
            {isRendering && (
              <div className="absolute inset-0 flex items-center justify-center rounded-2xl bg-black/35 backdrop-blur-[2px]">
                <Loader2 className="h-6 w-6 animate-spin text-rose-300" />
              </div>
            )}
          </div>

          {/* Style & Size Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              {SYNC_CARD_THEMES.map((item) => {
                const active = theme === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTheme(item.id)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                      active
                        ? "liquid-pill-active"
                        : "bg-white/10 text-white/75 hover:bg-white/18"
                    }`}
                  >
                    <span
                      className={`h-2.5 w-2.5 rounded-full bg-gradient-to-br ${item.swatch}`}
                    />
                    {item.name}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1 rounded-full bg-black/25 p-0.5 ring-1 ring-white/10">
              {(
                [
                  { id: "story", icon: Smartphone, label: "9:16" },
                  { id: "portrait", icon: RectangleVertical, label: "4:5" },
                  { id: "wide", icon: RectangleHorizontal, label: "16:9" },
                ] as const
              ).map((opt) => {
                const Icon = opt.icon;
                const active = aspect === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setAspect(opt.id)}
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold transition cursor-pointer ${
                      active
                        ? "liquid-pill-active"
                        : "text-white/65 hover:text-white"
                    }`}
                  >
                    <Icon className="h-3 w-3" />
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {statusMessage && (
            <p className="text-center text-[11px] font-semibold text-rose-200">
              {statusMessage}
            </p>
          )}

          {/* Action Buttons */}
          <div className="space-y-2">
            {canNativeShareFile && (
              <button
                type="button"
                onClick={handleNativeShare}
                className="liquid-cta flex w-full items-center justify-center gap-2 rounded-full py-2.5 text-xs font-bold text-white transition active:scale-[0.98] cursor-pointer"
              >
                <Share2 className="h-3.5 w-3.5" />
                {t("share.cardNativeShare")}
              </button>
            )}
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={handleDownload}
                className="liquid-pill flex items-center justify-center gap-1.5 rounded-full py-2 text-xs font-bold text-white transition hover:bg-white/20 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                {t("share.cardSavePng")}
              </button>
              <button
                type="button"
                onClick={handleCopyImage}
                className="liquid-pill flex items-center justify-center gap-1.5 rounded-full py-2 text-xs font-bold text-white transition hover:bg-white/20 cursor-pointer"
              >
                {copiedImage ? (
                  <Check className="h-3.5 w-3.5 text-emerald-300" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                {t("share.cardCopyImage")}
              </button>
              <a
                href={xShareUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="liquid-pill flex items-center justify-center gap-1.5 rounded-full py-2 text-xs font-bold text-white transition hover:bg-white/20"
              >
                <Share2 className="h-3.5 w-3.5" />
                {t("share.cardPostX")}
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

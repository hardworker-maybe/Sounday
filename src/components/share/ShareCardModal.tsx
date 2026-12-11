"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Check,
  Copy,
  Disc3,
  Download,
  ExternalLink,
  Image as ImageIcon,
  Link2,
  Loader2,
  Palette,
  RectangleHorizontal,
  RectangleVertical,
  Share2,
  Smartphone,
  Sparkles,
  Type,
  X,
} from "lucide-react";
import {
  SHARE_CARD_THEMES,
  buildSnsShareText,
  renderShareCardToCanvas,
  type ShareCardAspect,
  type ShareCardPayload,
  type ShareCardTheme,
} from "@/lib/shareCardCanvas";
import { useTheme } from "@/components/theme/ThemeProvider";
import { useI18n } from "@/components/i18n/I18nProvider";

interface ShareCardModalProps {
  payload: ShareCardPayload | null;
  sharePath?: string;
  onClose: () => void;
}

export function ShareCardModal({
  payload,
  sharePath,
  onClose,
}: ShareCardModalProps) {
  const { t } = useI18n();
  const { themeId: appThemeId, resolvedFontId } = useTheme();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [theme, setTheme] = useState<ShareCardTheme>("replay");
  const [aspect, setAspect] = useState<ShareCardAspect>("story");
  const [featuredSongId, setFeaturedSongId] = useState<string | null>(null);
  const [singleOnly, setSingleOnly] = useState(false);
  const [useAutoColor, setUseAutoColor] = useState(true);
  const [useThemeFont, setUseThemeFont] = useState(true);
  const [showDate, setShowDate] = useState(true);
  const [showUsername, setShowUsername] = useState(true);
  const [showRating, setShowRating] = useState(true);
  const [showMemo, setShowMemo] = useState(true);
  const [showWaveform, setShowWaveform] = useState(true);

  const [isRendering, setIsRendering] = useState(false);
  const canNativeShareFile = useMemo(() => {
    if (
      typeof navigator !== "undefined" &&
      typeof navigator.share === "function" &&
      typeof navigator.canShare === "function"
    ) {
      try {
        const testFile = new File(["test"], "card.png", { type: "image/png" });
        return navigator.canShare({ files: [testFile] });
      } catch {
        return false;
      }
    }
    return false;
  }, []);
  const [copiedState, setCopiedState] = useState<
    null | "image" | "text" | "url"
  >(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const shareText = useMemo(
    () =>
      payload
        ? buildSnsShareText(payload, {
            hashtag: t("share.hashtag"),
            postDayHeader: (title, count) =>
              t("share.postDayHeader", { title, count }),
            postPeriodHeader: (title) =>
              t("share.postPeriodHeader", { title }),
            postPeriodTotals: (songs, days) =>
              t("share.postPeriodTotals", { songs, days }),
            postAndMore: (count) => t("share.postAndMore", { count }),
          })
        : "",
    [payload, t]
  );

  // Reset featuredSongId and sync default card theme with app theme whenever payload opens
  useEffect(() => {
    if (!payload) return;
    const withArt = payload.songs.find((s) => Boolean(s.artwork_url));
    const nextId = withArt?.id ?? payload.songs[0]?.id ?? null;
    const defaultByAppTheme: Partial<Record<string, ShareCardTheme>> = {
      yurucafe: "cafe",
      asahi: "frosted",
      yumekawa: "soft_wave",
      kissa: "vinyl",
      retro: "game",
    };
    const nextCardTheme = defaultByAppTheme[appThemeId] ?? "replay";
    queueMicrotask(() => {
      setFeaturedSongId(nextId);
      setSingleOnly(false);
      setTheme(nextCardTheme);
    });
  }, [payload, appThemeId]);

  // Esc key closes modal
  useEffect(() => {
    if (!payload) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [payload, onClose]);

  // Render canvas whenever any customization changes
  useEffect(() => {
    if (!payload || !canvasRef.current) return;
    let cancelled = false;
    setIsRendering(true);

    const activeFontFamily =
      useThemeFont && typeof document !== "undefined"
        ? getComputedStyle(document.body).fontFamily
        : undefined;

    const effectivePayload: ShareCardPayload =
      singleOnly && payload.mode !== "single"
        ? (() => {
            const picked =
              payload.songs.find((s) => s.id === featuredSongId) ??
              payload.songs[0];
            return picked
              ? {
                  ...payload,
                  mode: "single",
                  songs: [picked],
                  title: picked.title,
                  subtitle: picked.artist ?? undefined,
                  dateLabel: picked.listened_date,
                }
              : payload;
          })()
        : payload;

    renderShareCardToCanvas(canvasRef.current, effectivePayload, {
      theme,
      aspect,
      featuredSongId,
      useAutoColor,
      showDate,
      showUsername,
      showRating,
      showMemo,
      showWaveform,
      fontFamily: activeFontFamily,
      labels: {
        statSongs: t("share.canvasStatSongs"),
        statSongsValue: (count) => t("share.canvasStatSongsValue", { count }),
        statDays: t("share.canvasStatDays"),
        statDaysValue: (count) => t("share.canvasStatDaysValue", { count }),
        statAvg: t("share.canvasStatAvg"),
      },
    })
      .catch((err) => {
        console.error("Failed to render share card:", err);
      })
      .finally(() => {
        if (!cancelled) setIsRendering(false);
      });

    return () => {
      cancelled = true;
    };
  }, [
    payload,
    theme,
    aspect,
    featuredSongId,
    singleOnly,
    useAutoColor,
    useThemeFont,
    showDate,
    showUsername,
    showRating,
    showMemo,
    showWaveform,
    resolvedFontId,
    t,
  ]);

  if (!payload) return null;

  const getFullShareUrl = () => {
    if (!sharePath || typeof window === "undefined") return "";
    if (sharePath.startsWith("http")) return sharePath;
    return `${window.location.origin}${
      sharePath.startsWith("/") ? sharePath : `/${sharePath}`
    }`;
  };

  const flashCopied = (type: "image" | "text" | "url", msg?: string) => {
    setCopiedState(type);
    if (msg) setStatusMessage(msg);
    setTimeout(() => {
      setCopiedState((prev) => (prev === type ? null : prev));
      setStatusMessage(null);
    }, 2400);
  };

  const getFileName = () => {
    const safeTitle = payload.title
      .replace(/[\\/:*?"<>|]/g, "_")
      .slice(0, 40);
    return `music-log_${safeTitle}_${theme}_${aspect}.png`;
  };

  const handleNativeShare = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/png")
      );
      if (!blob) throw new Error("Blob failed");
      const file = new File([blob], getFileName(), { type: "image/png" });
      await navigator.share({
        title: `Sounday - ${payload.title}`,
        text: shareText,
        files: [file],
      });
    } catch (err) {
      if ((err as Error).name !== "AbortError") {
        handleDownloadPng();
      }
    }
  };

  const handleDownloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL("image/png");
    const link = document.createElement("a");
    link.download = getFileName();
    link.href = dataUrl;
    link.click();
    setStatusMessage(t("share.cardStatusPngSaved"));
    setTimeout(() => setStatusMessage(null), 2400);
  };

  const handleCopyImage = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/png")
      );
      if (!blob) throw new Error("Blob generation failed");
      if (typeof ClipboardItem === "undefined" || !navigator.clipboard?.write) {
        throw new Error("Clipboard image copy unsupported");
      }
      await navigator.clipboard.write([
        new ClipboardItem({ "image/png": blob }),
      ]);
      flashCopied("image", t("share.cardStatusImageCopied"));
    } catch {
      setStatusMessage(t("share.cardStatusImageCopyUnsupported"));
      setTimeout(() => setStatusMessage(null), 3200);
    }
  };

  const handleCopyText = async () => {
    const fullUrl = getFullShareUrl();
    const textToCopy = fullUrl ? `${shareText}\n${fullUrl}` : shareText;
    try {
      await navigator.clipboard.writeText(textToCopy);
      flashCopied("text", t("share.cardStatusTextCopied"));
    } catch {
      window.prompt(t("share.copyTextPrompt"), textToCopy);
    }
  };

  const handleCopyUrl = async () => {
    const fullUrl = getFullShareUrl();
    if (!fullUrl) return;
    try {
      await navigator.clipboard.writeText(fullUrl);
      flashCopied("url", t("share.cardStatusUrlCopied"));
    } catch {
      window.prompt(t("share.copyUrlPrompt"), fullUrl);
    }
  };

  const handlePostToX = () => {
    const fullUrl = getFullShareUrl();
    const urlParam = fullUrl ? `&url=${encodeURIComponent(fullUrl)}` : "";
    const intent = `https://twitter.com/intent/tweet?text=${encodeURIComponent(
      shareText
    )}${urlParam}`;
    window.open(intent, "_blank", "noopener,noreferrer");
  };

  const getLocalizedCardTheme = (
    item: (typeof SHARE_CARD_THEMES)[number]
  ): { name: string; desc: string } => {
    switch (item.id) {
      case "replay":
        return { name: item.name, desc: t("share.styleAuraDesc") };
      case "wrapped":
        return { name: item.name, desc: t("share.stylePosterDesc") };
      case "liquid":
        return { name: item.name, desc: t("share.styleGlassDesc") };
      case "poster":
        return { name: item.name, desc: t("share.styleEditorialDesc") };
      case "frosted":
        return { name: item.name, desc: t("share.styleFrostedDesc") };
      case "cafe":
        return { name: item.name, desc: t("share.styleCreamDesc") };
      case "soft_wave":
        return { name: item.name, desc: t("share.styleRibbonDesc") };
      case "receipt":
        return { name: item.name, desc: t("share.styleReceiptDesc") };
      case "vinyl":
        return {
          name: t("share.styleVinylName"),
          desc: t("share.styleVinylDesc"),
        };
      case "game":
        return {
          name: t("share.styleRetroName"),
          desc: t("share.styleRetroDesc"),
        };
      default:
        return { name: item.name, desc: item.desc };
    }
  };

  const toggleItems = [
    {
      key: "date",
      label: t("share.cardToggleDate"),
      value: showDate,
      toggle: () => setShowDate((v) => !v),
    },
    {
      key: "username",
      label: t("share.cardToggleUsername"),
      value: showUsername,
      toggle: () => setShowUsername((v) => !v),
    },
    {
      key: "rating",
      label: t("share.cardToggleRating"),
      value: showRating,
      toggle: () => setShowRating((v) => !v),
    },
    ...(payload.mode === "single"
      ? [
          {
            key: "memo",
            label: t("share.cardToggleMemo"),
            value: showMemo,
            toggle: () => setShowMemo((v) => !v),
          },
        ]
      : []),
    ...(theme !== "receipt"
      ? [
          {
            key: "waveform",
            label: t("share.cardToggleWave"),
            value: showWaveform,
            toggle: () => setShowWaveform((v) => !v),
          },
        ]
      : []),
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 backdrop-blur-md sm:items-center sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-card-studio-title"
    >
      <div
        className="liquid-sheet relative flex max-h-[94dvh] w-full max-w-5xl flex-col overflow-hidden rounded-t-[32px] sm:rounded-[32px] lg:flex-row"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile Header Bar */}
        <div className="flex shrink-0 items-center justify-between border-b border-white/10 px-4 py-3 lg:hidden">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1 text-[10px] font-bold tracking-wider text-rose-300 uppercase">
              <Sparkles className="h-3 w-3" />
              SHARE CARD STUDIO
            </div>
            <h2
              id="share-card-studio-title"
              className="truncate text-sm font-bold text-white"
            >
              {payload.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("common.close")}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-white/80 transition hover:bg-white/20 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Desktop Close button */}
        <button
          type="button"
          onClick={onClose}
          aria-label={t("common.close")}
          className="absolute top-4 right-4 z-20 hidden h-9 w-9 items-center justify-center rounded-full bg-black/45 text-white/80 backdrop-blur-md transition hover:bg-black/75 hover:text-white cursor-pointer lg:flex"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Preview Stage */}
        <div className="relative flex shrink-0 items-center justify-center overflow-hidden bg-black/45 px-4 py-4 sm:p-6 lg:flex-1 lg:p-8">
          <div className="relative flex items-center justify-center">
            <canvas
              ref={canvasRef}
              className="max-h-[34dvh] max-w-full rounded-2xl shadow-2xl ring-1 ring-white/20 sm:max-h-[42dvh] lg:max-h-[80vh]"
              style={{ width: "auto", height: "auto" }}
            />
            {isRendering && (
              <div className="absolute inset-0 flex items-center justify-center rounded-2xl bg-black/40 backdrop-blur-xs">
                <div className="inline-flex items-center gap-2 rounded-full bg-black/75 px-3.5 py-1.5 text-xs font-semibold text-white">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-rose-400" />
                  {t("share.cardGenerating")}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Controls Panel */}
        <div className="flex w-full flex-1 flex-col justify-between overflow-y-auto border-t border-white/12 p-4 pb-6 sm:p-6 lg:w-[390px] lg:flex-none lg:border-t-0 lg:border-l">
          <div className="space-y-4">
            {/* Desktop Header */}
            <div className="hidden lg:block">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-2.5 py-0.5 text-[11px] font-bold text-rose-200 ring-1 ring-white/15">
                <Sparkles className="h-3 w-3" />
                SHARE CARD STUDIO
              </div>
              <h2 className="mt-2 text-lg font-bold text-white">
                {t("share.cardCustomTitle")}
              </h2>
            </div>

            {/* 1. Card Style Picker (5 Styles) */}
            <div>
              <label className="mb-1.5 block text-[11px] font-semibold tracking-wider text-white/55 uppercase">
                {t("share.cardStyleHeading")}
              </label>
              <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1 lg:grid lg:grid-cols-2 lg:overflow-visible">
                {SHARE_CARD_THEMES.filter((item) => item.category === "common").map(
                  (item) => {
                    const active = theme === item.id;
                    const localized = getLocalizedCardTheme(item);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setTheme(item.id)}
                        className={`flex shrink-0 items-center gap-2 rounded-2xl border p-2 text-left transition cursor-pointer ${
                          active
                            ? "liquid-pill-active shadow-md"
                            : "border-white/12 bg-white/[0.04] text-white/75 hover:bg-white/[0.09]"
                        }`}
                      >
                        <span
                          className={`h-7 w-7 shrink-0 rounded-xl bg-gradient-to-br ${item.swatch} ring-1 ring-black/15`}
                        />
                        <div className="min-w-0">
                          <div className="truncate text-xs font-bold">
                            {localized.name}
                          </div>
                          <div className="hidden truncate text-[10px] opacity-65 sm:block">
                            {localized.desc}
                          </div>
                        </div>
                      </button>
                    );
                  }
                )}
              </div>

              <div className="mt-2.5 mb-1.5 text-[10px] font-semibold tracking-wider text-white/45 uppercase">
                {t("share.cardSpecialHeading")}
              </div>
              <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1 lg:grid lg:grid-cols-3 lg:overflow-visible">
                {SHARE_CARD_THEMES.filter(
                  (item) => item.category === "special"
                ).map((item) => {
                  const active = theme === item.id;
                  const localized = getLocalizedCardTheme(item);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setTheme(item.id)}
                      className={`flex shrink-0 items-center gap-2 rounded-2xl border p-2 text-left transition cursor-pointer ${
                        active
                          ? "liquid-pill-active shadow-md"
                          : "border-white/12 bg-white/[0.04] text-white/75 hover:bg-white/[0.09]"
                      }`}
                    >
                      <span
                        className={`h-6 w-6 shrink-0 rounded-lg bg-gradient-to-br ${item.swatch} ring-1 ring-black/15`}
                      />
                      <div className="min-w-0">
                        <div className="truncate text-xs font-bold">
                          {localized.name}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Aspect Ratio Picker (9:16 Story / 4:5 Post / 16:9 Wide) */}
            <div>
              <label className="mb-1.5 block text-[11px] font-semibold tracking-wider text-white/55 uppercase">
                {t("share.cardSizeHeading")}
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => setAspect("story")}
                  className={`flex items-center justify-center gap-1 rounded-full py-2 text-[11px] font-bold transition cursor-pointer ${
                    aspect === "story"
                      ? "liquid-pill-active"
                      : "liquid-pill text-white/80"
                  }`}
                >
                  <Smartphone className="h-3.5 w-3.5" />
                  9:16
                </button>
                <button
                  type="button"
                  onClick={() => setAspect("portrait")}
                  className={`flex items-center justify-center gap-1 rounded-full py-2 text-[11px] font-bold transition cursor-pointer ${
                    aspect === "portrait"
                      ? "liquid-pill-active"
                      : "liquid-pill text-white/80"
                  }`}
                >
                  <RectangleVertical className="h-3.5 w-3.5" />
                  4:5
                </button>
                <button
                  type="button"
                  onClick={() => setAspect("wide")}
                  className={`flex items-center justify-center gap-1 rounded-full py-2 text-[11px] font-bold transition cursor-pointer ${
                    aspect === "wide"
                      ? "liquid-pill-active"
                      : "liquid-pill text-white/80"
                  }`}
                >
                  <RectangleHorizontal className="h-3.5 w-3.5" />
                  16:9
                </button>
              </div>
            </div>

            {/* 3. Featured Song / Cover Picker (for Day & Month cards) */}
            {payload.mode !== "single" && payload.songs.length > 1 && (
              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label className="block text-[11px] font-semibold tracking-wider text-white/55 uppercase">
                    {singleOnly
                      ? t("share.cardPickSingle")
                      : t("share.cardPickFeatured")}
                  </label>
                  <button
                    type="button"
                    onClick={() => setSingleOnly((v) => !v)}
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold transition cursor-pointer ${
                      singleOnly
                        ? "liquid-pill-active"
                        : "bg-white/10 text-white/65 hover:bg-white/15"
                    }`}
                  >
                    {singleOnly
                      ? t("share.cardSingleOnlyActive")
                      : t("share.cardSingleOnlyToggle")}
                  </button>
                </div>
                <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
                  {payload.songs.slice(0, 12).map((s) => {
                    const active = featuredSongId === s.id;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setFeaturedSongId(s.id)}
                        title={s.title}
                        className={`flex shrink-0 items-center gap-1.5 rounded-full border p-1 pr-2.5 text-left transition cursor-pointer ${
                          active
                            ? "border-white/70 bg-white/20 text-white"
                            : "border-white/12 bg-white/[0.04] text-white/70 hover:bg-white/10"
                        }`}
                      >
                        <div className="h-6 w-6 shrink-0 overflow-hidden rounded-full bg-black/40">
                          {s.artwork_url ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={s.artwork_url}
                              alt={s.title}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center">
                              <Disc3 className="h-3.5 w-3.5 text-white/60" />
                            </div>
                          )}
                        </div>
                        <span className="max-w-[90px] truncate text-[11px] font-semibold">
                          {s.title}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 4. Auto Color + Font Mode + Display Item Toggles */}
            <div>
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1.5">
                <span className="text-[11px] font-semibold tracking-wider text-white/55 uppercase">
                  {t("share.cardCustomizeHeading")}
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setUseThemeFont((v) => !v)}
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold transition cursor-pointer ${
                      useThemeFont
                        ? "bg-sky-500/25 text-sky-200 ring-1 ring-sky-400/45"
                        : "bg-white/10 text-white/55"
                    }`}
                  >
                    <Type className="h-3 w-3" />
                    {t("share.cardFontLabel", {
                      mode: useThemeFont
                        ? t("share.cardFontTheme")
                        : t("share.cardFontDefault"),
                    })}
                  </button>
                  {theme !== "receipt" && (
                    <button
                      type="button"
                      onClick={() => setUseAutoColor((v) => !v)}
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold transition cursor-pointer ${
                        useAutoColor
                          ? "bg-rose-500/25 text-rose-200 ring-1 ring-rose-400/45"
                          : "bg-white/10 text-white/55"
                      }`}
                    >
                      <Palette className="h-3 w-3" />
                      {t("share.cardAutoColor", {
                        state: useAutoColor ? "ON" : "OFF",
                      })}
                    </button>
                  )}
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {toggleItems.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={item.toggle}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                      item.value
                        ? "liquid-pill-active"
                        : "bg-white/[0.06] text-white/55 hover:bg-white/12 hover:text-white/85"
                    }`}
                  >
                    {item.value ? "✓ " : ""}
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* 5. Primary Image Export Actions */}
            <div className="space-y-2 pt-1">
              {canNativeShareFile && (
                <button
                  type="button"
                  onClick={handleNativeShare}
                  disabled={isRendering}
                  className="liquid-cta flex w-full items-center justify-center gap-2 rounded-full py-3 text-sm font-bold text-white disabled:opacity-50 cursor-pointer"
                >
                  <Share2 className="h-4 w-4" />
                  {t("share.cardNativeShare")}
                </button>
              )}

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleDownloadPng}
                  disabled={isRendering}
                  className={`flex items-center justify-center gap-1.5 rounded-full py-2.5 text-xs font-bold transition disabled:opacity-50 cursor-pointer ${
                    canNativeShareFile
                      ? "liquid-pill text-white"
                      : "liquid-cta col-span-2 py-3 text-sm text-white"
                  }`}
                >
                  <Download className="h-4 w-4" />
                  {t("share.cardSavePng")}
                </button>

                <button
                  type="button"
                  onClick={handleCopyImage}
                  disabled={isRendering}
                  className={`liquid-pill flex items-center justify-center gap-1.5 rounded-full py-2.5 text-xs font-semibold text-white disabled:opacity-50 cursor-pointer ${
                    canNativeShareFile ? "" : "col-span-2"
                  }`}
                >
                  {copiedState === "image" ? (
                    <>
                      <Check className="h-4 w-4 text-emerald-400" />
                      {t("common.copiedShort")}
                    </>
                  ) : (
                    <>
                      <ImageIcon className="h-4 w-4" />
                      {t("share.cardCopyImage")}
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* 6. Text & URL Share */}
            <div className="border-t border-white/10 pt-3">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleCopyText}
                  className="liquid-pill flex items-center justify-center gap-1.5 rounded-full px-3 py-2 text-xs font-medium text-white cursor-pointer"
                >
                  {copiedState === "text" ? (
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {t("share.cardPostText")}
                </button>

                <button
                  type="button"
                  onClick={handlePostToX}
                  className="liquid-pill flex items-center justify-center gap-1.5 rounded-full px-3 py-2 text-xs font-medium text-white cursor-pointer"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  {t("share.cardPostX")}
                </button>
              </div>

              {sharePath && (
                <div className="mt-2 flex gap-2">
                  <button
                    type="button"
                    onClick={handleCopyUrl}
                    className="liquid-pill flex flex-1 items-center justify-center gap-1.5 rounded-full px-3 py-2 text-xs font-medium text-white cursor-pointer"
                  >
                    {copiedState === "url" ? (
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                    ) : (
                      <Link2 className="h-3.5 w-3.5" />
                    )}
                    {t("share.cardCopyShareUrl")}
                  </button>
                  <Link
                    href={sharePath}
                    className="liquid-pill inline-flex items-center justify-center gap-1 rounded-full px-3.5 py-2 text-xs font-medium text-white/90"
                  >
                    {t("common.open")}
                    <ExternalLink className="h-3 w-3" />
                  </Link>
                </div>
              )}
            </div>

            {statusMessage && (
              <p className="rounded-full bg-emerald-500/20 px-3 py-2 text-center text-xs font-semibold text-emerald-200 ring-1 ring-emerald-400/30">
                {statusMessage}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

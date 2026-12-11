"use client";

import { useEffect, useState } from "react";
import {
  Calendar,
  ChevronDown,
  ChevronUp,
  Disc3,
  Globe,
  Lock,
  Music2,
  Pencil,
  Sparkles,
  Star,
  Trash2,
  X,
  Loader2,
} from "lucide-react";
import { useI18n } from "@/components/i18n/I18nProvider";
import { getItunesCountryForLocale } from "@/lib/i18n/config";
import type { ITunesTrack, SongLog, SongLogInput } from "@/types/song";
import { AudioPreviewPlayer } from "./AudioPreviewPlayer";
import { ShareButton } from "@/components/share/ShareButton";
import { useTheme } from "@/components/theme/ThemeProvider";

interface SongDetailModalProps {
  song: SongLog | null;
  readOnly?: boolean;
  onClose: () => void;
  onEdit?: (song: SongLog) => void;
  onDelete?: (id: string) => Promise<void> | void;
  onQuickEnrich?: (
    song: SongLog,
    patch: Partial<SongLogInput>
  ) => Promise<void> | void;
  onOpenShareCard?: (song: SongLog) => void;
}

export function SongDetailModal({
  song,
  readOnly = false,
  onClose,
  onEdit,
  onDelete,
  onQuickEnrich,
  onOpenShareCard,
}: SongDetailModalProps) {
  const { locale, t } = useI18n();
  const { theme } = useTheme();
  const [showDeepMemo, setShowDeepMemo] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isEnriching, setIsEnriching] = useState(false);
  const [enrichMessage, setEnrichMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!song) return;
    queueMicrotask(() => {
      setConfirmDelete(false);
      setEnrichMessage(null);
      setShowDeepMemo(Boolean(song.bpm || song.musical_key));
    });

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [song, onClose]);

  if (!song) return null;

  const queryTerm = encodeURIComponent(
    song.artist ? `${song.title} ${song.artist}` : song.title
  );
  const youtubeUrl = `https://www.youtube.com/results?search_query=${queryTerm}`;
  const spotifyUrl = `https://open.spotify.com/search/${queryTerm}`;
  const appleMusicCountry = getItunesCountryForLocale(locale).toLowerCase();
  const appleMusicUrl =
    song.external_url ||
    `https://music.apple.com/${appleMusicCountry}/search?term=${queryTerm}`;

  const handleDelete = async () => {
    if (!onDelete) return;
    setIsDeleting(true);
    try {
      await onDelete(song.id);
      onClose();
    } finally {
      setIsDeleting(false);
    }
  };

  const handleAutoFetchITunes = async () => {
    if (!onQuickEnrich) return;
    setIsEnriching(true);
    setEnrichMessage(null);
    try {
      const q = song.artist ? `${song.title} ${song.artist}` : song.title;
      const res = await fetch(`/api/itunes?q=${encodeURIComponent(q)}&limit=1`);
      const data = (await res.json()) as { results?: ITunesTrack[] };
      const best = data.results?.[0];
      if (!best) {
        setEnrichMessage(t("detail.enrichNotFound"));
        return;
      }
      await onQuickEnrich(song, {
        artist: song.artist || best.artist,
        artwork_url: best.artworkUrl || song.artwork_url,
        preview_url: best.previewUrl || song.preview_url,
        external_url: best.externalUrl || song.external_url,
      });
      setEnrichMessage(t("detail.enrichSuccess"));
    } catch {
      setEnrichMessage(t("detail.enrichError"));
    } finally {
      setIsEnriching(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-md sm:items-center sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="song-detail-title"
    >
      <div
        className="liquid-sheet relative max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-t-[32px] sm:rounded-[32px]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Ambient backdrop */}
        {song.artwork_url && (
          <div className="pointer-events-none absolute inset-x-0 top-0 h-56 overflow-hidden rounded-t-3xl">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={song.artwork_url}
              alt=""
              className={`h-full w-full scale-125 object-cover blur-3xl ${
                theme.mode === "light" ? "opacity-14" : "opacity-30"
              }`}
            />
            <div
              className={`absolute inset-0 bg-gradient-to-b ${
                theme.mode === "light"
                  ? "from-white/30 via-white/75 to-white"
                  : "from-black/20 via-[#111119]/70 to-[#111119]"
              }`}
            />
          </div>
        )}

        {/* Close button */}
        <button
          type="button"
          onClick={onClose}
          aria-label={t("common.close")}
          className="absolute top-4 right-4 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black/45 text-zinc-300 backdrop-blur-md transition hover:bg-black/70 hover:text-white cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="relative p-6 sm:p-7">
          {/* Header: Artwork + Main Info */}
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end">
            <div className="mx-auto h-40 w-40 shrink-0 overflow-hidden rounded-2xl border border-white/15 bg-zinc-900 shadow-2xl sm:mx-0">
              {song.artwork_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={song.artwork_url}
                  alt={`${song.title} artwork`}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-rose-500/30 via-fuchsia-600/20 to-indigo-600/30">
                  <Disc3 className="h-14 w-14 text-white/60" />
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1 text-center sm:text-left">
              <div className="mb-2 flex flex-wrap items-center justify-center gap-2 text-xs text-zinc-400 sm:justify-start">
                <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-0.5 text-zinc-200">
                  <Calendar className="h-3 w-3 text-rose-400" />
                  {song.listened_date}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-white/[0.06] px-2.5 py-0.5 text-zinc-300">
                  {song.is_public ? (
                    <>
                      <Globe className="h-3 w-3 text-emerald-400" />
                      {t("detail.publicBadge")}
                    </>
                  ) : (
                    <>
                      <Lock className="h-3 w-3 text-zinc-400" />
                      {t("detail.privateBadge")}
                    </>
                  )}
                </span>
              </div>

              <h2
                id="song-detail-title"
                className="text-2xl font-bold tracking-tight text-white"
              >
                {song.title}
              </h2>
              <p className="mt-1 text-base text-zinc-300">
                {song.artist || t("common.artistUnset")}
              </p>

              {/* Star rating */}
              <div className="mt-3 flex items-center justify-center gap-1 sm:justify-start">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={`h-4 w-4 ${
                      song.rating && star <= song.rating
                        ? "fill-amber-400 text-amber-400"
                        : "text-zinc-700"
                    }`}
                  />
                ))}
                <span className="ml-1.5 text-xs text-zinc-400">
                  {song.rating ? `${song.rating}.0 / 5.0` : t("detail.unrated")}
                </span>
              </div>
            </div>
          </div>

          {/* Audio Preview or Quick Enrich */}
          <div className="mt-6">
            {song.preview_url ? (
              <AudioPreviewPlayer
                previewUrl={song.preview_url}
                title={song.title}
              />
            ) : !readOnly && onQuickEnrich ? (
              <div className="flex flex-col items-center justify-between gap-3 rounded-2xl border border-dashed border-white/15 bg-white/[0.02] p-4 sm:flex-row">
                <div className="text-xs text-zinc-400">
                  {t("detail.missingArtworkNotice")}
                </div>
                <button
                  type="button"
                  onClick={handleAutoFetchITunes}
                  disabled={isEnriching}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-rose-500/20 px-3.5 py-2 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/30 disabled:opacity-50 cursor-pointer"
                >
                  {isEnriching ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" />
                  )}
                  {t("detail.fetchFromItunes")}
                </button>
              </div>
            ) : null}

            {enrichMessage && (
              <p className="mt-2 text-xs text-rose-300">{enrichMessage}</p>
            )}
          </div>

          {/* Tags */}
          {song.tags.length > 0 && (
            <div className="mt-5 flex flex-wrap gap-1.5">
              {song.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-white/10 bg-white/[0.05] px-3 py-1 text-xs text-zinc-200"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}

          {/* Memo */}
          <div className="mt-5 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <h3 className="mb-1.5 text-xs font-semibold tracking-wider text-zinc-400 uppercase">
              {t("detail.memoHeading")}
            </h3>
            {song.memo ? (
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-zinc-200">
                {song.memo}
              </p>
            ) : (
              <p className="text-sm text-zinc-500">
                {t("detail.noMemo")}
                {!readOnly && ` ${t("detail.noMemoHint")}`}
              </p>
            )}
          </div>

          {/* Collapsible Deep Memo (BPM / Key) */}
          <div className="mt-4 overflow-hidden rounded-2xl border border-white/10 bg-white/[0.02]">
            <button
              type="button"
              onClick={() => setShowDeepMemo((v) => !v)}
              className="flex w-full items-center justify-between px-4 py-3 text-xs font-semibold text-zinc-300 transition hover:bg-white/[0.03] cursor-pointer"
            >
              <span className="inline-flex items-center gap-1.5">
                <Music2 className="h-3.5 w-3.5 text-fuchsia-400" />
                {t("detail.deepDiveHeading")}
              </span>
              {showDeepMemo ? (
                <ChevronUp className="h-4 w-4 text-zinc-400" />
              ) : (
                <ChevronDown className="h-4 w-4 text-zinc-400" />
              )}
            </button>

            {showDeepMemo && (
              <div className="grid grid-cols-2 gap-3 border-t border-white/10 px-4 py-3.5 text-sm">
                <div className="rounded-xl bg-white/[0.03] p-3">
                  <div className="text-[11px] text-zinc-400">BPM</div>
                  <div className="mt-0.5 font-semibold text-zinc-100 tabular-nums">
                    {song.bpm ? `${song.bpm} BPM` : t("common.unset")}
                  </div>
                </div>
                <div className="rounded-xl bg-white/[0.03] p-3">
                  <div className="text-[11px] text-zinc-400">
                    {t("detail.keyLabel")}
                  </div>
                  <div className="mt-0.5 font-semibold text-zinc-100">
                    {song.musical_key || t("common.unset")}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* External Links */}
          <div className="mt-5">
            <h3 className="mb-2 text-xs font-semibold tracking-wider text-zinc-400 uppercase">
              {t("detail.openExternal")}
            </h3>
            <div className="grid grid-cols-3 gap-2">
              <a
                href={appleMusicUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-rose-500/25 bg-rose-500/10 px-2 py-2.5 text-[11px] font-semibold text-rose-200 transition hover:bg-rose-500/20 sm:px-3 sm:text-xs"
              >
                <svg
                  className="h-3.5 w-3.5 shrink-0 fill-current"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path d="M19.5 3.25a.75.75 0 0 0-.84-.16l-9.5 3.16a.75.75 0 0 0-.51.71v8.87a3.25 3.25 0 1 0 1.5 2.74V11.2l8-2.66v5.29a3.25 3.25 0 1 0 1.5 2.74V3.87a.75.75 0 0 0-.15-.62Z" />
                </svg>
                <span>Apple Music</span>
              </a>
              <a
                href={youtubeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-red-500/25 bg-red-500/10 px-2 py-2.5 text-[11px] font-semibold text-red-200 transition hover:bg-red-500/20 sm:px-3 sm:text-xs"
              >
                <svg
                  className="h-3.5 w-3.5 shrink-0 fill-current"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path d="M21.58 7.19a2.75 2.75 0 0 0-1.94-1.95C17.93 4.75 12 4.75 12 4.75s-5.93 0-7.64.49a2.75 2.75 0 0 0-1.94 1.95C1.93 8.91 1.93 12 1.93 12s0 3.09.49 4.81a2.75 2.75 0 0 0 1.94 1.95c1.71.49 7.64.49 7.64.49s5.93 0 7.64-.49a2.75 2.75 0 0 0 1.94-1.95c.49-1.72.49-4.81.49-4.81s0-3.09-.49-4.81ZM10 15.1V8.9l5.2 3.1-5.2 3.1Z" />
                </svg>
                <span>YouTube</span>
              </a>
              <a
                href={spotifyUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-2 py-2.5 text-[11px] font-semibold text-emerald-200 transition hover:bg-emerald-500/20 sm:px-3 sm:text-xs"
              >
                <svg
                  className="h-3.5 w-3.5 shrink-0 fill-current"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2Zm4.58 14.43a.74.74 0 0 1-1.03.24c-2.82-1.72-6.37-2.11-10.55-1.16a.75.75 0 0 1-.33-1.46c4.57-1.05 8.49-.6 11.67 1.34a.75.75 0 0 1 .24 1.04Zm1.22-2.72a.93.93 0 0 1-1.29.31c-3.23-1.98-8.15-2.56-11.97-1.4a.94.94 0 1 1-.54-1.8c4.36-1.32 9.78-.68 13.49 1.6a.94.94 0 0 1 .31 1.29Zm.11-2.83C14.04 8.58 7.66 8.37 3.96 9.5a1.12 1.12 0 1 1-.65-2.15c4.24-1.29 11.3-1.04 15.74 1.6a1.12 1.12 0 0 1-1.14 1.93Z" />
                </svg>
                <span>Spotify</span>
              </a>
            </div>
          </div>

          {/* Action Bar */}
          <div className="mt-6 flex flex-col gap-2.5 border-t border-white/10 pt-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
              {onOpenShareCard && (
                <button
                  type="button"
                  onClick={() => onOpenShareCard(song)}
                  className="liquid-cta inline-flex w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer sm:w-auto"
                >
                  <Sparkles className="h-3.5 w-3.5 shrink-0" />
                  {t("detail.generateShareCard")}
                </button>
              )}
              <ShareButton
                path={`/share/${song.id}`}
                label={t("detail.copyUrl")}
                shareText={`Sounday "${song.title}"${
                  song.artist ? ` - ${song.artist}` : ""
                }`}
                className="w-full sm:w-auto"
              />
            </div>

            {!readOnly && (
              <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
                {onEdit && (
                  <button
                    type="button"
                    onClick={() => onEdit(song)}
                    className="liquid-pill inline-flex w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-semibold text-white transition cursor-pointer sm:w-auto"
                  >
                    <Pencil className="h-3.5 w-3.5 shrink-0" />
                    {t("common.edit")}
                  </button>
                )}

                {onDelete &&
                  (confirmDelete ? (
                    <button
                      type="button"
                      onClick={handleDelete}
                      disabled={isDeleting}
                      className="inline-flex w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-red-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-red-500 disabled:opacity-50 cursor-pointer sm:w-auto"
                    >
                      {isDeleting ? (
                        <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" />
                      ) : (
                        <Trash2 className="h-3.5 w-3.5 shrink-0" />
                      )}
                      {t("detail.confirmDelete")}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(true)}
                      className="inline-flex w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2 text-xs font-semibold text-red-300 transition hover:bg-red-500/20 cursor-pointer sm:w-auto"
                    >
                      <Trash2 className="h-3.5 w-3.5 shrink-0" />
                      {t("common.delete")}
                    </button>
                  ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  Disc3,
  ExternalLink,
  Music2,
  Sparkles,
  Star,
} from "lucide-react";
import type { SongLog } from "@/types/song";
import { AudioPreviewPlayer } from "@/components/songs/AudioPreviewPlayer";
import { ShareButton } from "@/components/share/ShareButton";
import { ShareCardModal } from "@/components/share/ShareCardModal";
import { useI18n } from "@/components/i18n/I18nProvider";
import { getItunesCountryForLocale } from "@/lib/i18n/config";
import type { ShareCardPayload } from "@/lib/shareCardCanvas";

const LOCAL_STORAGE_KEY = "music-log-app:songs:v1";

interface ShareSongCardProps {
  songId: string;
  initialSong: SongLog | null;
}

export function ShareSongCard({ songId, initialSong }: ShareSongCardProps) {
  const { locale, t } = useI18n();
  const [song, setSong] = useState<SongLog | null>(initialSong);
  const [cardPayload, setCardPayload] = useState<ShareCardPayload | null>(null);

  // Also check localStorage so locally enriched/added songs render with full metadata
  useEffect(() => {
    queueMicrotask(() => {
      try {
        const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
        if (!raw) return;
        const parsed = JSON.parse(raw) as SongLog[];
        const match = parsed.find((s) => s.id === songId);
        if (match) {
          setSong(match);
        }
      } catch {
        // Ignore storage error
      }
    });
  }, [songId]);

  if (!song) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center px-4 text-center">
        <Disc3 className="h-14 w-14 text-zinc-600" />
        <h1 className="mt-4 text-xl font-bold text-white">
          {t("share.songNotFoundTitle")}
        </h1>
        <p className="mt-2 text-sm text-zinc-400">
          {t("share.songNotFoundDesc")}
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-white/10 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/15"
        >
          <ArrowLeft className="h-4 w-4" />
          {t("share.backToTop")}
        </Link>
      </div>
    );
  }

  const queryTerm = encodeURIComponent(
    song.artist ? `${song.title} ${song.artist}` : song.title
  );
  const appleMusicCountry = getItunesCountryForLocale(locale).toLowerCase();
  const appleMusicUrl =
    song.external_url ||
    `https://music.apple.com/${appleMusicCountry}/search?term=${queryTerm}`;
  const youtubeUrl = `https://www.youtube.com/results?search_query=${queryTerm}`;
  const spotifyUrl = `https://open.spotify.com/search/${queryTerm}`;

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-4 py-12">
      {/* Ambient background glow */}
      {song.artwork_url && (
        <div className="pointer-events-none fixed inset-0 -z-10">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={song.artwork_url}
            alt=""
            className="h-full w-full scale-125 object-cover opacity-20 blur-3xl"
          />
          <div className="absolute inset-0 bg-[#09090d]/80" />
        </div>
      )}

      <div className="w-full max-w-xl">
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Link
            href="/"
            className="liquid-pill inline-flex w-fit items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-2 text-xs font-semibold text-white transition active:scale-95"
          >
            <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
            {t("share.backToSounday")}
          </Link>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={() =>
                setCardPayload({
                  mode: "single",
                  songs: [song],
                  title: song.title,
                  subtitle: song.artist ?? undefined,
                  dateLabel: song.listened_date,
                })
              }
              className="liquid-cta inline-flex w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-2.5 text-xs font-semibold cursor-pointer sm:w-auto sm:py-2"
            >
              <Sparkles className="h-3.5 w-3.5 shrink-0" />
              {t("detail.generateShareCard")}
            </button>
            <ShareButton
              path={`/share/${song.id}`}
              label={t("share.copyUrlShort")}
              shareText={`Sounday "${song.title}"${
                song.artist ? ` - ${song.artist}` : ""
              }`}
              showXShare={true}
              className="w-full sm:w-auto"
            />
          </div>
        </div>

        <article className="liquid-glass-strong overflow-hidden rounded-[32px] p-6 sm:p-8">
          {/* Artwork & Title */}
          <div className="flex flex-col items-center text-center sm:flex-row sm:items-end sm:gap-6 sm:text-left">
            <div className="h-44 w-44 shrink-0 overflow-hidden rounded-2xl border border-white/15 bg-zinc-900 shadow-2xl">
              {song.artwork_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={song.artwork_url}
                  alt={`${song.title} artwork`}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-rose-500/30 via-fuchsia-600/20 to-indigo-600/30">
                  <Disc3 className="h-16 w-16 text-white/60" />
                </div>
              )}
            </div>

            <div className="mt-5 min-w-0 flex-1 sm:mt-0">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-zinc-200">
                <Calendar className="h-3.5 w-3.5 text-rose-400" />
                {t("share.discoveredOn", { date: song.listened_date })}
              </div>

              <h1 className="mt-3 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                {song.title}
              </h1>
              <p className="mt-1 text-base text-zinc-300">
                {song.artist || t("common.artistUnset")}
              </p>

              {/* Star rating */}
              {song.rating && (
                <div className="mt-3 flex items-center justify-center gap-1 sm:justify-start">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className={`h-4 w-4 ${
                        star <= song.rating!
                          ? "fill-amber-400 text-amber-400"
                          : "text-zinc-700"
                      }`}
                    />
                  ))}
                  <span className="ml-1.5 text-xs font-semibold text-amber-300">
                    {song.rating}.0
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* 30s Preview */}
          {song.preview_url && (
            <div className="mt-6">
              <AudioPreviewPlayer
                previewUrl={song.preview_url}
                title={song.title}
              />
            </div>
          )}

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
          {song.memo && (
            <div className="mt-5 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-zinc-200">
                {song.memo}
              </p>
            </div>
          )}

          {/* BPM & Key */}
          {(song.bpm || song.musical_key) && (
            <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-zinc-400">
              <Music2 className="h-3.5 w-3.5 text-fuchsia-400" />
              {song.bpm && (
                <span className="rounded-lg bg-white/5 px-2.5 py-1 text-zinc-200">
                  {song.bpm} BPM
                </span>
              )}
              {song.musical_key && (
                <span className="rounded-lg bg-white/5 px-2.5 py-1 text-zinc-200">
                  Key: {song.musical_key}
                </span>
              )}
            </div>
          )}

          {/* External streaming links */}
          <div className="mt-6 grid grid-cols-3 gap-2 border-t border-white/10 pt-5">
            <a
              href={appleMusicUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-1.5 rounded-xl border border-rose-500/25 bg-rose-500/10 px-3 py-2.5 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/20"
            >
              Apple Music
              <ExternalLink className="h-3 w-3" />
            </a>
            <a
              href={youtubeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-1.5 rounded-xl border border-red-500/25 bg-red-500/10 px-3 py-2.5 text-xs font-semibold text-red-200 transition hover:bg-red-500/20"
            >
              YouTube
              <ExternalLink className="h-3 w-3" />
            </a>
            <a
              href={spotifyUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-1.5 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3 py-2.5 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/20"
            >
              Spotify
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </article>
      </div>

      <ShareCardModal
        payload={cardPayload}
        sharePath={`/share/${song.id}`}
        onClose={() => setCardPayload(null)}
      />
    </div>
  );
}

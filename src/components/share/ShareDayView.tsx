"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  Disc3,
  ExternalLink,
  Sparkles,
  Star,
} from "lucide-react";
import type { SongLog } from "@/types/song";
import { AudioPreviewPlayer } from "@/components/songs/AudioPreviewPlayer";
import { ShareButton } from "@/components/share/ShareButton";
import { ShareCardModal } from "@/components/share/ShareCardModal";
import { useI18n } from "@/components/i18n/I18nProvider";
import { formatDateWithWeekday } from "@/lib/i18n/format";
import type { ShareCardPayload } from "@/lib/shareCardCanvas";

const LOCAL_STORAGE_KEY = "music-log-app:songs:v1";

interface ShareDayViewProps {
  date: string;
  initialSongs: SongLog[];
}

export function ShareDayView({ date, initialSongs }: ShareDayViewProps) {
  const { locale, t } = useI18n();
  const [songs, setSongs] = useState<SongLog[]>(initialSongs);
  const [cardPayload, setCardPayload] = useState<ShareCardPayload | null>(null);

  useEffect(() => {
    queueMicrotask(() => {
      try {
        const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
        if (!raw) return;
        const parsed = JSON.parse(raw) as SongLog[];
        const matching = parsed.filter(
          (s) => s.listened_date === date && s.is_public
        );
        if (matching.length > 0) {
          setSongs(matching);
        }
      } catch {
        // Ignore localStorage error
      }
    });
  }, [date]);

  const formattedDate = formatDateWithWeekday(date, locale);

  return (
    <div className="min-h-screen px-4 py-6 sm:px-6 sm:py-10">
      <div className="mx-auto max-w-3xl">
        {/* Top bar */}
        <div className="mb-5 flex flex-col gap-3 sm:mb-6 sm:flex-row sm:items-center sm:justify-between">
          <Link
            href="/"
            className="liquid-pill inline-flex w-fit items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-2 text-xs font-semibold text-white transition active:scale-95"
          >
            <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
            {t("share.backToSounday")}
          </Link>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            {songs.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  setCardPayload({
                    mode: "day",
                    songs,
                    title: formattedDate,
                    dateLabel: date,
                  })
                }
                className="liquid-cta inline-flex w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-2.5 text-xs font-semibold cursor-pointer sm:w-auto sm:py-2"
              >
                <Sparkles className="h-3.5 w-3.5 shrink-0" />
                {t("share.createShareCard")}
              </button>
            )}
            <ShareButton
              path={`/share/day/${date}`}
              label={t("share.copyUrlShort")}
              shareText={t("share.dayShareText", {
                date: formattedDate,
                count: songs.length,
              })}
              showXShare={true}
              className="w-full sm:w-auto"
            />
          </div>
        </div>

        {/* Hero Header */}
        <section className="liquid-glass-strong mb-6 overflow-hidden rounded-[30px] p-6 sm:p-8">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white ring-1 ring-white/25">
            <Calendar className="h-3.5 w-3.5 text-rose-300" />
            DAILY MUSIC LOG
          </div>
          <h1 className="mt-3 text-2xl font-bold tracking-tight text-white sm:text-3xl">
            {t("share.dayHeading", { date: formattedDate })}
          </h1>
          <p className="mt-1.5 text-sm text-white/70">
            {t("share.daySubtitle", { count: songs.length })}
          </p>
        </section>

        {/* Songs */}
        {songs.length === 0 ? (
          <div className="liquid-glass flex flex-col items-center justify-center rounded-[28px] py-16 text-center">
            <Disc3 className="h-12 w-12 text-white/40" />
            <p className="mt-3 text-sm font-medium text-white/80">
              {t("share.dayEmpty")}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {songs.map((song, idx) => (
              <article
                key={song.id}
                className="liquid-glass rounded-[26px] p-4 sm:p-5"
              >
                <div className="flex items-start gap-4">
                  <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl bg-zinc-900 sm:h-20 sm:w-20">
                    {song.artwork_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={song.artwork_url}
                        alt={`${song.title} artwork`}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-rose-500/30 to-indigo-600/30">
                        <Disc3 className="h-8 w-8 text-white/60" />
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="text-[11px] font-semibold text-rose-300 tabular-nums">
                          TRACK {String(idx + 1).padStart(2, "0")}
                        </span>
                        <h2 className="truncate text-lg font-bold text-white">
                          {song.title}
                        </h2>
                        <p className="truncate text-sm text-zinc-400">
                          {song.artist || t("common.artistUnset")}
                        </p>
                      </div>

                      <Link
                        href={`/share/${song.id}`}
                        className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-zinc-300 transition hover:bg-white/10 hover:text-white"
                      >
                        {t("share.detailLink")}
                        <ExternalLink className="h-3 w-3" />
                      </Link>
                    </div>

                    {(song.rating || song.tags.length > 0) && (
                      <div className="mt-2.5 flex flex-wrap items-center gap-2">
                        {song.rating && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/10 px-2.5 py-0.5 text-xs font-semibold text-amber-300">
                            <Star className="h-3 w-3 fill-amber-300 text-amber-300" />
                            {song.rating}.0
                          </span>
                        )}
                        {song.tags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-full bg-white/[0.06] px-2.5 py-0.5 text-[11px] text-zinc-300"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                    )}

                    {song.memo && (
                      <p className="mt-3 rounded-2xl bg-white/[0.03] px-3.5 py-2.5 text-xs leading-relaxed text-zinc-300">
                        {song.memo}
                      </p>
                    )}
                  </div>
                </div>

                {song.preview_url && (
                  <div className="mt-4">
                    <AudioPreviewPlayer
                      previewUrl={song.preview_url}
                      title={song.title}
                      compact={true}
                    />
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </div>

      <ShareCardModal
        payload={cardPayload}
        sharePath={`/share/day/${date}`}
        onClose={() => setCardPayload(null)}
      />
    </div>
  );
}

"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Calendar,
  Check,
  ChevronRight,
  ExternalLink,
  Globe,
  Layers,
  Link2,
  Share2,
  Sparkles,
  X,
} from "lucide-react";
import type { Profile, SongLog } from "@/types/song";
import type { ShareCardPayload } from "@/lib/shareCardCanvas";

interface ShareHubModalProps {
  isOpen: boolean;
  songs: SongLog[];
  monthSongs: SongLog[];
  selectedMonth: string;
  monthLabel: string;
  profile: Profile;
  onClose: () => void;
  onOpenCardStudio: (payload: ShareCardPayload, sharePath?: string) => void;
}

function formatJapaneseDate(isoDate: string): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  if (!y || !m || !d) return isoDate;
  const date = new Date(y, m - 1, d);
  const weekdays = ["日", "月", "火", "水", "木", "金", "土"];
  return `${m}月${d}日 (${weekdays[date.getDay()]})`;
}

export function ShareHubModal({
  isOpen,
  songs,
  monthSongs,
  selectedMonth,
  monthLabel,
  profile,
  onClose,
  onOpenCardStudio,
}: ShareHubModalProps) {
  const [selectedDate, setSelectedDate] = useState<string>("");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const datesGrouped = useMemo(() => {
    const map = new Map<string, SongLog[]>();
    for (const s of songs) {
      if (!map.has(s.listened_date)) map.set(s.listened_date, []);
      map.get(s.listened_date)!.push(s);
    }
    return Array.from(map.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [songs]);

  useEffect(() => {
    if (!isOpen) return;
    if (datesGrouped.length > 0 && !selectedDate) {
      setSelectedDate(datesGrouped[0][0]);
    } else if (
      datesGrouped.length > 0 &&
      !datesGrouped.some(([d]) => d === selectedDate)
    ) {
      setSelectedDate(datesGrouped[0][0]);
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, datesGrouped, selectedDate, onClose]);

  if (!isOpen) return null;

  const activeDayEntry =
    datesGrouped.find(([d]) => d === selectedDate) ?? datesGrouped[0];
  const activeDate = activeDayEntry?.[0] ?? "";
  const activeDaySongs = activeDayEntry?.[1] ?? [];

  const copyPath = async (key: string, path: string) => {
    const fullUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}${path}`
        : path;
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopiedKey(key);
      setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 2000);
    } catch {
      window.prompt("URLをコピーしてください:", fullUrl);
    }
  };

  const handleNativeUrlShare = async (title: string, text: string, path: string) => {
    const url =
      typeof window !== "undefined"
        ? `${window.location.origin}${path}`
        : path;
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title, text, url });
        return;
      } catch {
        // User cancelled or unsupported
      }
    }
    await copyPath(path, path);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-md sm:items-center sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-hub-title"
    >
      <div
        className="liquid-sheet relative flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-[32px] sm:rounded-[32px]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile grab handle */}
        <div className="flex justify-center pt-2.5 sm:hidden">
          <div className="h-1 w-10 rounded-full bg-white/20" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-500 to-fuchsia-600 text-white shadow-md shadow-rose-500/25">
              <Share2 className="h-4 w-4" />
            </div>
            <div>
              <h2 id="share-hub-title" className="text-base font-bold text-white">
                記録を共有する
              </h2>
              <p className="text-xs text-zinc-400">
                その日の曲・月間まとめ・公開リストをシェア
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="閉じる"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/5 text-zinc-400 transition hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-4 overflow-y-auto p-5 pb-7 sm:p-6">
          {/* 1. Daily Share Section */}
          <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-rose-400" />
                <h3 className="text-sm font-bold text-white">
                  その日聴いた曲を共有
                </h3>
              </div>
              {activeDate && (
                <span className="rounded-full bg-rose-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-rose-300 tabular-nums">
                  {activeDaySongs.length}曲
                </span>
              )}
            </div>

            {datesGrouped.length === 0 ? (
              <p className="mt-3 text-xs text-zinc-400">
                まだ記録された曲がありません
              </p>
            ) : (
              <>
                {/* Horizontal scrollable date chips for mobile */}
                <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1">
                  {datesGrouped.map(([date, list]) => {
                    const active = date === activeDate;
                    return (
                      <button
                        key={date}
                        type="button"
                        onClick={() => setSelectedDate(date)}
                        className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                          active
                            ? "bg-gradient-to-r from-rose-500 to-fuchsia-600 text-white shadow-sm shadow-rose-500/25"
                            : "border border-white/10 bg-white/[0.04] text-zinc-300 hover:bg-white/10"
                        }`}
                      >
                        {formatJapaneseDate(date)}
                        <span className="ml-1 opacity-75">({list.length})</span>
                      </button>
                    );
                  })}
                </div>

                {/* Selected day preview pill */}
                <div className="mt-3 rounded-xl bg-black/25 px-3 py-2 text-xs text-zinc-300">
                  <div className="line-clamp-2 leading-relaxed">
                    {activeDaySongs.map((s) => s.title).join(" / ")}
                  </div>
                </div>

                {/* Day share actions */}
                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenCardStudio(
                        {
                          mode: "day",
                          songs: activeDaySongs,
                          title: formatJapaneseDate(activeDate),
                          dateLabel: activeDate,
                          username: profile.username,
                        },
                        `/share/day/${activeDate}`
                      );
                    }}
                    className="flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-rose-500 to-fuchsia-600 py-2.5 text-xs font-bold text-white shadow-md shadow-rose-500/20 transition hover:brightness-110 cursor-pointer"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    共有カードを作成
                  </button>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        copyPath("day", `/share/day/${activeDate}`)
                      }
                      className="flex items-center justify-center gap-1 rounded-xl border border-white/10 bg-white/5 py-2.5 text-xs font-semibold text-zinc-200 transition hover:bg-white/10 cursor-pointer"
                    >
                      {copiedKey === "day" ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                          コピー済
                        </>
                      ) : (
                        <>
                          <Link2 className="h-3.5 w-3.5" />
                          URLコピー
                        </>
                      )}
                    </button>

                    <Link
                      href={`/share/day/${activeDate}`}
                      onClick={onClose}
                      className="flex items-center justify-center gap-1 rounded-xl border border-white/10 bg-white/5 py-2.5 text-xs font-semibold text-zinc-200 transition hover:bg-white/10"
                    >
                      開く
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </>
            )}
          </section>

          {/* 2. Monthly Recap Card */}
          <button
            type="button"
            disabled={monthSongs.length === 0}
            onClick={() => {
              onClose();
              onOpenCardStudio(
                {
                  mode: "month",
                  songs: monthSongs,
                  title: monthLabel,
                  dateLabel:
                    selectedMonth === "all"
                      ? "ALL TIME"
                      : selectedMonth.replace("-", "."),
                  username: profile.username,
                },
                `/u/${profile.username}`
              );
            }}
            className="flex w-full items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-left transition hover:border-rose-400/40 hover:bg-white/[0.06] disabled:opacity-50 cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-fuchsia-500/15 text-fuchsia-300">
                <Layers className="h-5 w-5" />
              </div>
              <div>
                <div className="text-sm font-bold text-white">
                  {monthLabel} のまとめカードを作成
                </div>
                <div className="mt-0.5 text-xs text-zinc-400">
                  {monthSongs.length}曲のジャケット3×3コラージュ＆統計カード
                </div>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0 text-zinc-400" />
          </button>

          {/* 3. Public Profile Share */}
          <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-300">
                <Globe className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-bold text-white">
                  公開リスト（プロフィール）
                </div>
                <div className="truncate text-xs text-zinc-400">
                  /u/{profile.username}
                </div>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() =>
                  handleNativeUrlShare(
                    `${profile.display_name || profile.username} の音楽ログ`,
                    "新しく聴いた曲の記録リスト☆",
                    `/u/${profile.username}`
                  )
                }
                className="flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 py-2.5 text-xs font-semibold text-zinc-200 transition hover:bg-white/10 cursor-pointer"
              >
                {copiedKey === `/u/${profile.username}` ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                    コピーしました
                  </>
                ) : (
                  <>
                    <Link2 className="h-3.5 w-3.5" />
                    公開URLをシェア
                  </>
                )}
              </button>

              <Link
                href={`/u/${profile.username}`}
                onClick={onClose}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 py-2.5 text-xs font-semibold text-zinc-200 transition hover:bg-white/10"
              >
                公開ページを見る
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

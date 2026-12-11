"use client";

import { useEffect, useState } from "react";
import {
  Check,
  Disc3,
  Image as ImageIcon,
  Library,
  Loader2,
  Search,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { useI18n } from "@/components/i18n/I18nProvider";
import type { FavoriteSong, ITunesTrack, SongLog } from "@/types/song";

interface FavoriteSongPickerModalProps {
  isOpen: boolean;
  currentFavorite: FavoriteSong | null;
  mySongs: SongLog[];
  onClose: () => void;
  onSave: (favorite: FavoriteSong | null) => Promise<void>;
}

export function FavoriteSongPickerModal({
  isOpen,
  currentFavorite,
  mySongs,
  onClose,
  onSave,
}: FavoriteSongPickerModalProps) {
  const { t } = useI18n();
  const [sourceTab, setSourceTab] = useState<"mine" | "search">("mine");
  const [myFilter, setMyFilter] = useState("");
  const [itunesQuery, setItunesQuery] = useState("");
  const [itunesResults, setItunesResults] = useState<ITunesTrack[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [selected, setSelected] = useState<FavoriteSong | null>(null);
  const [useAsAvatar, setUseAsAvatar] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    queueMicrotask(() => {
      setSelected(currentFavorite);
      setUseAsAvatar(currentFavorite?.use_as_avatar ?? true);
      setMyFilter("");
      setItunesQuery("");
      setItunesResults([]);
      setSourceTab(mySongs.length > 0 ? "mine" : "search");
    });
  }, [isOpen, currentFavorite, mySongs.length]);

  useEffect(() => {
    if (!isOpen || sourceTab !== "search") return;
    const q = itunesQuery.trim();
    if (q.length < 2) return;

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const res = await fetch(
          `/api/itunes?q=${encodeURIComponent(q)}&limit=8`,
          { signal: controller.signal }
        );
        if (res.ok) {
          const json = await res.json();
          setItunesResults(json.results ?? json.tracks ?? []);
        }
      } catch {
        // ignore abort
      } finally {
        setIsSearching(false);
      }
    }, 320);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [isOpen, sourceTab, itunesQuery]);

  if (!isOpen) return null;

  const filteredMySongs = mySongs
    .filter((s) => {
      const q = myFilter.trim().toLowerCase();
      if (!q) return true;
      return `${s.title} ${s.artist ?? ""}`.toLowerCase().includes(q);
    })
    .slice(0, 20);

  const handleSave = async (next: FavoriteSong | null) => {
    setIsSaving(true);
    try {
      await onSave(next ? { ...next, use_as_avatar: useAsAvatar } : null);
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 p-0 backdrop-blur-md sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="liquid-glass-strong flex max-h-[88vh] w-full max-w-lg flex-col overflow-hidden rounded-t-[32px] sm:rounded-[32px]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="liquid-cta flex h-8 w-8 items-center justify-center rounded-full text-white">
              <Sparkles className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-white">
                {t("friends.favPickerTitle")}
              </h2>
              <p className="text-[11px] text-white/55">
                {t("friends.favPickerSubtitle")}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("common.close")}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white/80 hover:bg-white/20 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="min-h-0 flex-1 space-y-3.5 overflow-y-auto px-5 py-4">
          {selected && (
            <div className="space-y-2 rounded-2xl bg-rose-500/15 p-3 ring-1 ring-rose-400/40">
              <div className="flex items-center gap-3">
                {selected.artwork_url ? (
                  <img
                    src={selected.artwork_url}
                    alt={selected.title}
                    className="h-11 w-11 shrink-0 rounded-xl object-cover"
                  />
                ) : (
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/12">
                    <Disc3 className="h-5 w-5 text-rose-200" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-bold text-white">
                    {selected.title}
                  </div>
                  <div className="truncate text-[11px] text-rose-100/80">
                    {selected.artist || "—"}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  aria-label={t("friends.favPickerRemoveAria")}
                  className="rounded-full bg-white/15 p-1.5 text-white/80 hover:bg-white/25 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              {selected.artwork_url && (
                <button
                  type="button"
                  role="switch"
                  aria-checked={useAsAvatar}
                  onClick={() => setUseAsAvatar((v) => !v)}
                  className="flex w-full items-center justify-between gap-2 rounded-xl bg-black/20 px-3 py-2 text-[11px] font-semibold text-white/90 transition hover:bg-black/30 cursor-pointer"
                >
                  <span className="flex items-center gap-1.5">
                    <ImageIcon className="h-3.5 w-3.5 text-amber-300" />
                    {t("friends.favPickerUseAsAvatar")}
                  </span>
                  <span
                    className={`relative inline-flex h-4.5 w-8 shrink-0 items-center rounded-full transition ${
                      useAsAvatar ? "bg-rose-500" : "bg-white/20"
                    }`}
                  >
                    <span
                      className={`inline-block h-3 w-3 rounded-full bg-white transition-transform ${
                        useAsAvatar ? "translate-x-4" : "translate-x-0.5"
                      }`}
                    />
                  </span>
                </button>
              )}
            </div>
          )}

          {/* Tab toggle */}
          <div className="inline-flex rounded-full bg-white/10 p-0.5 text-[11px] font-semibold">
            <button
              type="button"
              onClick={() => setSourceTab("mine")}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 transition cursor-pointer ${
                sourceTab === "mine"
                  ? "bg-white text-zinc-900"
                  : "text-white/75 hover:text-white"
              }`}
            >
              <Library className="h-3 w-3" />
              {t("friends.recTabMyLogs")}
            </button>
            <button
              type="button"
              onClick={() => setSourceTab("search")}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 transition cursor-pointer ${
                sourceTab === "search"
                  ? "bg-white text-zinc-900"
                  : "text-white/75 hover:text-white"
              }`}
            >
              <Search className="h-3 w-3" />
              {t("friends.recTabSearch")}
            </button>
          </div>

          {sourceTab === "mine" ? (
            <div className="space-y-2">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-white/45" />
                <input
                  type="text"
                  value={myFilter}
                  onChange={(e) => setMyFilter(e.target.value)}
                  placeholder={t("friends.recFilterPlaceholder")}
                  className="w-full rounded-2xl bg-white/10 py-2 pr-3 pl-8 text-xs text-white placeholder-white/45 outline-none ring-1 ring-white/15 focus:ring-rose-400/60"
                />
              </div>
              <div className="max-h-56 space-y-1 overflow-y-auto pr-1">
                {filteredMySongs.map((song) => {
                  const isPicked =
                    selected?.title === song.title &&
                    selected?.artist === song.artist;
                  return (
                    <button
                      key={song.id}
                      type="button"
                      onClick={() =>
                        setSelected({
                          title: song.title,
                          artist: song.artist,
                          artwork_url: song.artwork_url,
                          preview_url: song.preview_url,
                          external_url: song.external_url,
                        })
                      }
                      className={`flex w-full items-center gap-2.5 rounded-2xl px-2.5 py-2 text-left transition cursor-pointer ${
                        isPicked
                          ? "bg-rose-500/25 ring-1 ring-rose-400/50"
                          : "bg-white/[0.06] hover:bg-white/[0.12]"
                      }`}
                    >
                      {song.artwork_url ? (
                        <img
                          src={song.artwork_url}
                          alt={song.title}
                          className="h-9 w-9 shrink-0 rounded-lg object-cover"
                        />
                      ) : (
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/10">
                          <Disc3 className="h-4 w-4 text-white/50" />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-semibold text-white">
                          {song.title}
                        </div>
                        <div className="truncate text-[11px] text-white/60">
                          {song.artist || "—"}
                        </div>
                      </div>
                      {isPicked && (
                        <Check className="h-4 w-4 shrink-0 text-rose-300" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-white/45" />
                <input
                  type="text"
                  value={itunesQuery}
                  onChange={(e) => {
                    const val = e.target.value;
                    setItunesQuery(val);
                    if (val.trim().length < 2) setItunesResults([]);
                  }}
                  placeholder={t("friends.favPickerSearchPlaceholder")}
                  className="w-full rounded-2xl bg-white/10 py-2 pr-8 pl-8 text-xs text-white placeholder-white/45 outline-none ring-1 ring-white/15 focus:ring-rose-400/60"
                />
                {isSearching && (
                  <Loader2 className="absolute top-1/2 right-3 h-3.5 w-3.5 -translate-y-1/2 animate-spin text-rose-300" />
                )}
              </div>
              <div className="max-h-56 space-y-1 overflow-y-auto pr-1">
                {itunesResults.map((track) => {
                  const isPicked =
                    selected?.title === track.title &&
                    selected?.artist === track.artist;
                  return (
                    <button
                      key={track.trackId}
                      type="button"
                      onClick={() =>
                        setSelected({
                          title: track.title,
                          artist: track.artist,
                          artwork_url: track.artworkUrl,
                          preview_url: track.previewUrl,
                          external_url: track.externalUrl,
                        })
                      }
                      className={`flex w-full items-center gap-2.5 rounded-2xl px-2.5 py-2 text-left transition cursor-pointer ${
                        isPicked
                          ? "bg-rose-500/25 ring-1 ring-rose-400/50"
                          : "bg-white/[0.06] hover:bg-white/[0.12]"
                      }`}
                    >
                      <img
                        src={track.artworkUrl}
                        alt={track.title}
                        className="h-9 w-9 shrink-0 rounded-lg object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-semibold text-white">
                          {track.title}
                        </div>
                        <div className="truncate text-[11px] text-white/60">
                          {track.artist}
                        </div>
                      </div>
                      {isPicked && (
                        <Check className="h-4 w-4 shrink-0 text-rose-300" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-2 border-t border-white/10 px-5 py-3.5">
          {currentFavorite ? (
            <button
              type="button"
              disabled={isSaving}
              onClick={() => handleSave(null)}
              className="inline-flex items-center gap-1 rounded-full px-3 py-2 text-xs font-semibold text-white/55 hover:bg-white/10 hover:text-rose-200 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              {t("friends.favPickerUnset")}
            </button>
          ) : (
            <span />
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full bg-white/10 px-4 py-2 text-xs font-semibold text-white/80 hover:bg-white/15 cursor-pointer"
            >
              {t("common.cancel")}
            </button>
            <button
              type="button"
              disabled={isSaving || !selected}
              onClick={() => handleSave(selected)}
              className="liquid-cta inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-bold text-white disabled:opacity-45 cursor-pointer"
            >
              {isSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {t("common.save")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

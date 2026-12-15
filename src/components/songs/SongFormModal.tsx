"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  Check,
  ChevronDown,
  ChevronUp,
  Disc3,
  Globe,
  History,
  Loader2,
  Lock,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Star,
  X,
} from "lucide-react";
import { useI18n } from "@/components/i18n/I18nProvider";
import { findSameDayDuplicate, findTrackHistory } from "@/lib/songTrack";
import type { ITunesTrack, SongLog, SongLogInput } from "@/types/song";

interface SongFormModalProps {
  isOpen: boolean;
  editingSong: SongLog | null;
  existingSongs?: SongLog[];
  defaultDate?: string;
  onClose: () => void;
  onSwitchToEdit?: (song: SongLog) => void;
  onSubmit: (input: SongLogInput, editingId?: string) => Promise<void> | void;
}

function getTodayIso(): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export function SongFormModal({
  isOpen,
  editingSong,
  existingSongs = [],
  defaultDate,
  onClose,
  onSwitchToEdit,
  onSubmit,
}: SongFormModalProps) {
  const { t } = useI18n();
  const tagGroups = [
    {
      label: t("form.tagGroupGenre"),
      tags: t("form.presetTagsGenre").split(","),
    },
    {
      label: t("form.tagGroupMood"),
      tags: t("form.presetTagsMood").split(","),
    },
  ];
  const allPresetTags = tagGroups.flatMap((g) => g.tags);

  const [title, setTitle] = useState("");
  const [artist, setArtist] = useState("");
  const [listenedDate, setListenedDate] = useState(defaultDate || getTodayIso());
  const [artworkUrl, setArtworkUrl] = useState("");
  const [previewUrl, setPreviewUrl] = useState("");
  const [externalUrl, setExternalUrl] = useState("");
  const [rating, setRating] = useState<number | null>(null);
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");
  const [memo, setMemo] = useState("");
  const [bpm, setBpm] = useState("");
  const [musicalKey, setMusicalKey] = useState("");
  const [isPublic, setIsPublic] = useState(true);
  const [showAdvanced, setShowAdvanced] = useState(false);

  const [suggestions, setSuggestions] = useState<ITunesTrack[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reusedFromId, setReusedFromId] = useState<string | null>(null);

  const skipNextSearchRef = useRef(false);

  const sameDayDuplicate = useMemo(
    () =>
      findSameDayDuplicate(
        existingSongs,
        { listened_date: listenedDate, title, artist: artist.trim() || null },
        editingSong?.id
      ),
    [existingSongs, listenedDate, title, artist, editingSong?.id]
  );

  const pastLogs = useMemo(() => {
    const history = findTrackHistory(existingSongs, {
      title,
      artist: artist.trim() || null,
    });
    return history.filter(
      (s) => s.id !== editingSong?.id && s.listened_date !== listenedDate
    );
  }, [existingSongs, title, artist, editingSong?.id, listenedDate]);

  const latestPastLog = pastLogs[0] ?? null;

  useEffect(() => {
    if (!isOpen) return;

    queueMicrotask(() => {
      if (editingSong) {
        skipNextSearchRef.current = true;
        setTitle(editingSong.title);
        setArtist(editingSong.artist ?? "");
        setListenedDate(editingSong.listened_date);
        setArtworkUrl(editingSong.artwork_url ?? "");
        setPreviewUrl(editingSong.preview_url ?? "");
        setExternalUrl(editingSong.external_url ?? "");
        setRating(editingSong.rating ?? null);
        setTags(editingSong.tags ?? []);
        setMemo(editingSong.memo ?? "");
        setBpm(editingSong.bpm ? String(editingSong.bpm) : "");
        setMusicalKey(editingSong.musical_key ?? "");
        setIsPublic(editingSong.is_public);
        setShowAdvanced(Boolean(editingSong.bpm || editingSong.musical_key));
      } else {
        skipNextSearchRef.current = false;
        setTitle("");
        setArtist("");
        setListenedDate(defaultDate || getTodayIso());
        setArtworkUrl("");
        setPreviewUrl("");
        setExternalUrl("");
        setRating(null);
        setTags([]);
        setMemo("");
        setBpm("");
        setMusicalKey("");
        setIsPublic(true);
        setShowAdvanced(false);
      }
      setTagInput("");
      setSuggestions([]);
      setShowSuggestions(false);
      setError(null);
      setReusedFromId(null);
    });
  }, [isOpen, editingSong, defaultDate]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  // Debounced iTunes Search API call
  useEffect(() => {
    if (!isOpen) return;
    const trimmed = title.trim();
    if (skipNextSearchRef.current) {
      skipNextSearchRef.current = false;
      return;
    }
    if (trimmed.length < 2) {
      queueMicrotask(() => {
        setSuggestions([]);
        setShowSuggestions(false);
      });
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const res = await fetch(
          `/api/itunes?q=${encodeURIComponent(trimmed)}&limit=8`,
          { signal: controller.signal }
        );
        if (!res.ok) return;
        const data = (await res.json()) as { results?: ITunesTrack[] };
        setSuggestions(data.results ?? []);
        setShowSuggestions(true);
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          setSuggestions([]);
        }
      } finally {
        setIsSearching(false);
      }
    }, 350);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [title, isOpen]);

  if (!isOpen) return null;

  const handleSelectSuggestion = (track: ITunesTrack) => {
    skipNextSearchRef.current = true;
    setTitle(track.title);
    setArtist(track.artist);
    setArtworkUrl(track.artworkUrl);
    setPreviewUrl(track.previewUrl ?? "");
    setExternalUrl(track.externalUrl ?? "");
    if (
      track.primaryGenreName &&
      !tags.includes(track.primaryGenreName) &&
      tags.length === 0
    ) {
      setTags([track.primaryGenreName]);
    }
    setShowSuggestions(false);
  };

  const addTag = (raw: string) => {
    const clean = raw.trim().replace(/^#/, "");
    if (!clean || tags.includes(clean)) return;
    setTags([...tags, clean]);
    setTagInput("");
  };

  const removeTag = (target: string) => {
    setTags(tags.filter((t) => t !== target));
  };

  const toggleTag = (target: string) => {
    if (tags.includes(target)) {
      removeTag(target);
    } else {
      setTags([...tags, target]);
    }
  };

  const customTags = tags.filter((tag) => !allPresetTags.includes(tag));

  const handleReusePastSettings = (log: SongLog) => {
    if (log.artwork_url) setArtworkUrl(log.artwork_url);
    if (log.preview_url) setPreviewUrl(log.preview_url);
    if (log.external_url) setExternalUrl(log.external_url);
    if (log.tags.length > 0) setTags([...log.tags]);
    if (log.bpm) setBpm(String(log.bpm));
    if (log.musical_key) setMusicalKey(log.musical_key);
    setReusedFromId(log.id);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError(t("form.errorTitleRequired"));
      return;
    }

    if (sameDayDuplicate) {
      setError(t("errors.sameDayDuplicate"));
      return;
    }

    const parsedBpm = bpm.trim() ? Number(bpm.trim()) : null;
    if (parsedBpm !== null && (!Number.isFinite(parsedBpm) || parsedBpm <= 0)) {
      setError(t("form.errorBpmPositive"));
      return;
    }

    setError(null);
    setIsSaving(true);
    try {
      await onSubmit(
        {
          listened_date: listenedDate,
          title: title.trim(),
          artist: artist.trim() || null,
          artwork_url: artworkUrl.trim() || null,
          preview_url: previewUrl.trim() || null,
          external_url: externalUrl.trim() || null,
          rating,
          tags,
          memo: memo.trim() || null,
          bpm: parsedBpm ? Math.round(parsedBpm) : null,
          musical_key: musicalKey.trim() || null,
          is_public: isPublic,
        },
        editingSong?.id
      );
      onClose();
    } catch (err) {
      setError((err as Error).message || t("form.errorSaveFailed"));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-md sm:items-center sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="song-form-title"
    >
      <div
        className="liquid-sheet relative max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-t-[32px] p-6 sm:rounded-[32px] sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-center justify-between">
          <h2
            id="song-form-title"
            className="text-xl font-bold tracking-tight text-white"
          >
            {editingSong ? t("form.titleEdit") : t("form.titleNew")}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("common.close")}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/5 text-zinc-400 transition hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleFormSubmit} className="space-y-4">
          {/* Title with iTunes autocomplete */}
          <div className="relative">
            <label className="mb-1.5 block text-xs font-semibold text-zinc-300">
              {t("form.songTitleLabel")} <span className="text-rose-400">*</span>
              <span className="ml-2 font-normal text-zinc-500">
                {t("form.songTitleHint")}
              </span>
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-500" />
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
                placeholder={t("form.songTitlePlaceholder")}
                className="w-full rounded-2xl border border-white/15 bg-white/[0.04] py-2.5 pr-10 pl-10 text-sm text-white placeholder:text-zinc-500 focus:border-rose-400 focus:outline-none"
                required
              />
              {isSearching && (
                <Loader2 className="absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 animate-spin text-rose-400" />
              )}
            </div>

            {/* Suggest Dropdown */}
            {showSuggestions && suggestions.length > 0 && (
              <div className="liquid-sheet absolute z-20 mt-2 max-h-72 w-full overflow-y-auto rounded-2xl p-1.5 shadow-2xl">
                <div className="flex items-center justify-between px-2.5 py-1 text-[11px] text-zinc-400">
                  <span>{t("form.itunesSuggestionsHeader")}</span>
                  <button
                    type="button"
                    onClick={() => setShowSuggestions(false)}
                    className="text-zinc-500 hover:text-zinc-200 cursor-pointer"
                  >
                    {t("common.close")}
                  </button>
                </div>
                {suggestions.map((track) => (
                  <button
                    key={track.trackId}
                    type="button"
                    onClick={() => handleSelectSuggestion(track)}
                    className="flex w-full items-center gap-3 rounded-xl p-2 text-left transition hover:bg-white/10 cursor-pointer"
                  >
                    <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-white/10">
                      {track.artworkUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={track.artworkUrl}
                          alt={track.title}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center">
                          <Disc3 className="h-5 w-5 text-zinc-500" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-semibold text-white">
                        {track.title}
                      </div>
                      <div className="truncate text-xs text-zinc-400">
                        {track.artist}
                        {track.collectionName ? ` · ${track.collectionName}` : ""}
                      </div>
                    </div>
                    {track.previewUrl && (
                      <span className="shrink-0 rounded-full bg-rose-500/15 px-2 py-0.5 text-[10px] font-medium text-rose-300">
                        {t("common.previewBadge")}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Selected Artwork Preview Strip */}
          {artworkUrl && (
            <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-2.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={artworkUrl}
                alt="Selected artwork"
                className="h-12 w-12 rounded-xl object-cover"
              />
              <div className="min-w-0 flex-1 text-xs">
                <div className="font-medium text-emerald-300">
                  {t("form.artworkSet")}
                </div>
                <div className="truncate text-zinc-400">
                  {previewUrl ? t("form.previewAutoSet") : t("form.noPreviewUrl")}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setArtworkUrl("");
                  setPreviewUrl("");
                }}
                className="rounded-lg px-2 py-1 text-xs text-zinc-400 hover:bg-white/10 hover:text-white cursor-pointer"
              >
                {t("common.clear")}
              </button>
            </div>
          )}

          {/* Artist + Listened Date */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-zinc-300">
                {t("form.artistLabel")}
              </label>
              <input
                type="text"
                value={artist}
                onChange={(e) => setArtist(e.target.value)}
                placeholder={t("form.artistPlaceholder")}
                className="w-full rounded-2xl border border-white/15 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-rose-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-zinc-300">
                {t("form.listenedDateLabel")}{" "}
                <span className="text-rose-400">*</span>
              </label>
              <input
                type="date"
                value={listenedDate}
                onChange={(e) => setListenedDate(e.target.value)}
                className="w-full rounded-2xl border border-white/15 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white focus:border-rose-400 focus:outline-none"
                required
              />
            </div>
          </div>

          {/* Same-day duplicate blocker OR Past-record banner */}
          {sameDayDuplicate ? (
            <div className="flex flex-col gap-2.5 rounded-2xl border border-amber-400/35 bg-amber-500/12 p-3.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-2.5 text-xs text-amber-100">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                <div>
                  <div className="font-semibold">
                    {t("form.sameDayDuplicateTitle")}
                  </div>
                  <div className="mt-0.5 text-amber-200/80">
                    {t("form.sameDayDuplicateDesc", { date: listenedDate })}
                  </div>
                </div>
              </div>
              {onSwitchToEdit && (
                <button
                  type="button"
                  onClick={() => onSwitchToEdit(sameDayDuplicate)}
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-amber-400/20 px-3 py-1.5 text-xs font-semibold text-amber-100 ring-1 ring-amber-300/40 transition hover:bg-amber-400/30 cursor-pointer"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  {t("form.editExistingSameDay")}
                </button>
              )}
            </div>
          ) : !editingSong && latestPastLog ? (
            <div className="flex flex-col gap-2.5 rounded-2xl border border-sky-400/25 bg-sky-500/10 p-3.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-2.5 text-xs text-sky-100">
                <History className="mt-0.5 h-4 w-4 shrink-0 text-sky-300" />
                <div>
                  <div className="flex flex-wrap items-center gap-1.5 font-semibold">
                    <span>
                      {t("form.pastRecordTitle", { count: pastLogs.length })}
                    </span>
                    {latestPastLog.rating ? (
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-400/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-200 tabular-nums">
                        <Star className="h-2.5 w-2.5 fill-amber-300 text-amber-300" />
                        {latestPastLog.rating}
                      </span>
                    ) : null}
                  </div>
                  <div className="mt-0.5 text-sky-200/80">
                    {t("form.pastRecordDesc", {
                      date: latestPastLog.listened_date,
                    })}
                  </div>
                </div>
              </div>
              {(latestPastLog.artwork_url ||
                latestPastLog.preview_url ||
                latestPastLog.external_url ||
                latestPastLog.tags.length > 0 ||
                latestPastLog.bpm ||
                latestPastLog.musical_key) && (
                <button
                  type="button"
                  onClick={() => handleReusePastSettings(latestPastLog)}
                  className={`inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                    reusedFromId === latestPastLog.id
                      ? "bg-emerald-500/25 text-emerald-200 ring-1 ring-emerald-400/40"
                      : "bg-sky-400/20 text-sky-100 ring-1 ring-sky-300/35 hover:bg-sky-400/30"
                  }`}
                >
                  {reusedFromId === latestPastLog.id ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      {t("form.reusedPastSettings")}
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-3.5 w-3.5" />
                      {t("form.reusePastSettings")}
                    </>
                  )}
                </button>
              )}
            </div>
          ) : null}

          {/* Rating + Public Toggle */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-zinc-300">
                {t("form.ratingLabel")}
              </label>
              <div className="flex items-center gap-1.5 rounded-2xl border border-white/10 bg-white/[0.03] px-3 py-2">
                {[1, 2, 3, 4, 5].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setRating(rating === num ? null : num)}
                    className="p-0.5 transition hover:scale-110 cursor-pointer"
                    aria-label={t("form.starAria", { num })}
                  >
                    <Star
                      className={`h-6 w-6 ${
                        rating && num <= rating
                          ? "fill-amber-400 text-amber-400"
                          : "text-zinc-600 hover:text-zinc-400"
                      }`}
                    />
                  </button>
                ))}
                <span className="ml-auto text-xs text-zinc-400">
                  {rating ? `★${rating}` : t("common.unset")}
                </span>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-zinc-300">
                {t("form.visibilityLabel")}
              </label>
              <button
                type="button"
                onClick={() => setIsPublic((v) => !v)}
                className={`flex w-full items-center justify-between rounded-2xl border px-3.5 py-2.5 text-sm transition cursor-pointer ${
                  isPublic
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-200"
                    : "border-white/15 bg-white/[0.04] text-zinc-300"
                }`}
              >
                <span className="inline-flex items-center gap-2 font-medium">
                  {isPublic ? (
                    <>
                      <Globe className="h-4 w-4 text-emerald-400" />
                      {t("form.visibilityPublic")}
                    </>
                  ) : (
                    <>
                      <Lock className="h-4 w-4 text-zinc-400" />
                      {t("form.visibilityPrivate")}
                    </>
                  )}
                </span>
                <span className="text-xs opacity-75">
                  {t("common.switchToggle")}
                </span>
              </button>
            </div>
          </div>

          {/* Memo */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-zinc-300">
              {t("form.memoLabel")}
            </label>
            <textarea
              rows={3}
              value={memo}
              onChange={(e) => setMemo(e.target.value)}
              placeholder={t("form.memoPlaceholder")}
              className="w-full rounded-2xl border border-white/15 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-rose-400 focus:outline-none"
            />
          </div>

          {/* Advanced (Tags / BPM / Key / External URL) */}
          <div className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.02]">
            <button
              type="button"
              onClick={() => setShowAdvanced((v) => !v)}
              className="flex w-full items-center justify-between px-4 py-2.5 text-xs font-semibold text-zinc-400 hover:text-zinc-200 cursor-pointer"
            >
              <span>{t("form.advancedOptions")}</span>
              {showAdvanced ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </button>

            {showAdvanced && (
              <div className="space-y-4 border-t border-white/10 p-4">
                {/* Tags */}
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <label className="text-xs font-medium text-zinc-400">
                      {t("form.tagsLabel")}
                    </label>
                    {tags.length > 0 && (
                      <div className="flex items-center gap-2 text-[11px]">
                        <span className="text-rose-300/90">
                          {t("form.tagsSelectedCount", { count: tags.length })}
                        </span>
                        <button
                          type="button"
                          onClick={() => setTags([])}
                          className="text-zinc-500 transition hover:text-zinc-300 cursor-pointer"
                        >
                          {t("form.clearAllTags")}
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="space-y-3 rounded-xl border border-white/[0.08] bg-white/[0.02] p-3">
                    {tagGroups.map((group) => (
                      <div key={group.label}>
                        <div className="mb-1.5 text-[10px] font-medium tracking-wide text-zinc-500">
                          {group.label}
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {group.tags.map((preset) => {
                            const isSelected = tags.includes(preset);
                            return (
                              <button
                                key={preset}
                                type="button"
                                onClick={() => toggleTag(preset)}
                                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition cursor-pointer ${
                                  isSelected
                                    ? "border-rose-400/40 bg-rose-500/20 text-rose-200"
                                    : "border-white/10 bg-white/[0.03] text-zinc-400 hover:border-white/20 hover:text-zinc-200"
                                }`}
                              >
                                {isSelected && <Check className="h-3 w-3" />}
                                {preset}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}

                    {/* Custom tags */}
                    {customTags.length > 0 && (
                      <div className="border-t border-white/[0.06] pt-2.5">
                        <div className="mb-1.5 text-[10px] font-medium tracking-wide text-zinc-500">
                          {t("form.addedTagsLabel")}
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {customTags.map((tag) => (
                            <span
                              key={tag}
                              className="inline-flex items-center gap-1 rounded-full border border-rose-400/40 bg-rose-500/20 px-2.5 py-0.5 text-[11px] font-medium text-rose-200"
                            >
                              #{tag}
                              <button
                                type="button"
                                onClick={() => removeTag(tag)}
                                className="rounded-full p-0.5 hover:bg-white/10 cursor-pointer"
                                aria-label={t("form.removeTagAria", { tag })}
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Custom tag input */}
                    <div className="flex gap-2 border-t border-white/[0.06] pt-2.5">
                      <input
                        type="text"
                        value={tagInput}
                        onChange={(e) => setTagInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            addTag(tagInput);
                          }
                        }}
                        placeholder={t("form.customTagPlaceholder")}
                        className="flex-1 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs text-white placeholder:text-zinc-500 focus:border-rose-400 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => addTag(tagInput)}
                        className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs font-semibold text-zinc-200 transition hover:bg-white/10 cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        {t("common.add")}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 border-t border-white/[0.08] pt-3.5">
                  <div>
                    <label className="mb-1 block text-xs text-zinc-400">
                      BPM
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={400}
                      value={bpm}
                      onChange={(e) => setBpm(e.target.value)}
                      placeholder={t("form.bpmPlaceholder")}
                      className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-white placeholder:text-zinc-500 focus:border-rose-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-zinc-400">
                      {t("form.keyLabel")}
                    </label>
                    <input
                      type="text"
                      value={musicalKey}
                      onChange={(e) => setMusicalKey(e.target.value)}
                      placeholder={t("form.keyPlaceholder")}
                      className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-white placeholder:text-zinc-500 focus:border-rose-400 focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs text-zinc-400">
                    {t("form.externalUrlLabel")}
                  </label>
                  <input
                    type="url"
                    value={externalUrl}
                    onChange={(e) => setExternalUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-white placeholder:text-zinc-500 focus:border-rose-400 focus:outline-none"
                  />
                </div>
              </div>
            )}
          </div>

          {error && (
            <p className="rounded-xl bg-red-500/15 px-3.5 py-2 text-xs text-red-300">
              {error}
            </p>
          )}

          {/* Submit */}
          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="liquid-pill rounded-2xl px-4 py-2.5 text-sm font-medium text-white transition cursor-pointer"
            >
              {t("common.cancel")}
            </button>
            <button
              type="submit"
              disabled={isSaving || Boolean(sameDayDuplicate)}
              className="liquid-cta inline-flex items-center gap-2 rounded-2xl px-5 py-2.5 text-sm font-semibold disabled:opacity-50 cursor-pointer"
            >
              {isSaving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Check className="h-4 w-4" />
              )}
              {editingSong ? t("form.submitEdit") : t("form.submitNew")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

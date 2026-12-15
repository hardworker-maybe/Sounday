"use client";

import { useEffect, useState } from "react";
import {
  ChevronDown,
  Disc3,
  Gift,
  Pause,
  Play,
  Plus,
  Send,
  Trash2,
  X,
} from "lucide-react";
import { useI18n } from "@/components/i18n/I18nProvider";
import { formatRelativeTime as formatLocalizedRelativeTime } from "@/lib/i18n/format";
import type { SongLog } from "@/types/song";
import type { FriendRecommendation } from "@/types/friends";
import { ProfileAvatar } from "@/components/songs/AccountMenuModal";
import { ExternalMusicLinks } from "@/components/songs/ExternalMusicLinks";

export type RecommendationModalTab = "received" | "sent";

interface ReceivedRecommendationsModalProps {
  isOpen: boolean;
  titleLabel?: string;
  activeTab: RecommendationModalTab;
  recommendations: FriendRecommendation[];
  sentRecommendations: FriendRecommendation[];
  todayIso: string;
  playingSongId: string | null;
  isAudioPlaying: boolean;
  onTabChange: (tab: RecommendationModalTab) => void;
  onClose: () => void;
  onPlay: (rec: FriendRecommendation) => void;
  onAddToLog: (rec: FriendRecommendation) => void;
  onMarkRead: (recId: string) => void;
  onDelete: (recId: string) => void;
}

function toLocalDateIso(isoTimestamp: string): string {
  const dt = new Date(isoTimestamp);
  const yyyy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, "0");
  const dd = String(dt.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export function recToPlayableSong(rec: FriendRecommendation): SongLog {
  return {
    id: `rec-play-${rec.id}`,
    user_id: rec.sender_id,
    listened_date: rec.created_at.slice(0, 10),
    title: rec.title,
    artist: rec.artist,
    artwork_url: rec.artwork_url,
    preview_url: rec.preview_url,
    external_url: rec.external_url,
    rating: null,
    tags: [],
    memo: rec.message,
    bpm: null,
    musical_key: null,
    is_public: true,
    created_at: rec.created_at,
  };
}

export function ReceivedRecommendationsModal({
  isOpen,
  titleLabel,
  activeTab,
  recommendations,
  sentRecommendations,
  todayIso,
  playingSongId,
  isAudioPlaying,
  onTabChange,
  onClose,
  onPlay,
  onAddToLog,
  onMarkRead,
  onDelete,
}: ReceivedRecommendationsModalProps) {
  const { locale, t } = useI18n();
  const [expandedRecId, setExpandedRecId] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setExpandedRecId(null);
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleClose = () => {
    setExpandedRecId(null);
    onClose();
  };

  const handleTabChange = (tab: RecommendationModalTab) => {
    setExpandedRecId(null);
    onTabChange(tab);
  };

  const unreadCount = recommendations.filter((r) => !r.is_read).length;
  const activeItems =
    activeTab === "received" ? recommendations : sentRecommendations;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 p-0 backdrop-blur-md sm:items-center sm:p-4"
      onClick={handleClose}
    >
      <div
        className="liquid-glass-strong flex h-[70dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-[32px] sm:h-[560px] sm:max-h-[80vh] sm:rounded-[32px]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="space-y-3 border-b border-white/10 px-5 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="liquid-cta flex h-8 w-8 items-center justify-center rounded-full text-white">
                <Gift className="h-4 w-4" />
              </span>
              <h2 className="text-sm font-bold text-white">
                {titleLabel || t("friends.historyDefaultTitle")}
              </h2>
            </div>
            <button
              type="button"
              onClick={handleClose}
              aria-label={t("common.close")}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white/80 transition hover:bg-white/20 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Received / Sent Tab Switcher */}
          <div className="grid grid-cols-2 gap-1 rounded-full bg-black/25 p-1 ring-1 ring-white/10">
            <button
              type="button"
              onClick={() => handleTabChange("received")}
              className={`inline-flex items-center justify-center gap-1.5 rounded-full py-1.5 text-xs font-bold transition cursor-pointer ${
                activeTab === "received"
                  ? "liquid-pill-active"
                  : "text-white/70 hover:text-white"
              }`}
            >
              <Gift className="h-3.5 w-3.5" />
              <span>{t("friends.tabReceived")}</span>
              <span className="text-[11px] opacity-75 tabular-nums">
                ({recommendations.length})
              </span>
              {unreadCount > 0 && (
                <span className="h-1.5 w-1.5 rounded-full bg-rose-400" />
              )}
            </button>

            <button
              type="button"
              onClick={() => handleTabChange("sent")}
              className={`inline-flex items-center justify-center gap-1.5 rounded-full py-1.5 text-xs font-bold transition cursor-pointer ${
                activeTab === "sent"
                  ? "liquid-pill-active"
                  : "text-white/70 hover:text-white"
              }`}
            >
              <Send className="h-3.5 w-3.5" />
              <span>{t("friends.tabSent")}</span>
              <span className="text-[11px] opacity-75 tabular-nums">
                ({sentRecommendations.length})
              </span>
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto px-5 py-4">
          {activeItems.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              {activeTab === "received" ? (
                <Gift className="h-9 w-9 text-white/30" />
              ) : (
                <Send className="h-9 w-9 text-white/30" />
              )}
              <p className="mt-2.5 text-xs font-semibold text-white/65">
                {activeTab === "received"
                  ? t("friends.receivedEmpty")
                  : t("friends.sentEmpty")}
              </p>
            </div>
          ) : (
            activeItems.map((rec) => {
              const playableId = `rec-play-${rec.id}`;
              const isPlaying = playingSongId === playableId && isAudioPlaying;
              const isReceived = activeTab === "received";
              const isUnread = isReceived && !rec.is_read;
              const isSentToday =
                !isReceived && toLocalDateIso(rec.created_at) === todayIso;
              const isExpanded = expandedRecId === rec.id;
              const counterpart = isReceived ? rec.sender : rec.recipient;
              const counterpartName =
                counterpart.display_name || counterpart.username;

              return (
                <div
                  key={rec.id}
                  onClick={() => {
                    if (isUnread) onMarkRead(rec.id);
                    setExpandedRecId((prev) =>
                      prev === rec.id ? null : rec.id
                    );
                  }}
                  className={`rounded-2xl p-3 transition cursor-pointer ${
                    isUnread
                      ? "bg-rose-500/15 ring-1 ring-rose-400/45"
                      : "bg-white/[0.07] ring-1 ring-white/10 hover:bg-white/[0.1]"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (isUnread) onMarkRead(rec.id);
                        onPlay(rec);
                      }}
                      aria-label={
                        isPlaying ? t("common.pause") : t("common.preview")
                      }
                      className="group relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-white/10 ring-1 ring-white/15 cursor-pointer"
                    >
                      {rec.artwork_url ? (
                        <img
                          src={rec.artwork_url}
                          alt={rec.title}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-rose-500/35 to-purple-500/35">
                          <Disc3 className="h-5 w-5 text-white/75" />
                        </div>
                      )}
                      <span
                        data-keep-light-text
                        className={`absolute inset-0 flex items-center justify-center bg-black/40 transition ${
                          isPlaying
                            ? "opacity-100"
                            : "opacity-0 group-hover:opacity-100"
                        }`}
                      >
                        {isPlaying ? (
                          <Pause className="h-4 w-4 fill-white text-white" />
                        ) : (
                          <Play className="h-4 w-4 translate-x-0.5 fill-white text-white" />
                        )}
                      </span>
                    </button>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <div className="truncate text-sm font-bold text-white">
                          {rec.title}
                        </div>
                        {isUnread && (
                          <span className="h-2 w-2 shrink-0 rounded-full bg-rose-400" />
                        )}
                        {isSentToday && (
                          <span className="shrink-0 rounded-full bg-rose-500/25 px-1.5 py-0.5 text-[9px] font-bold tracking-wider text-rose-200 uppercase ring-1 ring-rose-400/35">
                            TODAY
                          </span>
                        )}
                      </div>
                      <div className="truncate text-xs text-white/60">
                        {rec.artist || "—"}
                      </div>
                    </div>

                    {isReceived && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (isUnread) onMarkRead(rec.id);
                          onAddToLog(rec);
                        }}
                        className="liquid-cta inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-bold text-white cursor-pointer"
                      >
                        <Plus className="h-3 w-3" />
                        {t("friends.logButton")}
                      </button>
                    )}

                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-white/45 transition-transform duration-200 ${
                        isExpanded ? "rotate-180 text-white/80" : ""
                      }`}
                    />
                  </div>

                  {/* Collapsible Details & External Links */}
                  {isExpanded && (
                    <div className="mt-3 space-y-2.5 border-t border-white/10 pt-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2 text-xs">
                          <ProfileAvatar
                            profile={counterpart}
                            className="h-5 w-5 shrink-0 text-[9px]"
                          />
                          <span className="truncate font-semibold text-white/85">
                            {isReceived
                              ? counterpartName
                              : t("friends.sentToLabel", {
                                  name: counterpartName,
                                })}
                          </span>
                          <span className="shrink-0 text-[11px] text-white/45">
                            {formatLocalizedRelativeTime(
                              rec.created_at,
                              locale
                            )}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDelete(rec.id);
                          }}
                          aria-label={t("common.delete")}
                          className="rounded-full p-1 text-white/40 hover:bg-white/10 hover:text-white cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      {rec.message && (
                        <p className="text-xs text-white/80">
                          「{rec.message}」
                        </p>
                      )}

                      <ExternalMusicLinks
                        title={rec.title}
                        artist={rec.artist}
                        externalUrl={rec.external_url}
                        locale={locale}
                        size="sm"
                        onLinkClick={(e) => {
                          e.stopPropagation();
                          if (isUnread) onMarkRead(rec.id);
                        }}
                      />
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

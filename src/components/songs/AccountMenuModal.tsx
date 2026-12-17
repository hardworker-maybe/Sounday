"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Bell,
  Check,
  ChevronRight,
  Cloud,
  Copy,
  Disc3,
  ExternalLink,
  Image as ImageIcon,
  Link2,
  Loader2,
  Lock,
  LogOut,
  Mail,
  Pencil,
  Share2,
  ShieldAlert,
  Sparkles,
  User,
  X,
} from "lucide-react";
import { useI18n } from "@/components/i18n/I18nProvider";
import { LanguageSwitcher } from "@/components/i18n/LanguageSwitcher";
import { NotificationSettingsPanel } from "@/components/pwa/NotificationSettingsPanel";
import type { Profile } from "@/types/song";
import { getInvitePassphraseAction } from "@/lib/actions/auth";
import { updateProfileAction } from "@/lib/actions/songs";
import { createClient } from "@/lib/supabase/client";

type ModalView = "menu" | "edit" | "link" | "signout" | "notifications";
type MenuTab = "profile" | "settings";

interface AccountMenuModalProps {
  isOpen: boolean;
  mode?: "local" | "supabase";
  profile: Profile;
  isAnonymous?: boolean;
  songCount: number;
  onClose: () => void;
  onOpenShareHub: () => void;
  onOpenFavoritePicker?: () => void;
  onToggleFavoriteAvatar?: (useAsAvatar: boolean) => Promise<void> | void;
  onProfileUpdated: (profile: Profile) => void;
  onAccountLinked?: () => void;
  onSignOut: () => Promise<void>;
}

export function getProfileInitial(profile: Profile): string {
  const source = (profile.display_name || profile.username || "S").trim();
  return Array.from(source)[0]?.toUpperCase() ?? "S";
}

export function ProfileAvatar({
  profile,
  className = "h-9 w-9 text-xs",
}: {
  profile: Profile;
  className?: string;
}) {
  const artwork =
    profile.favorite_song?.use_as_avatar && profile.favorite_song?.artwork_url
      ? profile.favorite_song.artwork_url
      : null;

  if (artwork) {
    return (
      <span
        className={`inline-flex shrink-0 overflow-hidden rounded-full ring-1 ring-white/25 ${className}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={artwork}
          alt={profile.display_name || profile.username}
          className="h-full w-full object-cover"
        />
      </span>
    );
  }

  return (
    <span
      data-keep-light-text
      className={`inline-flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-rose-400/85 to-indigo-500/85 font-extrabold text-white ${className}`}
    >
      {getProfileInitial(profile)}
    </span>
  );
}

export function AccountMenuModal({
  isOpen,
  mode = "supabase",
  profile,
  isAnonymous = false,
  songCount,
  onClose,
  onOpenShareHub,
  onOpenFavoritePicker,
  onToggleFavoriteAvatar,
  onProfileUpdated,
  onAccountLinked,
  onSignOut,
}: AccountMenuModalProps) {
  const { t } = useI18n();
  const [view, setView] = useState<ModalView>("menu");
  const [activeTab, setActiveTab] = useState<MenuTab>("profile");
  const [isSigningOut, setIsSigningOut] = useState(false);

  // Profile edit state
  const [editUsername, setEditUsername] = useState(profile.username);
  const [editDisplayName, setEditDisplayName] = useState(
    profile.display_name ?? ""
  );
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [editMessage, setEditMessage] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  // Guest -> Email account linking state
  const [linkEmail, setLinkEmail] = useState("");
  const [linkPassword, setLinkPassword] = useState("");
  const [isLinking, setIsLinking] = useState(false);
  const [linkMessage, setLinkMessage] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);
  const [inviteCopied, setInviteCopied] = useState(false);

  useEffect(() => {
    queueMicrotask(() => {
      if (!isOpen) {
        setView("menu");
        setActiveTab("profile");
        setIsSigningOut(false);
        setEditMessage(null);
        setLinkMessage(null);
        setLinkPassword("");
        setInviteCopied(false);
      } else {
        setEditUsername(profile.username);
        setEditDisplayName(profile.display_name ?? "");
      }
    });
  }, [isOpen, profile.username, profile.display_name]);

  const handleCopyInvite = async () => {
    const res = await getInvitePassphraseAction();
    const passphrase = res.passphrase || "すしちかみさま";
    const url =
      typeof window !== "undefined" ? window.location.origin : "https://sounday.vercel.app";
    const text = t("account.copyInviteTemplate", { url, passphrase });
    try {
      await navigator.clipboard.writeText(text);
      setInviteCopied(true);
      setTimeout(() => setInviteCopied(false), 2500);
    } catch {
      // ignore clipboard errors
    }
  };

  const busy = isSigningOut || isSavingProfile || isLinking;

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, busy, onClose]);

  if (!isOpen) return null;

  const displayName = profile.display_name || profile.username;
  const favoriteSong = profile.favorite_song ?? null;
  const useFavoriteAsAvatar = Boolean(
    favoriteSong?.use_as_avatar && favoriteSong?.artwork_url
  );

  const handleConfirmSignOut = async () => {
    setIsSigningOut(true);
    try {
      await onSignOut();
    } finally {
      setIsSigningOut(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setEditMessage(null);

    const normalizedUsername = editUsername
      .trim()
      .toLowerCase()
      .replace(/^@/, "");
    if (!/^[a-z0-9_-]{3,24}$/.test(normalizedUsername)) {
      setEditMessage({
        type: "error",
        text: t("account.handleEditError"),
      });
      return;
    }

    if (mode === "local") {
      onProfileUpdated({
        ...profile,
        username: normalizedUsername,
        display_name: editDisplayName.trim() || null,
      });
      setView("menu");
      return;
    }

    setIsSavingProfile(true);
    try {
      const res = await updateProfileAction({
        username: normalizedUsername,
        display_name: editDisplayName.trim() || null,
      });
      if (res.error) {
        setEditMessage({ type: "error", text: res.error });
        return;
      }
      if (res.data) {
        onProfileUpdated({
          ...res.data,
          favorite_song:
            res.data.favorite_song ?? profile.favorite_song ?? null,
        });
        setView("menu");
      }
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleLinkEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setLinkMessage(null);

    const supabase = createClient();
    if (!supabase) {
      setLinkMessage({
        type: "error",
        text: t("account.supabaseNotConfigured"),
      });
      return;
    }

    setIsLinking(true);
    try {
      const { error } = await supabase.auth.updateUser({
        email: linkEmail.trim(),
        password: linkPassword,
      });
      if (error) {
        throw error;
      }

      setLinkMessage({
        type: "success",
        text: t("account.linkSuccess"),
      });
      setLinkPassword("");
      onAccountLinked?.();
    } catch (err) {
      setLinkMessage({
        type: "error",
        text: (err as Error).message || t("account.linkError"),
      });
    } finally {
      setIsLinking(false);
    }
  };

  const headerTitle =
    view === "edit"
      ? t("account.titleEdit")
      : view === "link"
        ? t("account.titleLink")
        : view === "signout"
          ? t("account.titleSignout")
          : view === "notifications"
            ? t("account.titleNotifications")
            : t("account.titleMenu");

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-3 backdrop-blur-md sm:items-center sm:p-4"
      onClick={() => {
        if (!busy) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={t("nav.accountMenu")}
    >
      <div
        className="liquid-sheet max-h-[90dvh] w-full max-w-sm overflow-y-auto rounded-[30px] p-5 text-white"
        style={{
          marginBottom: "env(safe-area-inset-bottom, 0px)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="mb-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {view !== "menu" && (
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setView("menu");
                  setEditMessage(null);
                  setLinkMessage(null);
                }}
                aria-label={t("common.back")}
                className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-white/75 transition hover:bg-white/20 hover:text-white disabled:opacity-50 cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
              </button>
            )}
            <h2 className="text-sm font-bold tracking-tight text-white/90">
              {headerTitle}
            </h2>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            aria-label={t("common.close")}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white/75 transition hover:bg-white/20 hover:text-white disabled:opacity-50 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* VIEW 1: MAIN MENU */}
        {view === "menu" && (
          <>
            {/* Profile Summary Card */}
            <div className="liquid-card mb-3.5 flex items-center gap-3.5 rounded-2xl p-3.5">
              <ProfileAvatar profile={profile} className="h-11 w-11 text-base" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-white">
                  {displayName}
                </p>
                <p className="truncate text-xs text-white/55">
                  @{profile.username} ・{" "}
                  {t("common.songsUnit", { count: songCount })}
                </p>
                {mode === "local" ? (
                  <div className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-white/75">
                    <Disc3 className="h-3 w-3" />
                    {t("account.localMode")}
                  </div>
                ) : isAnonymous ? (
                  <div className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-200 ring-1 ring-amber-400/30">
                    <Sparkles className="h-3 w-3" />
                    {t("account.guestMode")}
                  </div>
                ) : (
                  <div className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300 ring-1 ring-emerald-400/25">
                    <Cloud className="h-3 w-3" />
                    {t("account.cloudSyncConnected")}
                  </div>
                )}
              </div>
            </div>

            {/* 2-Tab Segmented Control */}
            <div
              role="tablist"
              aria-label={t("nav.accountMenu")}
              className="mb-3.5 grid grid-cols-2 gap-1 rounded-2xl bg-white/[0.06] p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "profile"}
                onClick={() => setActiveTab("profile")}
                className={`rounded-xl py-1.5 text-xs font-bold transition cursor-pointer ${
                  activeTab === "profile"
                    ? "bg-white text-zinc-950 shadow-sm"
                    : "text-white/65 hover:text-white"
                }`}
              >
                {t("account.tabProfile")}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "settings"}
                onClick={() => setActiveTab("settings")}
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-1.5 text-xs font-bold transition cursor-pointer ${
                  activeTab === "settings"
                    ? "bg-white text-zinc-950 shadow-sm"
                    : "text-white/65 hover:text-white"
                }`}
              >
                <span>{t("account.tabSettings")}</span>
                {isAnonymous && activeTab !== "settings" && (
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 rounded-full bg-amber-400"
                  />
                )}
              </button>
            </div>

            {/* Tab Panels (stacked in same grid cell to keep height identical) */}
            <div className="grid">
              {/* TAB 1: PROFILE */}
              <div
                role="tabpanel"
                aria-hidden={activeTab !== "profile"}
                inert={activeTab !== "profile"}
                className={`col-start-1 row-start-1 flex flex-col gap-2 ${
                  activeTab === "profile"
                    ? ""
                    : "pointer-events-none invisible select-none"
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setEditUsername(profile.username);
                    setEditDisplayName(profile.display_name ?? "");
                    setEditMessage(null);
                    setView("edit");
                  }}
                  className="flex w-full items-center justify-between gap-2 rounded-2xl bg-white/[0.06] px-3.5 py-3 text-xs font-semibold text-white/90 transition hover:bg-white/[0.12] cursor-pointer"
                >
                  <span className="flex items-center gap-2.5">
                    <Pencil className="h-4 w-4 text-fuchsia-300" />
                    {t("account.editProfile")}
                  </span>
                  <ChevronRight className="h-3.5 w-3.5 text-white/35" />
                </button>

                {(onOpenFavoritePicker ||
                  (favoriteSong?.artwork_url && onToggleFavoriteAvatar)) && (
                  <div className="divide-y divide-white/[0.08] overflow-hidden rounded-2xl bg-white/[0.06]">
                    {onOpenFavoritePicker && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenFavoritePicker();
                        }}
                        className="flex w-full items-center justify-between gap-2 px-3.5 py-3 text-xs font-semibold text-white/90 transition hover:bg-white/[0.08] cursor-pointer"
                      >
                        <span className="flex items-center gap-2.5">
                          <Sparkles className="h-4 w-4 text-rose-300" />
                          {t("account.favoriteSong")}
                        </span>
                        <span className="max-w-[130px] truncate text-[11px] text-white/55">
                          {favoriteSong ? favoriteSong.title : t("common.unset")}
                        </span>
                      </button>
                    )}

                    {favoriteSong?.artwork_url && onToggleFavoriteAvatar && (
                      <button
                        type="button"
                        role="switch"
                        aria-checked={useFavoriteAsAvatar}
                        onClick={() =>
                          onToggleFavoriteAvatar(!useFavoriteAsAvatar)
                        }
                        className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-xs font-semibold text-white/85 transition hover:bg-white/[0.08] cursor-pointer"
                      >
                        <span className="flex items-center gap-2.5">
                          <ImageIcon className="h-4 w-4 text-amber-300" />
                          {t("account.useCoverAsAvatar")}
                        </span>
                        <span
                          className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition ${
                            useFavoriteAsAvatar ? "bg-rose-500" : "bg-white/20"
                          }`}
                        >
                          <span
                            className={`inline-block h-3.5 w-3.5 rounded-full bg-white transition-transform ${
                              useFavoriteAsAvatar
                                ? "translate-x-4.5"
                                : "translate-x-1"
                            }`}
                          />
                        </span>
                      </button>
                    )}
                  </div>
                )}

                <Link
                  href={`/u/${profile.username}`}
                  onClick={onClose}
                  className="flex w-full items-center justify-between gap-2 rounded-2xl bg-white/[0.06] px-3.5 py-3 text-xs font-semibold text-white/90 transition hover:bg-white/[0.12]"
                >
                  <span className="flex items-center gap-2.5">
                    <ExternalLink className="h-4 w-4 text-sky-300" />
                    {t("account.openPublicProfile")}
                  </span>
                  <ChevronRight className="h-3.5 w-3.5 text-white/35" />
                </Link>

                <div className="grid grid-cols-2 gap-2 pt-0.5">
                  <button
                    type="button"
                    title={t("account.openShareStudio")}
                    onClick={() => {
                      onClose();
                      onOpenShareHub();
                    }}
                    className="flex items-center justify-center gap-2 rounded-2xl bg-white/[0.06] px-3 py-3 text-xs font-semibold text-white/90 transition hover:bg-white/[0.12] cursor-pointer"
                  >
                    <Share2 className="h-4 w-4 text-rose-300" />
                    <span className="truncate">{t("account.shareShort")}</span>
                  </button>

                  <button
                    type="button"
                    title={t("account.copyInviteButton")}
                    onClick={handleCopyInvite}
                    className="flex items-center justify-center gap-2 rounded-2xl bg-white/[0.06] px-3 py-3 text-xs font-semibold text-white/90 transition hover:bg-white/[0.12] cursor-pointer"
                  >
                    {inviteCopied ? (
                      <Check className="h-4 w-4 text-emerald-300" />
                    ) : (
                      <Copy className="h-4 w-4 text-emerald-300" />
                    )}
                    <span className="truncate">
                      {inviteCopied
                        ? t("common.copiedShort")
                        : t("account.copyInviteShort")}
                    </span>
                  </button>
                </div>
              </div>

              {/* TAB 2: SETTINGS */}
              <div
                role="tabpanel"
                aria-hidden={activeTab !== "settings"}
                inert={activeTab !== "settings"}
                className={`col-start-1 row-start-1 flex flex-col gap-3 ${
                  activeTab === "settings"
                    ? ""
                    : "pointer-events-none invisible select-none"
                }`}
              >
                {/* Guest Account Linking CTA */}
                {isAnonymous && (
                  <div className="space-y-1.5">
                    <button
                      type="button"
                      onClick={() => setView("link")}
                      className="flex w-full items-center justify-between gap-2 rounded-2xl border border-amber-400/30 bg-amber-500/12 px-3.5 py-3 text-left transition hover:bg-amber-500/20 cursor-pointer"
                    >
                      <div className="flex items-start gap-2.5">
                        <Link2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                        <div>
                          <p className="text-xs font-bold text-amber-100">
                            {t("account.linkEmailCtaTitle")}
                          </p>
                          <p className="mt-0.5 text-[11px] leading-snug text-amber-200/75">
                            {t("account.linkEmailCtaDesc")}
                          </p>
                        </div>
                      </div>
                      <ChevronRight className="h-4 w-4 shrink-0 text-amber-200/60" />
                    </button>
                    <p className="px-1 text-[10px] leading-relaxed text-white/45">
                      {t("account.guestRetentionNote")}
                    </p>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setView("notifications")}
                  className="flex w-full items-center justify-between gap-2 rounded-2xl bg-white/[0.06] px-3.5 py-3 text-xs font-semibold text-white/90 transition hover:bg-white/[0.12] cursor-pointer"
                >
                  <span className="flex items-center gap-2.5">
                    <Bell className="h-4 w-4 text-amber-300" />
                    {t("account.notificationsMenu")}
                  </span>
                  <ChevronRight className="h-3.5 w-3.5 text-white/35" />
                </button>

                {/* Language Switcher */}
                <div className="rounded-2xl bg-white/[0.04] p-3">
                  <LanguageSwitcher variant="grid" />
                </div>

                {/* Destructive / Auth Section */}
                <div className="mt-auto border-t border-white/10 pt-3">
                  {mode === "local" ? (
                    <Link
                      href="/login"
                      onClick={onClose}
                      className="liquid-cta flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-bold text-white"
                    >
                      {t("nav.cloudLogin")}
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setView("signout")}
                      className="flex w-full items-center justify-center gap-2 rounded-2xl bg-rose-500/12 px-4 py-2.5 text-xs font-semibold text-rose-300 ring-1 ring-rose-400/20 transition hover:bg-rose-500/22 hover:text-rose-200 cursor-pointer"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      {t("account.signOut")}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </>
        )}

        {/* VIEW 2: PROFILE EDIT */}
        {view === "edit" && (
          <form onSubmit={handleSaveProfile} className="space-y-3.5">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-white/75">
                {t("account.nicknameLabel")}
              </label>
              <input
                type="text"
                value={editDisplayName}
                onChange={(e) => setEditDisplayName(e.target.value)}
                placeholder={t("account.nicknamePlaceholder")}
                maxLength={32}
                className="w-full rounded-2xl border border-white/15 bg-white/[0.05] px-3.5 py-2.5 text-sm text-white placeholder:text-white/35 focus:border-rose-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-white/75">
                {t("account.handleLabel")}
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-white/40" />
                <input
                  type="text"
                  value={editUsername}
                  onChange={(e) => setEditUsername(e.target.value)}
                  placeholder={t("account.handlePlaceholder")}
                  minLength={2}
                  maxLength={24}
                  required
                  className="w-full rounded-2xl border border-white/15 bg-white/[0.05] py-2.5 pr-3.5 pl-10 text-sm text-white placeholder:text-white/35 focus:border-rose-400 focus:outline-none"
                />
              </div>
              <p className="mt-1.5 text-[11px] leading-relaxed text-white/45">
                {t("account.handleHelp")}
              </p>
            </div>

            {editMessage && (
              <p
                className={`rounded-xl px-3 py-2 text-xs leading-relaxed ${
                  editMessage.type === "error"
                    ? "bg-red-500/15 text-red-300"
                    : "bg-emerald-500/15 text-emerald-300"
                }`}
              >
                {editMessage.text}
              </p>
            )}

            <button
              type="submit"
              disabled={isSavingProfile}
              className="liquid-cta flex w-full items-center justify-center gap-1.5 rounded-full py-2.5 text-xs font-semibold text-white transition active:scale-95 disabled:opacity-60 cursor-pointer"
            >
              {isSavingProfile ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Check className="h-3.5 w-3.5" />
              )}
              {t("account.saveChanges")}
            </button>
          </form>
        )}

        {/* VIEW 3: ACCOUNT LINKING (GUEST -> EMAIL) */}
        {view === "link" && (
          <form onSubmit={handleLinkEmail} className="space-y-3.5">
            <p className="rounded-2xl bg-white/[0.05] p-3 text-xs leading-relaxed text-white/70">
              {t("account.linkIntro")}
            </p>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-white/75">
                {t("auth.emailLabel")}
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-white/40" />
                <input
                  type="email"
                  value={linkEmail}
                  onChange={(e) => setLinkEmail(e.target.value)}
                  placeholder={t("auth.emailPlaceholder")}
                  required
                  className="w-full rounded-2xl border border-white/15 bg-white/[0.05] py-2.5 pr-3.5 pl-10 text-sm text-white placeholder:text-white/35 focus:border-rose-400 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-white/75">
                {t("account.passwordMinLabel")}
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-white/40" />
                <input
                  type="password"
                  value={linkPassword}
                  onChange={(e) => setLinkPassword(e.target.value)}
                  placeholder={t("auth.passwordPlaceholder")}
                  minLength={6}
                  required
                  className="w-full rounded-2xl border border-white/15 bg-white/[0.05] py-2.5 pr-3.5 pl-10 text-sm text-white placeholder:text-white/35 focus:border-rose-400 focus:outline-none"
                />
              </div>
            </div>

            {linkMessage && (
              <p
                className={`rounded-xl px-3 py-2 text-xs leading-relaxed ${
                  linkMessage.type === "error"
                    ? "bg-red-500/15 text-red-300"
                    : "bg-emerald-500/15 text-emerald-300"
                }`}
              >
                {linkMessage.text}
              </p>
            )}

            <button
              type="submit"
              disabled={isLinking}
              className="liquid-cta flex w-full items-center justify-center gap-1.5 rounded-full py-2.5 text-xs font-semibold text-white transition active:scale-95 disabled:opacity-60 cursor-pointer"
            >
              {isLinking ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Link2 className="h-3.5 w-3.5" />
              )}
              {t("account.linkSubmit")}
            </button>
          </form>
        )}

        {/* VIEW 4: SIGN OUT CONFIRM */}
        {view === "signout" && (
          <div className="space-y-4">
            <div className="rounded-2xl bg-white/[0.05] p-4">
              <p className="flex items-center gap-1.5 text-sm font-semibold text-white">
                {isAnonymous && (
                  <ShieldAlert className="h-4 w-4 shrink-0 text-amber-300" />
                )}
                {t("account.signoutConfirmTitle")}
              </p>
              {isAnonymous ? (
                <p className="mt-1.5 text-xs leading-relaxed text-amber-200/85">
                  {t("account.signoutGuestWarning")}
                </p>
              ) : (
                <p className="mt-1.5 text-xs leading-relaxed text-white/65">
                  {t("account.signoutCloudNote")}
                </p>
              )}
            </div>

            {isAnonymous && (
              <button
                type="button"
                disabled={isSigningOut}
                onClick={() => setView("link")}
                className="liquid-cta flex w-full items-center justify-center gap-1.5 rounded-full py-2.5 text-xs font-semibold text-white transition active:scale-95 disabled:opacity-50 cursor-pointer"
              >
                <Link2 className="h-3.5 w-3.5" />
                {t("account.linkFirstButton")}
              </button>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={isSigningOut}
                onClick={() => setView("menu")}
                className="liquid-pill rounded-full py-2.5 text-xs font-semibold text-white/90 transition active:scale-95 disabled:opacity-50 cursor-pointer"
              >
                {t("common.cancel")}
              </button>
              <button
                type="button"
                disabled={isSigningOut}
                onClick={handleConfirmSignOut}
                className="inline-flex items-center justify-center gap-1.5 rounded-full bg-rose-500 py-2.5 text-xs font-semibold text-white shadow-lg shadow-rose-500/30 transition hover:bg-rose-400 active:scale-95 disabled:opacity-60 cursor-pointer"
              >
                {isSigningOut ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    {t("common.processing")}
                  </>
                ) : (
                  <>
                    <LogOut className="h-3.5 w-3.5" />
                    {t("account.signoutButton")}
                  </>
                )}
              </button>
            </div>
          </div>
        )}
        {/* VIEW 5: NOTIFICATIONS */}
        {view === "notifications" && (
          <NotificationSettingsPanel mode={mode} />
        )}
      </div>
    </div>
  );
}

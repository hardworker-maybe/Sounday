"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Loader2,
  Lock,
  Mail,
  Sparkles,
  User,
  UserPlus,
} from "lucide-react";
import { SoundayIcon } from "@/components/brand/SoundayIcon";
import { useI18n } from "@/components/i18n/I18nProvider";
import { LanguageSwitcher } from "@/components/i18n/LanguageSwitcher";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

interface AuthStartScreenProps {
  defaultTab?: "login" | "signup";
}

export function AuthStartScreen({
  defaultTab = "signup",
}: AuthStartScreenProps) {
  const router = useRouter();
  const { t } = useI18n();
  const configured = isSupabaseConfigured();

  const [tab, setTab] = useState<"login" | "signup">(defaultTab);
  const [guestStep, setGuestStep] = useState(false);
  const [guestNickname, setGuestNickname] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isGuestLoading, setIsGuestLoading] = useState(false);
  const [message, setMessage] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  const handleOpenGuestStep = () => {
    setMessage(null);
    setGuestStep(true);
  };

  const handleGuestStart = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);

    const trimmedNickname = guestNickname.trim();
    if (!trimmedNickname) {
      setMessage({
        type: "error",
        text: t("auth.guestNicknameRequired"),
      });
      return;
    }

    const supabase = createClient();
    if (!supabase) {
      setMessage({
        type: "error",
        text: t("auth.supabaseUnsetError"),
      });
      return;
    }

    setIsGuestLoading(true);
    try {
      const randomSuffix = Math.random().toString(36).slice(2, 10);
      const { error } = await supabase.auth.signInAnonymously({
        options: {
          data: {
            username: `guest_${randomSuffix}`,
            display_name: trimmedNickname.slice(0, 32),
          },
        },
      });
      if (error) {
        if (error.message.toLowerCase().includes("anonymous")) {
          throw new Error(t("auth.anonymousDisabledError"));
        }
        throw error;
      }
      router.push("/");
      router.refresh();
    } catch (err) {
      setMessage({
        type: "error",
        text: (err as Error).message || t("auth.guestCreateError"),
      });
    } finally {
      setIsGuestLoading(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);

    const supabase = createClient();
    if (!supabase) {
      setMessage({
        type: "error",
        text: t("auth.supabaseUnsetError"),
      });
      return;
    }

    setIsLoading(true);
    try {
      if (tab === "login") {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
        router.push("/");
        router.refresh();
      } else {
        const cleanUsername = username
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9_-]/g, "");
        if (cleanUsername.length < 2) {
          throw new Error(t("auth.handleInvalid"));
        }

        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback`,
            data: {
              username: cleanUsername,
              display_name: displayName.trim() || cleanUsername,
            },
          },
        });
        if (error) throw error;

        if (data.session) {
          router.push("/");
          router.refresh();
          return;
        }

        setMessage({
          type: "success",
          text: t("auth.signupSuccess"),
        });
      }
    } catch (err) {
      setMessage({
        type: "error",
        text: (err as Error).message || t("auth.authError"),
      });
    } finally {
      setIsLoading(false);
    }
  };

  const busy = isLoading || isGuestLoading;

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-3 flex justify-end">
          <LanguageSwitcher variant="compact" />
        </div>

        <div className="liquid-glass-strong rounded-[32px] border border-white/12 p-6 shadow-2xl sm:p-7">
          {/* Brand Header */}
          <div className="mb-6 flex flex-col items-center text-center">
            <SoundayIcon className="mb-3.5 h-14 w-14 shadow-lg shadow-rose-500/25" />
            <h1 className="text-2xl font-bold tracking-tight text-white">
              Sounday
            </h1>
            <p className="mt-1.5 text-xs leading-relaxed text-white/60">
              {t("auth.tagline")}
            </p>
          </div>

          {!configured && (
            <div className="mb-5 rounded-2xl border border-amber-500/25 bg-amber-500/10 p-3.5 text-xs leading-relaxed text-amber-200">
              <p className="font-semibold">{t("auth.supabaseUnsetTitle")}</p>
              <p className="mt-1 text-amber-200/80">
                {t("auth.supabaseUnsetBody")}
              </p>
            </div>
          )}

          {guestStep ? (
            <form onSubmit={handleGuestStart} className="space-y-4">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setGuestStep(false);
                    setMessage(null);
                  }}
                  aria-label={t("common.back")}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-white/75 transition hover:bg-white/20 hover:text-white disabled:opacity-50 cursor-pointer"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <div>
                  <h2 className="text-sm font-bold text-white">
                    {t("auth.guestNicknameTitle")}
                  </h2>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-white/55">
                    {t("auth.guestNicknameSubtitle")}
                  </p>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-white/75">
                  {t("auth.nicknameLabel")}
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-white/40" />
                  <input
                    type="text"
                    value={guestNickname}
                    onChange={(e) => setGuestNickname(e.target.value)}
                    placeholder={t("auth.nicknamePlaceholder")}
                    maxLength={32}
                    required
                    autoFocus
                    className="w-full rounded-2xl border border-white/15 bg-white/[0.04] py-3 pr-3.5 pl-10 text-sm text-white placeholder:text-white/35 focus:border-rose-400 focus:outline-none"
                  />
                </div>
                <p className="mt-2 text-[11px] leading-relaxed text-white/45">
                  {t("auth.guestNicknameHint")}
                </p>
              </div>

              {message && (
                <p
                  className={`rounded-xl px-3.5 py-2.5 text-xs leading-relaxed ${
                    message.type === "error"
                      ? "bg-red-500/15 text-red-300"
                      : "bg-emerald-500/15 text-emerald-300"
                  }`}
                >
                  {message.text}
                </p>
              )}

              <button
                type="submit"
                disabled={busy || !configured || !guestNickname.trim()}
                className="liquid-cta flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-bold text-white shadow-lg shadow-rose-500/25 transition hover:brightness-110 active:scale-[0.99] disabled:opacity-50 cursor-pointer"
              >
                {isGuestLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
                {t("auth.guestNicknameSubmit")}
              </button>
            </form>
          ) : (
            <>
              {/* Primary Action: Continue as Guest */}
              <div className="mb-5">
                <button
                  type="button"
                  onClick={handleOpenGuestStep}
                  disabled={busy || !configured}
                  className="liquid-cta flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-bold text-white shadow-lg shadow-rose-500/25 transition hover:brightness-110 active:scale-[0.99] disabled:opacity-50 cursor-pointer"
                >
                  <Sparkles className="h-4 w-4" />
                  {t("auth.guestStartButton")}
                </button>
                <p className="mt-2 text-center text-[11px] leading-relaxed text-white/50">
                  {t("auth.guestNoteLine1")}
                  <br />
                  {t("auth.guestNoteLine2")}
                </p>
              </div>

              {/* Divider */}
              <div className="relative my-5 flex items-center">
                <div className="flex-1 border-t border-white/10" />
                <span className="px-3 text-[11px] font-medium text-white/40">
                  {t("auth.orWithEmail")}
                </span>
                <div className="flex-1 border-t border-white/10" />
              </div>

              {/* Tab switcher */}
              <div className="mb-4 grid grid-cols-2 rounded-2xl border border-white/10 bg-white/[0.03] p-1">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setTab("signup");
                    setMessage(null);
                  }}
                  className={`rounded-xl py-2 text-xs font-semibold transition cursor-pointer ${
                    tab === "signup"
                      ? "bg-white text-zinc-950"
                      : "text-white/55 hover:text-white"
                  }`}
                >
                  {t("auth.signupTab")}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setTab("login");
                    setMessage(null);
                  }}
                  className={`rounded-xl py-2 text-xs font-semibold transition cursor-pointer ${
                    tab === "login"
                      ? "bg-white text-zinc-950"
                      : "text-white/55 hover:text-white"
                  }`}
                >
                  {t("auth.loginTab")}
                </button>
              </div>

              <form onSubmit={handleEmailSubmit} className="space-y-3.5">
                {tab === "signup" && (
                  <>
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-white/75">
                        {t("auth.handleLabel")}
                      </label>
                      <div className="relative">
                        <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-white/40" />
                        <input
                          type="text"
                          value={username}
                          onChange={(e) => setUsername(e.target.value)}
                          placeholder={t("auth.handlePlaceholder")}
                          required
                          className="w-full rounded-2xl border border-white/15 bg-white/[0.04] py-2.5 pr-3.5 pl-10 text-sm text-white placeholder:text-white/35 focus:border-rose-400 focus:outline-none"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-white/75">
                        {t("auth.nicknameLabel")}
                      </label>
                      <input
                        type="text"
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        placeholder={t("auth.nicknamePlaceholder")}
                        className="w-full rounded-2xl border border-white/15 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white placeholder:text-white/35 focus:border-rose-400 focus:outline-none"
                      />
                    </div>
                  </>
                )}

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-white/75">
                    {t("auth.emailLabel")}
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-white/40" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={t("auth.emailPlaceholder")}
                      required
                      className="w-full rounded-2xl border border-white/15 bg-white/[0.04] py-2.5 pr-3.5 pl-10 text-sm text-white placeholder:text-white/35 focus:border-rose-400 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-white/75">
                    {t("auth.passwordLabel")}
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-white/40" />
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={t("auth.passwordPlaceholder")}
                      minLength={6}
                      required
                      className="w-full rounded-2xl border border-white/15 bg-white/[0.04] py-2.5 pr-3.5 pl-10 text-sm text-white placeholder:text-white/35 focus:border-rose-400 focus:outline-none"
                    />
                  </div>
                </div>

                {message && (
                  <p
                    className={`rounded-xl px-3.5 py-2.5 text-xs leading-relaxed ${
                      message.type === "error"
                        ? "bg-red-500/15 text-red-300"
                        : "bg-emerald-500/15 text-emerald-300"
                    }`}
                  >
                    {message.text}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={busy || !configured}
                  className="liquid-pill flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-sm font-semibold text-white transition hover:bg-white/15 disabled:opacity-50 cursor-pointer"
                >
                  {isLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <UserPlus className="h-4 w-4" />
                  )}
                  {tab === "login" ? t("auth.loginSubmit") : t("auth.signupSubmit")}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

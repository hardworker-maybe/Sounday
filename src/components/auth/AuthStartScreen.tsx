"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Disc3,
  Loader2,
  Lock,
  Mail,
  Sparkles,
  User,
  UserPlus,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

interface AuthStartScreenProps {
  defaultTab?: "login" | "signup";
}

export function AuthStartScreen({
  defaultTab = "signup",
}: AuthStartScreenProps) {
  const router = useRouter();
  const configured = isSupabaseConfigured();

  const [tab, setTab] = useState<"login" | "signup">(defaultTab);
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

  const handleGuestStart = async () => {
    setMessage(null);

    const supabase = createClient();
    if (!supabase) {
      setMessage({
        type: "error",
        text: "Supabaseの環境変数が未設定です。.env.local を設定してください。",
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
            display_name: "ゲスト",
          },
        },
      });
      if (error) {
        if (error.message.toLowerCase().includes("anonymous")) {
          throw new Error(
            "ゲスト機能を使うには、Supabase管理画面の Authentication > Providers で「Anonymous Sign-Ins」を有効にしてください。"
          );
        }
        throw error;
      }
      router.push("/");
      router.refresh();
    } catch (err) {
      setMessage({
        type: "error",
        text: (err as Error).message || "ゲストアカウントの作成に失敗しました",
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
        text: "Supabaseの環境変数が未設定です。.env.local を設定してください。",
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
          throw new Error(
            "ハンドルは2文字以上の半角英数字・ハイフン・アンダースコアで入力してください"
          );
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
          text: "アカウントを作成しました！確認メールをチェックするか、そのままログインしてください。",
        });
      }
    } catch (err) {
      setMessage({
        type: "error",
        text: (err as Error).message || "認証に失敗しました",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const busy = isLoading || isGuestLoading;

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="liquid-glass-strong rounded-[32px] border border-white/12 p-6 shadow-2xl sm:p-7">
          {/* Brand Header */}
          <div className="mb-6 flex flex-col items-center text-center">
            <div className="liquid-cta mb-3.5 flex h-13 w-13 items-center justify-center rounded-2xl text-white shadow-lg shadow-rose-500/25">
              <Disc3 className="h-7 w-7" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-white">
              Sounday
            </h1>
            <p className="mt-1.5 text-xs leading-relaxed text-white/60">
              新しく聴いた曲を記録して、フレンドとシェアしよう
            </p>
          </div>

          {!configured && (
            <div className="mb-5 rounded-2xl border border-amber-500/25 bg-amber-500/10 p-3.5 text-xs leading-relaxed text-amber-200">
              <p className="font-semibold">Supabase 未設定</p>
              <p className="mt-1 text-amber-200/80">
                `.env.local` に `NEXT_PUBLIC_SUPABASE_URL` と
                `NEXT_PUBLIC_SUPABASE_ANON_KEY` を設定してください。
              </p>
            </div>
          )}

          {/* Primary Action: Continue as Guest */}
          <div className="mb-5">
            <button
              type="button"
              onClick={handleGuestStart}
              disabled={busy || !configured}
              className="liquid-cta flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-bold text-white shadow-lg shadow-rose-500/25 transition hover:brightness-110 active:scale-[0.99] disabled:opacity-50 cursor-pointer"
            >
              {isGuestLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              ゲストとして始める（登録不要）
            </button>
            <p className="mt-2 text-center text-[11px] leading-relaxed text-white/50">
              自動でIDを発行し、フレンド機能もすぐ使えます。
              <br />
              ハンドル・ニックネーム変更やメール連携は後からいつでも可能です。
            </p>
          </div>

          {/* Divider */}
          <div className="relative my-5 flex items-center">
            <div className="flex-1 border-t border-white/10" />
            <span className="px-3 text-[11px] font-medium text-white/40">
              またはメールアドレスで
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
              メールで新規登録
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
              ログイン
            </button>
          </div>

          <form onSubmit={handleEmailSubmit} className="space-y-3.5">
            {tab === "signup" && (
              <>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-white/75">
                    ハンドル（@ID・後から変更可）
                  </label>
                  <div className="relative">
                    <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-white/40" />
                    <input
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="例: music_lover"
                      required
                      className="w-full rounded-2xl border border-white/15 bg-white/[0.04] py-2.5 pr-3.5 pl-10 text-sm text-white placeholder:text-white/35 focus:border-rose-400 focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-white/75">
                    ニックネーム（任意・後から変更可）
                  </label>
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="例: ハル"
                    className="w-full rounded-2xl border border-white/15 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white placeholder:text-white/35 focus:border-rose-400 focus:outline-none"
                  />
                </div>
              </>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-white/75">
                メールアドレス
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-white/40" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                  className="w-full rounded-2xl border border-white/15 bg-white/[0.04] py-2.5 pr-3.5 pl-10 text-sm text-white placeholder:text-white/35 focus:border-rose-400 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-white/75">
                パスワード
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-white/40" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="6文字以上"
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
              {tab === "login" ? "メールアドレスでログイン" : "メールアドレスでアカウント作成"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

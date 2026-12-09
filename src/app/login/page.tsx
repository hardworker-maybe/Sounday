"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Disc3, Loader2, Lock, Mail, User } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export default function LoginPage() {
  const router = useRouter();
  const configured = isSupabaseConfigured();

  const [tab, setTab] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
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
        if (!cleanUsername) {
          throw new Error("ユーザー名は半角英数字・ハイフン・アンダースコアで入力してください");
        }

        const { error } = await supabase.auth.signUp({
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

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 transition hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          マイページに戻る
        </Link>

        <div className="rounded-3xl border border-white/10 bg-[#12121a] p-7 shadow-2xl">
          <div className="mb-6 flex flex-col items-center text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-500 via-fuchsia-500 to-indigo-500 text-white shadow-lg shadow-rose-500/25">
              <Disc3 className="h-6 w-6" />
            </div>
            <h1 className="text-xl font-bold text-white">新しく聞いた曲☆</h1>
            <p className="mt-1 text-xs text-zinc-400">
              クラウド同期・公開プロフィール機能を利用するにはログインしてください
            </p>
          </div>

          {!configured && (
            <div className="mb-5 rounded-2xl border border-amber-500/25 bg-amber-500/10 p-3.5 text-xs leading-relaxed text-amber-200">
              <p className="font-semibold">Supabase 未設定（ローカルモード動作中）</p>
              <p className="mt-1 text-amber-200/80">
                `.env.local` に `NEXT_PUBLIC_SUPABASE_URL` と
                `NEXT_PUBLIC_SUPABASE_ANON_KEY` を設定するとログイン・クラウド同期が有効になります。
              </p>
            </div>
          )}

          {/* Tab switcher */}
          <div className="mb-5 grid grid-cols-2 rounded-2xl border border-white/10 bg-white/[0.03] p-1">
            <button
              type="button"
              onClick={() => {
                setTab("login");
                setMessage(null);
              }}
              className={`rounded-xl py-2 text-xs font-semibold transition cursor-pointer ${
                tab === "login"
                  ? "bg-white text-zinc-950"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              ログイン
            </button>
            <button
              type="button"
              onClick={() => {
                setTab("signup");
                setMessage(null);
              }}
              className={`rounded-xl py-2 text-xs font-semibold transition cursor-pointer ${
                tab === "signup"
                  ? "bg-white text-zinc-950"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              新規登録
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {tab === "signup" && (
              <>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-zinc-300">
                    ユーザー名（公開URL `/u/ユーザー名` に使用）
                  </label>
                  <div className="relative">
                    <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                    <input
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="例: music_lover"
                      required
                      className="w-full rounded-2xl border border-white/15 bg-white/[0.04] py-2.5 pr-3.5 pl-10 text-sm text-white placeholder:text-zinc-500 focus:border-rose-400 focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-zinc-300">
                    表示名（任意）
                  </label>
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="例: ハル"
                    className="w-full rounded-2xl border border-white/15 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-rose-400 focus:outline-none"
                  />
                </div>
              </>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-zinc-300">
                メールアドレス
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                  className="w-full rounded-2xl border border-white/15 bg-white/[0.04] py-2.5 pr-3.5 pl-10 text-sm text-white placeholder:text-zinc-500 focus:border-rose-400 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-zinc-300">
                パスワード
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="6文字以上"
                  minLength={6}
                  required
                  className="w-full rounded-2xl border border-white/15 bg-white/[0.04] py-2.5 pr-3.5 pl-10 text-sm text-white placeholder:text-zinc-500 focus:border-rose-400 focus:outline-none"
                />
              </div>
            </div>

            {message && (
              <p
                className={`rounded-xl px-3.5 py-2.5 text-xs ${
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
              disabled={isLoading || !configured}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-rose-500 to-fuchsia-600 py-3 text-sm font-semibold text-white shadow-lg shadow-rose-500/25 transition hover:brightness-110 disabled:opacity-50 cursor-pointer"
            >
              {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
              {tab === "login" ? "ログイン" : "アカウントを作成"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

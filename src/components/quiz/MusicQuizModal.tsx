"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import {
  CalendarCheck2,
  Check,
  Disc3,
  Music,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Star,
  Trophy,
  Users,
  X,
} from "lucide-react";
import type { Profile, SongLog } from "@/types/song";
import type { FriendSongLog } from "@/types/friends";
import {
  buildDailyTitleQuestion,
  buildDailyWhoQuestion,
  computeDailyQuizStats,
  getPlayableUniqueSongs,
  makeDailyQuizKey,
  type DailyQuizAnswer,
  type DailyQuizHistoryMap,
  type QuizChoice,
  type QuizMode,
} from "@/lib/musicQuiz";
import { ProfileAvatar } from "@/components/songs/AccountMenuModal";
import { useI18n } from "@/components/i18n/I18nProvider";
import { useTheme } from "@/components/theme/ThemeProvider";
import { formatDateWithWeekday } from "@/lib/i18n/format";
import type { ThemeId } from "@/lib/themes";

interface MusicQuizModalProps {
  isOpen: boolean;
  mode: QuizMode;
  todayIso: string;
  mySongs: SongLog[];
  currentProfile: Profile;
  friends: Profile[];
  friendSongs: FriendSongLog[];
  history: DailyQuizHistoryMap;
  onSaveAnswer: (answer: DailyQuizAnswer) => void;
  onClose: () => void;
}

const CHOICE_LETTERS = ["A", "B", "C", "D"] as const;

interface ChoiceBadgeColor {
  bg: string;
  color: string;
}

const THEME_CHOICE_BADGES: Record<ThemeId, [ChoiceBadgeColor, ChoiceBadgeColor, ChoiceBadgeColor, ChoiceBadgeColor]> = {
  midnight: [
    { bg: "linear-gradient(135deg, #fb7185, #e11d48)", color: "#ffffff" },
    { bg: "linear-gradient(135deg, #e879f9, #c026d3)", color: "#ffffff" },
    { bg: "linear-gradient(135deg, #a855f7, #7c3aed)", color: "#ffffff" },
    { bg: "linear-gradient(135deg, #818cf8, #4f46e5)", color: "#ffffff" },
  ],
  yumekawa: [
    { bg: "linear-gradient(135deg, #f9a8d4, #f472b6)", color: "#231230" },
    { bg: "linear-gradient(135deg, #d8b4fe, #c084fc)", color: "#231230" },
    { bg: "linear-gradient(135deg, #bae6fd, #7dd3fc)", color: "#231230" },
    { bg: "linear-gradient(135deg, #99f6e4, #5eead4)", color: "#231230" },
  ],
  kissa: [
    { bg: "linear-gradient(135deg, #f59e0b, #d97706)", color: "#fffbeb" },
    { bg: "linear-gradient(135deg, #d97706, #b45309)", color: "#fffbeb" },
    { bg: "linear-gradient(135deg, #c2410c, #9a3412)", color: "#fffbeb" },
    { bg: "linear-gradient(135deg, #92400e, #78350f)", color: "#fffbeb" },
  ],
  shinkai: [
    { bg: "linear-gradient(135deg, #38bdf8, #0284c7)", color: "#ecfeff" },
    { bg: "linear-gradient(135deg, #0ea5e9, #1d4ed8)", color: "#ecfeff" },
    { bg: "linear-gradient(135deg, #2dd4bf, #0d9488)", color: "#041621" },
    { bg: "linear-gradient(135deg, #34d399, #059669)", color: "#041621" },
  ],
  asahi: [
    { bg: "linear-gradient(135deg, #fb923c, #ea580c)", color: "#ffffff" },
    { bg: "linear-gradient(135deg, #f59e0b, #d97706)", color: "#ffffff" },
    { bg: "linear-gradient(135deg, #fb7185, #e11d48)", color: "#ffffff" },
    { bg: "linear-gradient(135deg, #34d399, #0d9488)", color: "#ffffff" },
  ],
  yurucafe: [
    { bg: "linear-gradient(135deg, #f7db86, #f2cb63)", color: "#4f3422" },
    { bg: "linear-gradient(135deg, #f4c089, #e5a365)", color: "#4f3422" },
    { bg: "linear-gradient(135deg, #d8b08c, #b9895e)", color: "#fffef9" },
    { bg: "linear-gradient(135deg, #9e6e48, #754c2e)", color: "#fffef9" },
  ],
  retro: [
    { bg: "linear-gradient(135deg, #4ade80, #22c55e)", color: "#04160d" },
    { bg: "linear-gradient(135deg, #2dd4bf, #06b6d4)", color: "#04160d" },
    { bg: "linear-gradient(135deg, #a3e635, #65a30d)", color: "#04160d" },
    { bg: "linear-gradient(135deg, #f0abfc, #e879f9)", color: "#1c0824" },
  ],
};

const CONFETTI_PARTICLES: {
  tx: string;
  ty: string;
  rot: string;
  color: string;
  size: number;
  delay: string;
}[] = [
  { tx: "-96px", ty: "-82px", rot: "-140deg", color: "#fb7185", size: 9, delay: "0ms" },
  { tx: "-64px", ty: "-105px", rot: "120deg", color: "#fbbf24", size: 8, delay: "30ms" },
  { tx: "-28px", ty: "-112px", rot: "-95deg", color: "#34d399", size: 7, delay: "50ms" },
  { tx: "18px", ty: "-116px", rot: "160deg", color: "#38bdf8", size: 9, delay: "20ms" },
  { tx: "58px", ty: "-102px", rot: "-120deg", color: "#c084fc", size: 8, delay: "40ms" },
  { tx: "95px", ty: "-78px", rot: "145deg", color: "#f472b6", size: 9, delay: "10ms" },
  { tx: "-110px", ty: "-28px", rot: "-180deg", color: "#60a5fa", size: 7, delay: "60ms" },
  { tx: "112px", ty: "-24px", rot: "170deg", color: "#fde047", size: 7, delay: "55ms" },
  { tx: "-86px", ty: "32px", rot: "90deg", color: "#5eead4", size: 8, delay: "45ms" },
  { tx: "88px", ty: "36px", rot: "-110deg", color: "#fb923c", size: 8, delay: "35ms" },
  { tx: "-44px", ty: "-66px", rot: "210deg", color: "#ffffff", size: 6, delay: "70ms" },
  { tx: "46px", ty: "-64px", rot: "-200deg", color: "#ffffff", size: 6, delay: "65ms" },
];

export function MusicQuizModal({
  isOpen,
  mode,
  todayIso,
  mySongs,
  currentProfile,
  friends,
  friendSongs,
  history,
  onSaveAnswer,
  onClose,
}: MusicQuizModalProps) {
  const { locale, t } = useI18n();
  const { theme } = useTheme();
  const isLightTheme = theme.mode === "light";
  const choiceBadges = THEME_CHOICE_BADGES[theme.id] ?? THEME_CHOICE_BADGES.midnight;

  const todayKey = makeDailyQuizKey(mode, todayIso);
  const savedAnswer = history[todayKey] ?? null;

  const question = useMemo(() => {
    if (mode === "title") {
      return buildDailyTitleQuestion(mySongs, todayIso, currentProfile.id);
    }
    return buildDailyWhoQuestion(
      currentProfile,
      mySongs,
      friends,
      friendSongs,
      todayIso
    );
  }, [mode, mySongs, todayIso, currentProfile, friends, friendSongs]);

  const playableTitleCount = useMemo(
    () => getPlayableUniqueSongs(mySongs).length,
    [mySongs]
  );

  const stats = useMemo(
    () => computeDailyQuizStats(history, mode, todayIso),
    [history, mode, todayIso]
  );

  // Audio playback state (dedicated to quiz so it never collides with mini-player)
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fadeRafRef = useRef<number | null>(null);
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const [audioProgress, setAudioProgress] = useState(0);
  const [justAnsweredOutcome, setJustAnsweredOutcome] = useState<
    "correct" | "wrong" | null
  >(null);

  const activePreviewUrl =
    savedAnswer?.songPreviewUrl ?? question?.song.preview_url ?? null;
  const activeStartOffset = savedAnswer ? 0 : (question?.startOffsetSec ?? 0);

  const stopAudio = useCallback(() => {
    if (fadeRafRef.current !== null) {
      cancelAnimationFrame(fadeRafRef.current);
      fadeRafRef.current = null;
    }
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
    }
    setIsAudioPlaying(false);
    setAudioProgress(0);
  }, []);

  // Reset transient celebration state & stop audio when closed
  useEffect(() => {
    if (!isOpen) {
      queueMicrotask(() => {
        stopAudio();
        setJustAnsweredOutcome(null);
      });
    }
  }, [isOpen, stopAudio]);

  useEffect(() => stopAudio, [stopAudio]);

  // Lock body scroll while open
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  const fadeInAudio = useCallback((audio: HTMLAudioElement) => {
    if (fadeRafRef.current !== null) {
      cancelAnimationFrame(fadeRafRef.current);
    }
    audio.volume = 0;
    const start = performance.now();
    const durationMs = 180;
    const step = (now: number) => {
      const ratio = Math.min(1, (now - start) / durationMs);
      audio.volume = ratio;
      if (ratio < 1 && !audio.paused) {
        fadeRafRef.current = requestAnimationFrame(step);
      } else {
        fadeRafRef.current = null;
      }
    };
    fadeRafRef.current = requestAnimationFrame(step);
  }, []);

  const playClip = useCallback(
    (previewUrl: string | null, startSec: number) => {
      const audio = audioRef.current;
      if (!audio || !previewUrl) {
        setIsAudioPlaying(false);
        setAudioProgress(0);
        return;
      }

      if (fadeRafRef.current !== null) {
        cancelAnimationFrame(fadeRafRef.current);
        fadeRafRef.current = null;
      }

      const seekAndPlay = () => {
        const maxDuration =
          Number.isFinite(audio.duration) && audio.duration > 0
            ? audio.duration
            : 30;
        const safeStart = Math.min(startSec, Math.max(0, maxDuration - 2));
        try {
          audio.currentTime = safeStart;
        } catch {
          // ignore before metadata
        }
        audio.volume = 0;
        audio
          .play()
          .then(() => {
            setIsAudioPlaying(true);
            fadeInAudio(audio);
          })
          .catch(() => {
            setIsAudioPlaying(false);
          });
      };

      if (audio.src === previewUrl && audio.readyState >= 1) {
        seekAndPlay();
      } else {
        audio.pause();
        audio.src = previewUrl;
        audio.load();
        const handleReady = () => {
          audio.removeEventListener("loadedmetadata", handleReady);
          audio.removeEventListener("canplay", handleReady);
          seekAndPlay();
        };
        audio.addEventListener("loadedmetadata", handleReady, { once: true });
        audio.addEventListener("canplay", handleReady, { once: true });
      }
    },
    [fadeInAudio]
  );

  // Auto-play today's question immediately when opened (if unanswered)
  useEffect(() => {
    if (!isOpen || savedAnswer || !question?.song.preview_url) return;
    playClip(question.song.preview_url, question.startOffsetSec);
  }, [isOpen, savedAnswer, question, playClip]);

  // Audio progress listeners
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handleTimeUpdate = () => {
      const dur =
        Number.isFinite(audio.duration) && audio.duration > 0
          ? audio.duration
          : 30;
      const span = Math.max(1, dur - activeStartOffset);
      const elapsed = Math.max(0, audio.currentTime - activeStartOffset);
      setAudioProgress(Math.min(100, (elapsed / span) * 100));
    };

    const handleEnded = () => {
      setIsAudioPlaying(false);
      setAudioProgress(100);
    };
    const handlePause = () => setIsAudioPlaying(false);
    const handlePlay = () => setIsAudioPlaying(true);

    audio.addEventListener("timeupdate", handleTimeUpdate);
    audio.addEventListener("ended", handleEnded);
    audio.addEventListener("pause", handlePause);
    audio.addEventListener("play", handlePlay);

    return () => {
      audio.removeEventListener("timeupdate", handleTimeUpdate);
      audio.removeEventListener("ended", handleEnded);
      audio.removeEventListener("pause", handlePause);
      audio.removeEventListener("play", handlePlay);
    };
  }, [activeStartOffset]);

  const handleTogglePlayPause = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !activePreviewUrl) return;

    if (isAudioPlaying) {
      audio.pause();
      setIsAudioPlaying(false);
    } else if (audio.src === activePreviewUrl && audio.readyState >= 1) {
      audio.volume = 1;
      audio
        .play()
        .then(() => setIsAudioPlaying(true))
        .catch(() => setIsAudioPlaying(false));
    } else {
      playClip(activePreviewUrl, activeStartOffset);
    }
  }, [activePreviewUrl, activeStartOffset, isAudioPlaying, playClip]);

  const handleSelectChoice = useCallback(
    (choice: QuizChoice) => {
      if (!question || savedAnswer) return;

      const correctChoice = question.choices.find((c) => c.isCorrect);
      const answer: DailyQuizAnswer = {
        dateIso: todayIso,
        mode,
        questionId: question.id,
        selectedChoiceId: choice.id,
        correctChoiceId: question.correctChoiceId,
        isCorrect: choice.isCorrect,
        answeredAt: new Date().toISOString(),
        songTitle: question.song.title,
        songArtist: question.song.artist,
        songArtworkUrl: question.song.artwork_url,
        songPreviewUrl: question.song.preview_url,
        songListenedDate: question.song.listened_date,
        songRating: question.song.rating,
        songMemo: question.song.memo,
        authorName: question.author
          ? question.author.display_name || question.author.username
          : null,
        authorUsername: question.author?.username ?? null,
        otherListenerNames: question.otherListeners?.map(
          (p) => p.display_name || p.username
        ),
        selectedLabel: choice.label,
        correctLabel: correctChoice?.label ?? question.song.title,
      };

      setJustAnsweredOutcome(choice.isCorrect ? "correct" : "wrong");
      onSaveAnswer(answer);
    },
    [question, savedAnswer, todayIso, mode, onSaveAnswer]
  );

  // Keyboard shortcuts (1-4 to pick, Esc to close)
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if (!savedAnswer && question) {
        const num = Number(e.key);
        if (num >= 1 && num <= question.choices.length) {
          e.preventDefault();
          handleSelectChoice(question.choices[num - 1]);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, savedAnswer, question, handleSelectChoice, onClose]);

  if (!isOpen) return null;

  const isAnswered = savedAnswer !== null;
  const displayArtwork =
    savedAnswer?.songArtworkUrl ?? question?.song.artwork_url ?? null;
  const displayTitle = savedAnswer?.songTitle ?? question?.song.title ?? "";
  const displayArtist =
    savedAnswer?.songArtist ?? question?.song.artist ?? null;
  const displayDate =
    savedAnswer?.songListenedDate ?? question?.song.listened_date ?? todayIso;
  const displayRating =
    savedAnswer?.songRating ?? question?.song.rating ?? null;
  const displayMemo = savedAnswer?.songMemo ?? question?.song.memo ?? null;
  const displayAuthorName =
    savedAnswer?.authorName ??
    (question?.author
      ? question.author.display_name || question.author.username
      : null);
  const displayOtherListeners =
    savedAnswer?.otherListenerNames ??
    question?.otherListeners?.map((p) => p.display_name || p.username) ??
    [];

  const showSameDayChoices =
    question !== null &&
    (!savedAnswer || savedAnswer.questionId === question.id);

  const accentGradient =
    mode === "who" ? "var(--quiz-vinyl-who-label)" : "var(--quiz-vinyl-label)";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 backdrop-blur-md sm:p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <audio ref={audioRef} preload="auto" />

      <div className="liquid-sheet relative flex max-h-[92vh] w-full max-w-md flex-col overflow-hidden rounded-[32px] text-white shadow-2xl">
        {/* Ambient blurred artwork aura behind the entire modal (light-theme safe!) */}
        {displayArtwork && (
          <div
            className="pointer-events-none absolute inset-0 overflow-hidden"
            aria-hidden
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={displayArtwork}
              alt=""
              className={`h-full w-full scale-125 object-cover blur-3xl saturate-150 transition-opacity duration-700 ${
                isLightTheme ? "opacity-22" : "opacity-28"
              }`}
            />
            <div
              className={`absolute inset-0 ${
                isLightTheme
                  ? "bg-gradient-to-b from-[#fdfbf6]/75 via-[#fdfbf6]/84 to-[#fdfbf6]/92"
                  : "bg-gradient-to-b from-black/35 via-black/45 to-black/70"
              }`}
            />
          </div>
        )}

        {/* Header */}
        <div className="relative z-10 flex items-center justify-between border-b border-white/12 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full shadow-md ring-1 ring-white/30"
              style={{
                background: accentGradient,
                color: theme.id === "yurucafe" ? "#4f3422" : "#ffffff",
              }}
            >
              {mode === "who" ? (
                <Users className="h-4 w-4" />
              ) : (
                <Music className="h-4 w-4" />
              )}
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-white/65 leading-tight">
                {t("quiz.dailyBadge")} ·{" "}
                {formatDateWithWeekday(todayIso, locale)}
              </p>
              <h2 className="truncate text-sm font-extrabold tracking-tight leading-tight">
                {mode === "who"
                  ? t("quiz.whoModeName")
                  : t("quiz.titleModeName")}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t("common.close")}
            className="liquid-pill inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white/85 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body (compact layout designed to fit without scrolling) */}
        <div className="relative z-10 flex-1 overflow-y-auto px-4 py-3.5">
          {!question && !savedAnswer ? (
            <div className="space-y-3 py-8 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-white/10 ring-1 ring-white/15">
                {mode === "who" ? (
                  <Users className="h-6 w-6 text-white/60" />
                ) : (
                  <Music className="h-6 w-6 text-white/60" />
                )}
              </div>
              <p className="text-sm font-semibold text-white/85">
                {mode === "who"
                  ? t("quiz.needMoreWhoSongs")
                  : t("quiz.needMoreTitleSongs", { count: playableTitleCount })}
              </p>
              <button
                type="button"
                onClick={onClose}
                className="liquid-pill mt-2 inline-flex rounded-full px-5 py-2 text-xs font-bold text-white cursor-pointer"
              >
                {t("common.close")}
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {/* Compact Horizontal Player + Integrated Reveal Stage */}
              <div
                className={`relative overflow-hidden rounded-3xl p-3.5 shadow-inner ${
                  isLightTheme
                    ? "bg-white/78 ring-1 ring-black/10"
                    : "bg-white/[0.08] ring-1 ring-white/18"
                }`}
              >
                {/* Confetti burst when user gets today's answer right */}
                {justAnsweredOutcome === "correct" && (
                  <div
                    className="pointer-events-none absolute top-12 left-1/2 z-20"
                    aria-hidden
                  >
                    {CONFETTI_PARTICLES.map((p, idx) => (
                      <span
                        key={idx}
                        className="quiz-confetti-piece rounded-sm"
                        style={
                          {
                            width: `${p.size}px`,
                            height: `${Math.max(4, p.size - 2)}px`,
                            backgroundColor: p.color,
                            animationDelay: p.delay,
                            "--tx": p.tx,
                            "--ty": p.ty,
                            "--rot": p.rot,
                          } as CSSProperties
                        }
                      />
                    ))}
                  </div>
                )}

                <div className="flex items-center gap-3.5">
                  {/* Left: Compact Spinning Vinyl / Sleeve Artwork */}
                  <div className="relative flex h-20 w-20 shrink-0 items-center justify-center sm:h-22 sm:w-22">
                    <div
                      className={`absolute inset-0 rounded-full blur-lg transition-opacity duration-500 ${
                        isAudioPlaying ? "opacity-75" : "opacity-35"
                      }`}
                      style={{ background: accentGradient }}
                    />

                    {mode === "title" && !isAnswered ? (
                      <div
                        className={`vinyl-disc relative flex h-20 w-20 items-center justify-center rounded-full p-2.5 sm:h-22 sm:w-22 ${
                          isAudioPlaying ? "quiz-spin-playing" : ""
                        }`}
                      >
                        <div className="relative h-11 w-11 overflow-hidden rounded-full ring-2 ring-white/30 sm:h-12 sm:w-12">
                          {displayArtwork ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={displayArtwork}
                              alt=""
                              className="h-full w-full scale-125 object-cover blur-lg brightness-90"
                            />
                          ) : (
                            <div
                              className="h-full w-full"
                              style={{ background: accentGradient }}
                            />
                          )}
                          <div className="absolute inset-0 flex items-center justify-center bg-black/35">
                            {isAudioPlaying ? (
                              <span
                                className="flex h-3.5 items-end gap-[3px]"
                                aria-hidden
                              >
                                <span
                                  className="quiz-eq-bar h-3"
                                  style={{ backgroundColor: "#ffffff" }}
                                />
                                <span
                                  className="quiz-eq-bar h-3.5"
                                  style={{ backgroundColor: "#ffffff" }}
                                />
                                <span
                                  className="quiz-eq-bar h-2"
                                  style={{ backgroundColor: "#ffffff" }}
                                />
                              </span>
                            ) : (
                              <Music
                                className="h-4 w-4"
                                style={{ color: "#ffffff" }}
                              />
                            )}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="relative flex items-center justify-center">
                        <div
                          className={`vinyl-disc absolute -right-2.5 h-16 w-16 rounded-full sm:h-18 sm:w-18 ${
                            isAudioPlaying ? "quiz-spin-playing" : ""
                          }`}
                        />
                        <div className="relative z-10 h-19 w-19 overflow-hidden rounded-2xl bg-white/10 shadow-xl ring-1 ring-white/30 sm:h-20 sm:w-20">
                          {displayArtwork ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={displayArtwork}
                              alt=""
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center">
                              <Disc3 className="h-8 w-8 text-white/40" />
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Right: Prompt / Reveal Info + Compact Audio Controls */}
                  <div className="min-w-0 flex-1 space-y-2">
                    {savedAnswer ? (
                      /* Post-answer integrated reveal header */
                      <div className="space-y-0.5">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`text-sm font-extrabold ${
                              savedAnswer.isCorrect
                                ? isLightTheme
                                  ? "text-emerald-700"
                                  : "text-emerald-300"
                                : isLightTheme
                                  ? "text-rose-600"
                                  : "text-rose-300"
                            }`}
                          >
                            {savedAnswer.isCorrect
                              ? t("quiz.correctBanner")
                              : t("quiz.wrongBanner")}
                          </span>
                          {stats.totalPlayed > 0 && (
                            <span
                              className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold tabular-nums ${
                                isLightTheme
                                  ? "bg-black/[0.06] text-white/85"
                                  : "bg-white/12 text-white/85"
                              }`}
                            >
                              <Trophy
                                className={`h-2.5 w-2.5 ${
                                  isLightTheme
                                    ? "text-amber-600"
                                    : "text-amber-300"
                                }`}
                              />
                              {stats.totalCorrect}/{stats.totalPlayed}
                            </span>
                          )}
                        </div>
                        <p className="truncate text-sm font-extrabold text-white leading-snug">
                          {displayTitle}
                        </p>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-white/65">
                          <span className="truncate">
                            {displayArtist || t("common.artistUnset")}
                          </span>
                          <span>·</span>
                          <span>
                            {formatDateWithWeekday(displayDate, locale)}
                          </span>
                          {displayRating && (
                            <span
                              className={`inline-flex items-center gap-0.5 font-semibold ${
                                isLightTheme
                                  ? "text-amber-600"
                                  : "text-amber-300"
                              }`}
                            >
                              <Star
                                className={`h-2.5 w-2.5 ${
                                  isLightTheme
                                    ? "fill-amber-500"
                                    : "fill-amber-300"
                                }`}
                              />
                              {displayRating}
                            </span>
                          )}
                        </div>
                        {displayAuthorName && (
                          <p className="text-[10px] font-semibold text-white/75">
                            {t("quiz.loggedBy", { name: displayAuthorName })}
                          </p>
                        )}
                        {displayOtherListeners.length > 0 && (
                          <p className="inline-flex items-center gap-1 text-[10px] font-semibold text-white/75">
                            <Sparkles className="h-2.5 w-2.5 shrink-0" />
                            <span>
                              {t("quiz.alsoListenedBy", {
                                names: displayOtherListeners.join("・"),
                              })}
                            </span>
                          </p>
                        )}
                      </div>
                    ) : mode === "who" ? (
                      <div className="space-y-0.5">
                        <p className="inline-flex items-center gap-1 text-[10px] font-bold text-white/75">
                          <Sparkles className="h-3 w-3" />
                          {t("quiz.promptWho")}
                        </p>
                        <p className="truncate text-sm font-extrabold text-white">
                          {displayTitle}
                        </p>
                        <p className="truncate text-xs text-white/65">
                          {displayArtist || t("common.artistUnset")}
                        </p>
                      </div>
                    ) : (
                      <p className="inline-flex items-center gap-1.5 text-xs font-extrabold text-white">
                        <Sparkles className="h-3.5 w-3.5 shrink-0" />
                        {t("quiz.promptTitle")}
                      </p>
                    )}

                    {/* Compact Audio Bar + Controls */}
                    {activePreviewUrl ? (
                      <div className="space-y-1.5">
                        <div
                          className={`h-1.5 w-full overflow-hidden rounded-full ${
                            isLightTheme ? "bg-black/10" : "bg-white/15"
                          }`}
                        >
                          <div
                            className="h-full rounded-full transition-all duration-150"
                            style={{
                              width: `${audioProgress}%`,
                              background: accentGradient,
                            }}
                          />
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={handleTogglePlayPause}
                            className="liquid-pill inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold text-white cursor-pointer"
                          >
                            {isAudioPlaying ? (
                              <>
                                <Pause className="h-3 w-3" />
                                {t("common.pause")}
                              </>
                            ) : (
                              <>
                                <Play className="h-3 w-3" />
                                {t("common.play")}
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              playClip(
                                activePreviewUrl,
                                isAnswered ? 0 : activeStartOffset
                              )
                            }
                            className="liquid-pill inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold text-white/85 hover:text-white cursor-pointer"
                          >
                            <RotateCcw className="h-3 w-3" />
                            {t("quiz.replay")}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <p className="text-[11px] text-white/60">
                        {t("quiz.noPreview")}
                      </p>
                    )}
                  </div>
                </div>

                {/* Compact memo strip inside reveal stage when present */}
                {savedAnswer && displayMemo && (
                  <p
                    className={`mt-2.5 line-clamp-2 rounded-xl px-2.5 py-1.5 text-[11px] leading-relaxed text-white/90 ${
                      isLightTheme ? "bg-black/[0.05]" : "bg-black/25"
                    }`}
                  >
                    “{displayMemo}”
                  </p>
                )}
              </div>

              {/* Choices: Slim 4-row vertical list for "Title", 2x2 Avatar Tiles for "Who" */}
              {showSameDayChoices && question && (
                <div
                  className={`${
                    mode === "who"
                      ? "grid grid-cols-2 gap-2"
                      : "grid grid-cols-1 gap-1.5"
                  } ${justAnsweredOutcome === "wrong" ? "quiz-shake" : ""}`}
                >
                  {question.choices.map((choice, idx) => {
                    const isSelected =
                      savedAnswer?.selectedChoiceId === choice.id;
                    const isCorrect = choice.isCorrect;

                    let buttonStyle = isLightTheme
                      ? "bg-white/80 text-white ring-1 ring-black/12 hover:bg-white hover:ring-black/25 active:scale-[0.98]"
                      : "bg-white/[0.08] text-white ring-1 ring-white/15 hover:bg-white/16 hover:ring-white/30 active:scale-[0.98]";
                    if (isAnswered) {
                      if (isCorrect) {
                        buttonStyle = isLightTheme
                          ? "bg-emerald-500/18 text-white ring-2 ring-emerald-600 shadow-[0_0_20px_-6px_rgba(16,185,129,0.45)]"
                          : "bg-emerald-500/28 text-white ring-2 ring-emerald-400 shadow-[0_0_24px_-6px_rgba(52,211,153,0.65)]";
                      } else if (isSelected && !isCorrect) {
                        buttonStyle = isLightTheme
                          ? "bg-rose-500/16 text-white ring-2 ring-rose-500"
                          : "bg-rose-500/25 text-white/90 ring-2 ring-rose-400/90";
                      } else {
                        buttonStyle = isLightTheme
                          ? "bg-white/45 text-white/55 ring-1 ring-black/8 opacity-65"
                          : "bg-white/[0.04] text-white/50 ring-1 ring-white/8 opacity-65";
                      }
                    }

                    if (mode === "who") {
                      return (
                        <button
                          key={choice.id}
                          type="button"
                          disabled={isAnswered}
                          onClick={() => handleSelectChoice(choice)}
                          className={`relative flex flex-col items-center gap-1.5 rounded-2xl px-2.5 py-2.5 text-center transition ${
                            isAnswered ? "cursor-default" : "cursor-pointer"
                          } ${buttonStyle}`}
                        >
                          {choice.profile && (
                            <ProfileAvatar
                              profile={choice.profile}
                              className="h-11 w-11 text-xs shadow-md ring-2 ring-white/25"
                            />
                          )}
                          <div className="min-w-0 max-w-full">
                            <div className="flex items-center justify-center gap-1">
                              <p className="truncate text-xs font-extrabold">
                                {choice.label}
                              </p>
                              {choice.profile?.id === currentProfile.id && (
                                <span className="shrink-0 rounded-full bg-white/18 px-1.5 py-0.5 text-[9px] font-bold text-white">
                                  {t("quiz.youBadge")}
                                </span>
                              )}
                            </div>
                            {choice.sublabel && (
                              <p className="truncate text-[10px] text-white/60">
                                {choice.sublabel}
                              </p>
                            )}
                          </div>

                          {isAnswered && isCorrect && (
                            <span className="absolute top-2 right-2 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-400 text-zinc-950 shadow">
                              <Check className="h-3.5 w-3.5 stroke-[3]" />
                            </span>
                          )}
                          {isAnswered && isSelected && !isCorrect && (
                            <span className="absolute top-2 right-2 flex h-5 w-5 items-center justify-center rounded-full bg-rose-400 text-zinc-950 shadow">
                              <X className="h-3.5 w-3.5 stroke-[3]" />
                            </span>
                          )}
                        </button>
                      );
                    }

                    const badgeTheme = choiceBadges[idx % choiceBadges.length];

                    return (
                      <button
                        key={choice.id}
                        type="button"
                        disabled={isAnswered}
                        onClick={() => handleSelectChoice(choice)}
                        className={`flex items-center gap-2.5 rounded-2xl px-3 py-2 text-left transition ${
                          isAnswered ? "cursor-default" : "cursor-pointer"
                        } ${buttonStyle}`}
                      >
                        <span
                          className="flex h-6.5 w-6.5 shrink-0 items-center justify-center rounded-lg text-[11px] font-black shadow-sm"
                          style={{
                            background: badgeTheme.bg,
                            color: badgeTheme.color,
                          }}
                        >
                          {CHOICE_LETTERS[idx] ?? idx + 1}
                        </span>

                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-bold leading-snug sm:text-sm">
                            {choice.label}
                          </p>
                          {choice.sublabel && (
                            <p className="truncate text-[11px] text-white/65 leading-tight">
                              {choice.sublabel}
                            </p>
                          )}
                        </div>

                        {isAnswered && isCorrect && (
                          <span className="flex h-5.5 w-5.5 shrink-0 items-center justify-center rounded-full bg-emerald-400 text-zinc-950">
                            <Check className="h-3.5 w-3.5 stroke-[3]" />
                          </span>
                        )}
                        {isAnswered && isSelected && !isCorrect && (
                          <span className="flex h-5.5 w-5.5 shrink-0 items-center justify-center rounded-full bg-rose-400 text-zinc-950">
                            <X className="h-3.5 w-3.5 stroke-[3]" />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Slim 1-line "See you tomorrow" footer after answering */}
              {savedAnswer && (
                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/75">
                    <CalendarCheck2
                      className={`h-4 w-4 ${
                        isLightTheme ? "text-emerald-700" : "text-emerald-300"
                      }`}
                    />
                    {t("quiz.comeBackTomorrow")}
                  </span>
                  <button
                    type="button"
                    onClick={onClose}
                    className="liquid-pill rounded-full px-4 py-1.5 text-xs font-bold text-white cursor-pointer"
                  >
                    {t("common.close")}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

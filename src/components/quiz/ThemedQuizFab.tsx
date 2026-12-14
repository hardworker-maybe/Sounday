"use client";

import {
  Check,
  Coffee,
  Croissant,
  Fish,
  Gamepad2,
  Moon,
  Sparkles,
  Sun,
  Users,
} from "lucide-react";
import type { ThemeId } from "@/lib/themes";
import type { QuizMode } from "@/lib/musicQuiz";

interface ThemedQuizFabProps {
  themeId: ThemeId;
  mode: QuizMode;
  label: string;
  badgeText: string;
  ariaLabel: string;
  titleText: string;
  isDone: boolean;
  positionClassName: string;
  onClick: () => void;
}

interface OrbThemeSpec {
  orbBgTitle: string;
  orbBgWho: string;
  orbBorder: string;
  orbGloss: string;
  haloTitle: string;
  haloWho: string;
  iconColorTitle: string;
  iconColorWho: string;
  badgeBgTitle: string;
  badgeBgWho: string;
  badgeTextTitle: string;
  badgeTextWho: string;
  tagBg: string;
  tagBorder: string;
  tagText: string;
  isRetro?: boolean;
  motion: "stars" | "sparkle" | "steam" | "bubble" | "sunbeams" | "cafe" | "pixel";
}

const ORB_SPECS: Record<ThemeId, OrbThemeSpec> = {
  // Matches midnight: rose (#fb7185) -> pink (#ec4899) -> purple (#a855f7) / indigo (#6366f1)
  midnight: {
    orbBgTitle:
      "radial-gradient(circle at 28% 22%, #fb7185 0%, #ec4899 42%, #7e22ce 100%)",
    orbBgWho:
      "radial-gradient(circle at 28% 22%, #38bdf8 0%, #6366f1 46%, #4338ca 100%)",
    orbBorder: "rgba(255, 255, 255, 0.42)",
    orbGloss: "rgba(255, 255, 255, 0.48)",
    haloTitle: "linear-gradient(135deg, #fb7185, #ec4899, #a855f7)",
    haloWho: "linear-gradient(135deg, #38bdf8, #6366f1)",
    iconColorTitle: "#ffffff",
    iconColorWho: "#ffffff",
    badgeBgTitle: "linear-gradient(135deg, #fb7185, #ec4899)",
    badgeBgWho: "linear-gradient(135deg, #38bdf8, #6366f1)",
    badgeTextTitle: "#ffffff",
    badgeTextWho: "#ffffff",
    tagBg: "rgba(10, 12, 24, 0.94)",
    tagBorder: "rgba(251, 113, 133, 0.58)",
    tagText: "#f7f8fc",
    motion: "stars",
  },
  // Matches yumekawa: pastel pink (#f472b6) -> lavender (#c084fc) -> mint (#5eead4)
  yumekawa: {
    orbBgTitle:
      "linear-gradient(135deg, #f472b6 0%, #c084fc 54%, #5eead4 100%)",
    orbBgWho:
      "linear-gradient(135deg, #c084fc 0%, #93c5fd 52%, #f9a8d4 100%)",
    orbBorder: "rgba(255, 240, 250, 0.72)",
    orbGloss: "rgba(255, 255, 255, 0.52)",
    haloTitle: "linear-gradient(135deg, #f472b6, #c084fc, #5eead4)",
    haloWho: "linear-gradient(135deg, #c084fc, #5eead4)",
    iconColorTitle: "#231230",
    iconColorWho: "#231230",
    badgeBgTitle: "#231230",
    badgeBgWho: "#231230",
    badgeTextTitle: "#fdf4ff",
    badgeTextWho: "#fdf4ff",
    tagBg: "rgba(35, 18, 48, 0.94)",
    tagBorder: "rgba(249, 168, 212, 0.75)",
    tagText: "#fdf4ff",
    motion: "sparkle",
  },
  // Matches kissa: warm amber (#d97706) -> roasted caramel (#b45309) -> espresso (#29180d)
  kissa: {
    orbBgTitle:
      "radial-gradient(circle at 30% 24%, #d97706 0%, #b45309 50%, #3f2210 100%)",
    orbBgWho:
      "radial-gradient(circle at 30% 24%, #ca8a04 0%, #92400e 50%, #361e0f 100%)",
    orbBorder: "rgba(254, 243, 199, 0.42)",
    orbGloss: "rgba(254, 243, 199, 0.34)",
    haloTitle: "linear-gradient(135deg, #d97706, #b45309)",
    haloWho: "linear-gradient(135deg, #ca8a04, #92400e)",
    iconColorTitle: "#fffbeb",
    iconColorWho: "#fffbeb",
    badgeBgTitle: "linear-gradient(135deg, #d97706, #b45309)",
    badgeBgWho: "linear-gradient(135deg, #ca8a04, #92400e)",
    badgeTextTitle: "#fffbeb",
    badgeTextWho: "#fffbeb",
    tagBg: "rgba(23, 17, 13, 0.96)",
    tagBorder: "rgba(245, 198, 130, 0.55)",
    tagText: "#f7efe4",
    motion: "steam",
  },
  // Matches shinkai: deep sky (#0ea5e9) -> emerald (#10b981) with dark marine text/depth
  shinkai: {
    orbBgTitle:
      "linear-gradient(135deg, #0ea5e9 0%, #0d9488 52%, #10b981 100%)",
    orbBgWho:
      "linear-gradient(135deg, #38bdf8 0%, #0284c7 52%, #0f766e 100%)",
    orbBorder: "rgba(236, 254, 255, 0.55)",
    orbGloss: "rgba(236, 254, 255, 0.42)",
    haloTitle: "linear-gradient(135deg, #0ea5e9, #10b981)",
    haloWho: "linear-gradient(135deg, #38bdf8, #0284c7)",
    iconColorTitle: "#041621",
    iconColorWho: "#ecfeff",
    badgeBgTitle: "#05202e",
    badgeBgWho: "#05202e",
    badgeTextTitle: "#bae6fd",
    badgeTextWho: "#a7f3d0",
    tagBg: "rgba(4, 18, 30, 0.96)",
    tagBorder: "rgba(125, 211, 252, 0.62)",
    tagText: "#ecfeff",
    motion: "bubble",
  },
  // Matches asahi: warm sunrise (#ea580c -> #f59e0b) + dark espresso pill (#2c241e)
  asahi: {
    orbBgTitle:
      "linear-gradient(135deg, #ea580c 0%, #f59e0b 100%)",
    orbBgWho:
      "linear-gradient(135deg, #10b981 0%, #0d9488 100%)",
    orbBorder: "rgba(255, 255, 255, 0.72)",
    orbGloss: "rgba(255, 255, 255, 0.34)",
    haloTitle: "linear-gradient(135deg, #ea580c, #f59e0b)",
    haloWho: "linear-gradient(135deg, #10b981, #34d399)",
    iconColorTitle: "#ffffff",
    iconColorWho: "#ffffff",
    badgeBgTitle: "#2c241e",
    badgeBgWho: "#2c241e",
    badgeTextTitle: "#fdfbf6",
    badgeTextWho: "#fdfbf6",
    tagBg: "rgba(44, 36, 30, 0.95)",
    tagBorder: "rgba(253, 251, 246, 0.45)",
    tagText: "#fdfbf6",
    motion: "sunbeams",
  },
  // Matches yurucafe: signature honey (#f2cb63) + cocoa brown (#4f3422 / #5e412c)
  yurucafe: {
    orbBgTitle:
      "linear-gradient(145deg, #f7db86 0%, #f2cb63 55%, #e5b84b 100%)",
    orbBgWho:
      "linear-gradient(145deg, #e5c39c 0%, #c89666 55%, #a97546 100%)",
    orbBorder: "rgba(107, 76, 53, 0.35)",
    orbGloss: "rgba(255, 254, 249, 0.42)",
    haloTitle: "linear-gradient(135deg, #f2cb63, #e5b84b)",
    haloWho: "linear-gradient(135deg, #d8a47f, #a97546)",
    iconColorTitle: "#4f3422",
    iconColorWho: "#fffef9",
    badgeBgTitle: "#5e412c",
    badgeBgWho: "#5e412c",
    badgeTextTitle: "#fffef9",
    badgeTextWho: "#fffef9",
    tagBg: "#fffef9",
    tagBorder: "rgba(107, 76, 53, 0.36)",
    tagText: "#4f3422",
    motion: "cafe",
  },
  // Matches retro: neon green (#22c55e) -> cyan (#06b6d4) + 8bit offset shadow
  retro: {
    orbBgTitle:
      "linear-gradient(135deg, #22c55e 0%, #06b6d4 100%)",
    orbBgWho:
      "linear-gradient(135deg, #e879f9 0%, #06b6d4 100%)",
    orbBorder: "rgba(134, 239, 172, 0.85)",
    orbGloss: "rgba(220, 252, 231, 0.35)",
    haloTitle: "linear-gradient(135deg, #22c55e, #06b6d4)",
    haloWho: "linear-gradient(135deg, #e879f9, #06b6d4)",
    iconColorTitle: "#04160d",
    iconColorWho: "#16071f",
    badgeBgTitle: "#0b0f12",
    badgeBgWho: "#0b0f12",
    badgeTextTitle: "#4ade80",
    badgeTextWho: "#f0abfc",
    tagBg: "rgba(11, 15, 18, 0.96)",
    tagBorder: "rgba(74, 222, 128, 0.78)",
    tagText: "#dcfce7",
    isRetro: true,
    motion: "pixel",
  },
};

function renderThemeIcon(
  themeId: ThemeId,
  mode: QuizMode,
  color: string,
  compact: boolean
) {
  const sizeClass = compact ? "h-[18px] w-[18px]" : "h-6 w-6";
  if (mode === "who") {
    return (
      <Users
        className={`${sizeClass} drop-shadow-[0_1px_3px_rgba(0,0,0,0.35)]`}
        style={{ color }}
      />
    );
  }

  const iconClass = `${sizeClass} drop-shadow-[0_1px_3px_rgba(0,0,0,0.3)]`;
  switch (themeId) {
    case "midnight":
      return <Moon className={iconClass} style={{ color }} />;
    case "yumekawa":
      return <Sparkles className={iconClass} style={{ color }} />;
    case "kissa":
      return <Coffee className={iconClass} style={{ color }} />;
    case "shinkai":
      return <Fish className={iconClass} style={{ color }} />;
    case "asahi":
      return <Sun className={iconClass} style={{ color }} />;
    case "yurucafe":
      return <Croissant className={iconClass} style={{ color }} />;
    case "retro":
      return <Gamepad2 className={iconClass} style={{ color }} />;
    default:
      return <Moon className={iconClass} style={{ color }} />;
  }
}

export function ThemedQuizFab({
  themeId,
  mode,
  label,
  badgeText,
  ariaLabel,
  titleText,
  isDone,
  positionClassName,
  onClick,
}: ThemedQuizFabProps) {
  const spec = ORB_SPECS[themeId] ?? ORB_SPECS.midnight;
  const orbBg = mode === "who" ? spec.orbBgWho : spec.orbBgTitle;
  const haloBg = mode === "who" ? spec.haloWho : spec.haloTitle;
  const iconColor = mode === "who" ? spec.iconColorWho : spec.iconColorTitle;
  const badgeBg = mode === "who" ? spec.badgeBgWho : spec.badgeBgTitle;
  const badgeTextColor =
    mode === "who" ? spec.badgeTextWho : spec.badgeTextTitle;
  const radius = spec.isRetro ? (isDone ? "9px" : "12px") : "9999px";

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      title={titleText}
      className={`group fixed left-4 z-40 flex flex-col items-center transition-all duration-300 hover:scale-105 active:scale-95 cursor-pointer lg:left-auto lg:right-6 ${positionClassName}`}
    >
      {/* Soft ambient halo behind orb while unanswered */}
      {!isDone && (
        <span
          aria-hidden
          className="quiz-pulse-halo pointer-events-none absolute top-0 left-1/2 h-16 w-16 -translate-x-1/2 rounded-full blur-md"
          style={{ background: haloBg }}
        />
      )}

      {/* Main Glass Orb (64px unanswered -> 44px compact when done) */}
      <span
        className={`relative flex items-center justify-center overflow-hidden transition-all duration-300 ${
          isDone ? "h-11 w-11" : "h-16 w-16"
        }`}
        style={{
          borderRadius: radius,
          background: orbBg,
          border: `2px solid ${spec.orbBorder}`,
          boxShadow: spec.isRetro
            ? "4px 4px 0 0 rgba(74, 222, 128, 0.35), inset 0 2px 4px rgba(255,255,255,0.4)"
            : "inset 0 2px 6px rgba(255,255,255,0.48), 0 14px 30px -6px rgba(0,0,0,0.46)",
          opacity: isDone ? 0.92 : 1,
        }}
      >
        {/* Top specular glass highlight */}
        <span
          aria-hidden
          className={`pointer-events-none absolute rounded-full blur-[1px] ${
            isDone ? "top-1 left-2 h-1.5 w-5" : "top-1.5 left-3 h-2.5 w-7"
          }`}
          style={{ background: spec.orbGloss }}
        />

        {/* ============================================================
            Theme-specific living orb gimmicks (only while unanswered)
           ============================================================ */}

        {/* Midnight: Shooting star + twinkling night stars */}
        {!isDone && spec.motion === "stars" && (
          <>
            <span
              aria-hidden
              className="quiz-shooting-star pointer-events-none absolute top-3 left-4 h-[1.5px] w-7 rounded-full bg-gradient-to-l from-white via-rose-200 to-transparent"
            />
            <span
              aria-hidden
              className="quiz-twinkle-1 pointer-events-none absolute top-2 right-2.5 text-[9px] leading-none text-white"
            >
              ✦
            </span>
            <span
              aria-hidden
              className="quiz-twinkle-2 pointer-events-none absolute bottom-2.5 left-2.5 text-[7px] leading-none text-rose-100/90"
            >
              ✧
            </span>
          </>
        )}

        {/* Yumekawa: Floating mini heart + twinkling stars */}
        {!isDone && spec.motion === "sparkle" && (
          <>
            <span
              aria-hidden
              className="quiz-heart-float-1 pointer-events-none absolute bottom-2 left-2.5 text-[10px] leading-none text-white drop-shadow-[0_1px_2px_rgba(35,18,48,0.45)]"
            >
              ♡
            </span>
            <span
              aria-hidden
              className="quiz-heart-float-2 pointer-events-none absolute bottom-1.5 right-2.5 text-[10px] leading-none text-white drop-shadow-[0_1px_2px_rgba(35,18,48,0.45)]"
            >
              ✦
            </span>
            <span
              aria-hidden
              className="quiz-twinkle-1 pointer-events-none absolute top-1.5 right-3 text-[8px] leading-none text-white"
            >
              ✧
            </span>
          </>
        )}

        {/* Kissa: Gently waving coffee steam wisps */}
        {!isDone && spec.motion === "steam" && (
          <>
            <span
              aria-hidden
              className="quiz-steam-wave-1 pointer-events-none absolute top-3 left-4 h-3 w-1 rounded-full bg-amber-100/80 blur-[0.8px]"
            />
            <span
              aria-hidden
              className="quiz-steam-wave-2 pointer-events-none absolute top-2.5 left-1/2 h-3.5 w-1 -translate-x-1/2 rounded-full bg-amber-50/75 blur-[0.8px]"
            />
            <span
              aria-hidden
              className="quiz-steam-wave-3 pointer-events-none absolute top-3 right-4 h-3 w-1 rounded-full bg-amber-100/75 blur-[0.8px]"
            />
          </>
        )}

        {/* Shinkai: Rising glowing deep-sea bubbles */}
        {!isDone && spec.motion === "bubble" && (
          <>
            <span
              aria-hidden
              className="quiz-bubble-1 pointer-events-none absolute bottom-2 left-2.5 h-1.5 w-1.5 rounded-full border border-white/90"
            />
            <span
              aria-hidden
              className="quiz-bubble-2 pointer-events-none absolute bottom-1.5 right-3 h-1 w-1 rounded-full bg-sky-100/90"
            />
            <span
              aria-hidden
              className="quiz-bubble-3 pointer-events-none absolute bottom-2.5 left-1/2 h-1 w-1 rounded-full bg-emerald-100/95"
            />
          </>
        )}

        {/* Asahi: Rotating soft sunray ring + morning light motes */}
        {!isDone && spec.motion === "sunbeams" && (
          <>
            <span
              aria-hidden
              className="quiz-sunray-spin pointer-events-none absolute inset-1.5 rounded-full border border-dashed border-amber-100/60"
            />
            <span
              aria-hidden
              className="quiz-twinkle-1 pointer-events-none absolute top-2 right-2.5 h-1.5 w-1.5 rounded-full bg-amber-100 shadow-[0_0_6px_#fef3c7]"
            />
            <span
              aria-hidden
              className="quiz-twinkle-2 pointer-events-none absolute bottom-2.5 left-2.5 h-1 w-1 rounded-full bg-white/90"
            />
          </>
        )}

        {/* Yurucafe: Floating cozy music notes */}
        {!isDone && spec.motion === "cafe" && (
          <>
            <span
              aria-hidden
              className="quiz-note-float-1 pointer-events-none absolute bottom-2 left-2.5 text-[11px] font-bold leading-none"
              style={{ color: iconColor }}
            >
              ♪
            </span>
            <span
              aria-hidden
              className="quiz-note-float-2 pointer-events-none absolute bottom-1.5 right-2.5 text-[10px] font-bold leading-none"
              style={{ color: iconColor }}
            >
              ♫
            </span>
          </>
        )}

        {/* Retro: Sweeping 8bit CRT scanline + blinking pixels */}
        {!isDone && spec.motion === "pixel" && (
          <>
            <span
              aria-hidden
              className="quiz-scanline pointer-events-none absolute inset-x-0 top-0 h-2.5 bg-gradient-to-b from-transparent via-white/35 to-transparent"
            />
            <span
              aria-hidden
              className="quiz-blink-8bit pointer-events-none absolute top-2 right-2 h-1.5 w-1.5 bg-green-200"
            />
            <span
              aria-hidden
              className="quiz-blink-8bit pointer-events-none absolute bottom-2.5 left-2 h-1 w-1 bg-cyan-200"
            />
          </>
        )}

        {/* Center Theme Motif Icon */}
        <span className={`relative z-10 ${!isDone ? "quiz-float-soft" : ""}`}>
          {renderThemeIcon(themeId, mode, iconColor, isDone)}
        </span>
      </span>

      {/* Top-right status pill ("1問" or compact green check) */}
      {isDone ? (
        <span className="absolute -top-0.5 right-0 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-400 text-zinc-950 shadow-md ring-2 ring-zinc-950/70">
          <Check className="h-2.5 w-2.5 stroke-[3.5]" />
        </span>
      ) : (
        <span
          className="absolute -top-1 -right-1 rounded-full px-1.5 py-0.5 text-[9px] font-black leading-none shadow-md ring-1 ring-white/80"
          style={{
            background: badgeBg,
            color: badgeTextColor,
          }}
        >
          {badgeText}
        </span>
      )}

      {/* High-contrast docked label pill overlapping the bottom edge of the orb */}
      <span
        className={`relative z-20 inline-flex items-center whitespace-nowrap rounded-full font-extrabold tracking-tight shadow-[0_4px_14px_rgba(0,0,0,0.38)] transition-all duration-300 ${
          isDone
            ? "-mt-2 px-2 py-[1px] text-[9px]"
            : "-mt-2.5 px-3 py-0.5 text-[11px]"
        }`}
        style={{
          background: spec.tagBg,
          color: spec.tagText,
          border: `1.5px solid ${spec.tagBorder}`,
        }}
      >
        <span>{label}</span>
      </span>
    </button>
  );
}

"use client";

import { useEffect, useState } from "react";
import { Download, Share, X } from "lucide-react";
import { useI18n } from "@/components/i18n/I18nProvider";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

const DISMISS_KEY = "sounday_pwa_install_dismissed_v1";

function isRunningStandalone(): boolean {
  if (typeof window === "undefined") return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    nav.standalone === true
  );
}

function isIosSafari(): boolean {
  if (typeof window === "undefined") return false;
  const ua = window.navigator.userAgent;
  const isIos = /iPhone|iPad|iPod/i.test(ua);
  const isSafari = /Safari/i.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/i.test(ua);
  return isIos && isSafari;
}

export function PwaSupport() {
  const { t } = useI18n();
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [showIosTip, setShowIosTip] = useState(false);
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    // 1. Register Service Worker
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js", { scope: "/", updateViaCache: "none" })
        .catch((err) => {
          console.warn("Service worker registration failed:", err);
        });
    }

    // 2. Skip install prompt if already standalone or previously dismissed
    if (isRunningStandalone()) return;
    try {
      if (window.localStorage.getItem(DISMISS_KEY) === "1") return;
    } catch {
      // ignore storage errors
    }

    queueMicrotask(() => {
      setDismissed(false);
      if (isIosSafari()) {
        setShowIosTip(true);
      }
    });

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      setShowIosTip(false);
      setDismissed(true);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      window.removeEventListener(
        "beforeinstallprompt",
        handleBeforeInstallPrompt
      );
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  const handleDismiss = () => {
    setDismissed(true);
    setShowIosTip(false);
    setDeferredPrompt(null);
    try {
      window.localStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // ignore storage errors
    }
  };

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") {
      handleDismiss();
    } else {
      setDeferredPrompt(null);
    }
  };

  if (dismissed || (!deferredPrompt && !showIosTip)) {
    return null;
  }

  return (
    <div
      className="fixed inset-x-0 z-40 mx-auto max-w-md px-3 lg:hidden"
      style={{ top: "calc(env(safe-area-inset-top, 0px) + 66px)" }}
    >
      <div className="liquid-glass-strong flex items-center justify-between gap-2.5 rounded-2xl px-3.5 py-2.5 text-xs text-white shadow-2xl">
        {deferredPrompt ? (
          <>
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="liquid-cta flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-white">
                <Download className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="truncate font-semibold text-white">
                  {t("pwa.addToHomeTitle")}
                </p>
                <p className="truncate text-[11px] text-white/65">
                  {t("pwa.addToHomeSubtitle")}
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={handleInstallClick}
                className="liquid-cta rounded-full px-3 py-1.5 text-[11px] font-semibold text-white cursor-pointer"
              >
                {t("pwa.installButton")}
              </button>
              <button
                type="button"
                onClick={handleDismiss}
                aria-label={t("common.close")}
                className="flex h-7 w-7 items-center justify-center rounded-full text-white/60 hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="liquid-cta flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-white">
                <Share className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="truncate font-semibold text-white">
                  {t("pwa.iosTitle")}
                </p>
                <p className="text-[11px] leading-snug text-white/70">
                  {t("pwa.iosInstruction")}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleDismiss}
              aria-label={t("common.close")}
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-white/60 hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </>
        )}
      </div>
    </div>
  );
}

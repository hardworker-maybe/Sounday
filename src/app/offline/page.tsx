"use client";

import { RefreshCw, WifiOff } from "lucide-react";
import { SoundayIcon } from "@/components/brand/SoundayIcon";
import { useI18n } from "@/components/i18n/I18nProvider";

export default function OfflinePage() {
  const { t } = useI18n();

  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-6 py-12 text-center">
      <div className="liquid-sheet max-w-sm rounded-[32px] p-8">
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-white/10 ring-1 ring-white/20">
          <WifiOff className="h-7 w-7 text-rose-300" />
        </div>

        <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-white/75">
          <SoundayIcon className="h-4 w-4" />
          Sounday
        </div>

        <h1 className="mt-2 text-xl font-bold tracking-tight text-white">
          {t("offline.title")}
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-white/65">
          {t("offline.description")}
        </p>

        <button
          type="button"
          onClick={() => window.location.reload()}
          className="liquid-cta mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold text-white cursor-pointer"
        >
          <RefreshCw className="h-4 w-4" />
          {t("offline.reload")}
        </button>
      </div>
    </main>
  );
}

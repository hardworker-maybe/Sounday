"use client";

import type { MouseEvent } from "react";
import { getItunesCountryForLocale, type Locale } from "@/lib/i18n/config";

interface ExternalMusicLinksProps {
  title: string;
  artist?: string | null;
  externalUrl?: string | null;
  locale: Locale;
  size?: "sm" | "md";
  className?: string;
  onLinkClick?: (e: MouseEvent<HTMLAnchorElement>) => void;
}

export function buildExternalMusicUrls(params: {
  title: string;
  artist?: string | null;
  externalUrl?: string | null;
  locale: Locale;
}) {
  const queryTerm = encodeURIComponent(
    params.artist ? `${params.title} ${params.artist}` : params.title
  );
  const appleMusicCountry = getItunesCountryForLocale(
    params.locale
  ).toLowerCase();
  const amazonMusicHost =
    params.locale === "ja" ? "music.amazon.co.jp" : "music.amazon.com";

  return {
    appleMusicUrl:
      params.externalUrl ||
      `https://music.apple.com/${appleMusicCountry}/search?term=${queryTerm}`,
    youtubeUrl: `https://www.youtube.com/results?search_query=${queryTerm}`,
    spotifyUrl: `https://open.spotify.com/search/${queryTerm}`,
    amazonMusicUrl: `https://${amazonMusicHost}/search/${queryTerm}`,
  };
}

export function ExternalMusicLinks({
  title,
  artist,
  externalUrl,
  locale,
  size = "md",
  className = "",
  onLinkClick,
}: ExternalMusicLinksProps) {
  const { appleMusicUrl, youtubeUrl, spotifyUrl, amazonMusicUrl } =
    buildExternalMusicUrls({ title, artist, externalUrl, locale });

  const isSmall = size === "sm";
  const gridGap = isSmall ? "gap-1.5" : "gap-2";
  const linkLayout = isSmall
    ? "flex items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 py-1.5 text-[11px] font-semibold transition"
    : "flex items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-2.5 text-xs font-semibold transition";
  const iconSize = isSmall ? "h-3 w-3 shrink-0" : "h-3.5 w-3.5 shrink-0";

  return (
    <div className={`grid grid-cols-2 ${gridGap} ${className}`.trim()}>
      <a
        href={appleMusicUrl}
        target="_blank"
        rel="noopener noreferrer"
        onClick={onLinkClick}
        className={`${linkLayout} border border-rose-500/25 bg-rose-500/10 text-rose-200 hover:bg-rose-500/20`}
      >
        <svg
          className={`${iconSize} fill-current`}
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path d="M19.5 3.25a.75.75 0 0 0-.84-.16l-9.5 3.16a.75.75 0 0 0-.51.71v8.87a3.25 3.25 0 1 0 1.5 2.74V11.2l8-2.66v5.29a3.25 3.25 0 1 0 1.5 2.74V3.87a.75.75 0 0 0-.15-.62Z" />
        </svg>
        <span>Apple Music</span>
      </a>

      <a
        href={youtubeUrl}
        target="_blank"
        rel="noopener noreferrer"
        onClick={onLinkClick}
        className={`${linkLayout} border border-red-500/25 bg-red-500/10 text-red-200 hover:bg-red-500/20`}
      >
        <svg
          className={`${iconSize} fill-current`}
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path d="M21.58 7.19a2.75 2.75 0 0 0-1.94-1.95C17.93 4.75 12 4.75 12 4.75s-5.93 0-7.64.49a2.75 2.75 0 0 0-1.94 1.95C1.93 8.91 1.93 12 1.93 12s0 3.09.49 4.81a2.75 2.75 0 0 0 1.94 1.95c1.71.49 7.64.49 7.64.49s5.93 0 7.64-.49a2.75 2.75 0 0 0 1.94-1.95c.49-1.72.49-4.81.49-4.81s0-3.09-.49-4.81ZM10 15.1V8.9l5.2 3.1-5.2 3.1Z" />
        </svg>
        <span>YouTube</span>
      </a>

      <a
        href={spotifyUrl}
        target="_blank"
        rel="noopener noreferrer"
        onClick={onLinkClick}
        className={`${linkLayout} border border-emerald-500/25 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/20`}
      >
        <svg
          className={`${iconSize} fill-current`}
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2Zm4.58 14.43a.74.74 0 0 1-1.03.24c-2.82-1.72-6.37-2.11-10.55-1.16a.75.75 0 0 1-.33-1.46c4.57-1.05 8.49-.6 11.67 1.34a.75.75 0 0 1 .24 1.04Zm1.22-2.72a.93.93 0 0 1-1.29.31c-3.23-1.98-8.15-2.56-11.97-1.4a.94.94 0 1 1-.54-1.8c4.36-1.32 9.78-.68 13.49 1.6a.94.94 0 0 1 .31 1.29Zm.11-2.83C14.04 8.58 7.66 8.37 3.96 9.5a1.12 1.12 0 1 1-.65-2.15c4.24-1.29 11.3-1.04 15.74 1.6a1.12 1.12 0 0 1-1.14 1.93Z" />
        </svg>
        <span>Spotify</span>
      </a>

      <a
        href={amazonMusicUrl}
        target="_blank"
        rel="noopener noreferrer"
        onClick={onLinkClick}
        className={`${linkLayout} border border-sky-500/25 bg-sky-500/10 text-sky-200 hover:bg-sky-500/20`}
      >
        <svg
          className={`${iconSize} fill-current`}
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path d="M15.4 12.1c-.45-.4-.72-.94-.72-1.56V6.6c0-1.66-1.38-2.85-3.4-2.85-1.95 0-3.32 1.05-3.56 2.55-.04.26.16.48.42.48h1.32c.22 0 .4-.15.45-.36.18-.62.72-.98 1.44-.98.84 0 1.35.47 1.35 1.28v.56l-1.95.22c-2.06.23-3.45 1.21-3.45 2.84 0 1.56 1.24 2.59 2.9 2.59 1.14 0 2.02-.44 2.66-1.22.25.43.55.78.93 1.06.2.15.48.13.66-.05l.96-.96c.19-.19.18-.5-.01-.66Zm-2.7-1.66c0 .93-.68 1.55-1.6 1.55-.67 0-1.16-.38-1.16-1.01 0-.7.53-1.1 1.46-1.21l1.3-.15v.82Zm7.48 4.44c-2.28 1.68-5.58 2.57-8.42 2.57-3.98 0-7.57-1.47-10.28-3.92-.21-.19-.02-.46.23-.31 2.93 1.71 6.56 2.74 10.31 2.74 2.53 0 5.31-.52 7.87-1.61.39-.16.71.25.29.53Zm.95-1.08c-.29-.37-1.92-.18-2.66-.09-.22.03-.26-.17-.05-.31 1.3-.91 3.43-.65 3.68-.34.25.31-.07 2.45-1.29 3.47-.19.16-.37.07-.28-.14.27-.68.89-2.22.6-2.59Z" />
        </svg>
        <span>Amazon Music</span>
      </a>
    </div>
  );
}

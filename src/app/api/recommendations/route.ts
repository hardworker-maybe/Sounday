import { NextRequest, NextResponse } from "next/server";
import { getItunesCountryForLocale, type Locale } from "@/lib/i18n/config";
import { getServerI18n } from "@/lib/i18n/server";

export interface RecommendedTrack {
  trackId: number;
  title: string;
  artist: string;
  artworkUrl: string;
  previewUrl: string | null;
  externalUrl: string | null;
  genre: string | null;
  reason: string;
}

interface RecommendationRequestBody {
  artists?: string[];
  genres?: string[];
  excludeTitles?: string[];
  seed?: number;
  locale?: string;
}

interface ITunesRawResult {
  trackId?: number;
  trackName?: string;
  artistName?: string;
  artworkUrl100?: string;
  previewUrl?: string;
  trackViewUrl?: string;
  primaryGenreName?: string;
}

function normalizeTitle(str: string): string {
  return str
    .toLowerCase()
    .replace(/[\s　\-‐‑–—'"「」『』()（）\[\]]+/g, "")
    .trim();
}

function getFallbackGenres(locale: Locale): string[] {
  switch (locale) {
    case "en":
      return ["Pop", "Indie"];
    case "zh":
      return ["华语流行", "摇滚"];
    case "ko":
      return ["K-Pop", "Indie"];
    case "ja":
    default:
      return ["J-Pop", "ロック"];
  }
}

function getGenreSearchSuffix(locale: Locale): string {
  switch (locale) {
    case "en":
      return "hits";
    case "zh":
      return "热门";
    case "ko":
      return "인기";
    case "ja":
    default:
      return "人気";
  }
}

async function searchITunes(
  term: string,
  country: string,
  limit = 10
): Promise<ITunesRawResult[]> {
  try {
    const url = `https://itunes.apple.com/search?term=${encodeURIComponent(
      term
    )}&country=${country}&media=music&entity=song&limit=${limit}`;
    const res = await fetch(url, {
      headers: { Accept: "application/json" },
      next: { revalidate: 1800 },
    });
    if (!res.ok) return [];
    const data = (await res.json()) as { results?: ITunesRawResult[] };
    return data.results ?? [];
  } catch {
    return [];
  }
}

export async function POST(request: NextRequest) {
  let activeLocale: Locale = "ja";
  try {
    const body = (await request.json()) as RecommendationRequestBody;
    const { locale, t } = await getServerI18n(body.locale);
    activeLocale = locale;
    const country = getItunesCountryForLocale(locale);

    const artists = (body.artists ?? []).filter(Boolean);
    const genres = (body.genres ?? []).filter(Boolean);
    const seed = Number.isFinite(body.seed) ? Number(body.seed) : 0;

    const excludeSet = new Set(
      (body.excludeTitles ?? []).map((title) => normalizeTitle(title))
    );

    // Pick up to 3 artists and 1-2 genres rotated by seed
    const pickedArtists: string[] = [];
    if (artists.length > 0) {
      const start = (seed * 2) % artists.length;
      for (let i = 0; i < Math.min(3, artists.length); i++) {
        pickedArtists.push(artists[(start + i) % artists.length]);
      }
    }

    const pickedGenres: string[] = [];
    if (genres.length > 0) {
      const start = seed % genres.length;
      for (let i = 0; i < Math.min(2, genres.length); i++) {
        pickedGenres.push(genres[(start + i) % genres.length]);
      }
    }

    // Fallback queries if the user hasn't enriched any artists/genres yet
    if (pickedArtists.length === 0 && pickedGenres.length === 0) {
      pickedGenres.push(...getFallbackGenres(locale));
    }

    const genreSuffix = getGenreSearchSuffix(locale);

    const tasks: Promise<{
      items: ITunesRawResult[];
      reason: string;
      maxPick: number;
    }>[] = [
      ...pickedArtists.map((artist) =>
        searchITunes(artist, country, 12).then((items) => ({
          items: items.filter(
            (it) =>
              it.artistName &&
              it.artistName
                .toLowerCase()
                .includes(artist.toLowerCase().slice(0, 4))
          ),
          reason: t("recommendations.reasonArtist", { artist }),
          maxPick: 2,
        }))
      ),
      ...pickedGenres.map((genre) =>
        searchITunes(`${genre} ${genreSuffix}`, country, 12).then((items) => ({
          items,
          reason: t("recommendations.reasonGenre", { genre }),
          maxPick: 2,
        }))
      ),
    ];

    const batches = await Promise.all(tasks);

    const seenTrackIds = new Set<number>();
    const seenNormalizedTitles = new Set<string>(excludeSet);
    const recommendations: RecommendedTrack[] = [];

    for (const batch of batches) {
      // Rotate candidates by seed so refreshing yields fresh songs
      const valid = batch.items.filter((item) => {
        if (!item.trackId || !item.trackName || !item.artistName) return false;
        const norm = normalizeTitle(item.trackName);
        if (!norm || seenNormalizedTitles.has(norm)) return false;
        if (seenTrackIds.has(item.trackId)) return false;
        return true;
      });

      const offset = valid.length > 0 ? (seed * 3) % valid.length : 0;
      let pickedFromBatch = 0;

      for (let i = 0; i < valid.length && pickedFromBatch < batch.maxPick; i++) {
        const item = valid[(offset + i) % valid.length];
        const norm = normalizeTitle(item.trackName!);
        if (seenNormalizedTitles.has(norm) || seenTrackIds.has(item.trackId!)) {
          continue;
        }
        seenTrackIds.add(item.trackId!);
        seenNormalizedTitles.add(norm);
        pickedFromBatch++;

        recommendations.push({
          trackId: item.trackId!,
          title: item.trackName!,
          artist: item.artistName!,
          artworkUrl: item.artworkUrl100
            ? item.artworkUrl100.replace(/100x100bb/i, "600x600bb")
            : "",
          previewUrl: item.previewUrl ?? null,
          externalUrl: item.trackViewUrl ?? null,
          genre: item.primaryGenreName ?? null,
          reason: batch.reason,
        });
      }
    }

    return NextResponse.json({
      recommendations: recommendations.slice(0, 6),
    });
  } catch (error) {
    console.error("Recommendations error:", error);
    const { t } = await getServerI18n(activeLocale);
    return NextResponse.json(
      { error: t("recommendations.fetchError"), recommendations: [] },
      { status: 500 }
    );
  }
}

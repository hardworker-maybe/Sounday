import { NextRequest, NextResponse } from "next/server";
import { getItunesCountryForLocale } from "@/lib/i18n/config";
import { getServerLocale } from "@/lib/i18n/server";
import type { ITunesTrack } from "@/types/song";

interface ITunesRawResult {
  trackId?: number;
  trackName?: string;
  artistName?: string;
  collectionName?: string;
  artworkUrl100?: string;
  previewUrl?: string;
  trackViewUrl?: string;
  primaryGenreName?: string;
  releaseDate?: string;
  trackTimeMillis?: number;
}

interface ITunesRawResponse {
  resultCount?: number;
  results?: ITunesRawResult[];
}

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get("q")?.trim();
  const limitParam = Number(request.nextUrl.searchParams.get("limit") ?? "8");
  const limit = Number.isFinite(limitParam)
    ? Math.min(Math.max(Math.floor(limitParam), 1), 15)
    : 8;

  if (!q) {
    return NextResponse.json({ results: [] satisfies ITunesTrack[] });
  }

  try {
    const rawCountry = request.nextUrl.searchParams.get("country")?.trim().toUpperCase();
    const country =
      rawCountry && /^[A-Z]{2}$/.test(rawCountry)
        ? rawCountry
        : getItunesCountryForLocale(await getServerLocale());

    const url = `https://itunes.apple.com/search?term=${encodeURIComponent(
      q
    )}&country=${country}&media=music&entity=song&limit=${limit}`;

    const res = await fetch(url, {
      headers: {
        Accept: "application/json",
      },
      next: { revalidate: 3600 },
    });

    if (!res.ok) {
      return NextResponse.json(
        { error: "iTunes API request failed", results: [] },
        { status: res.status }
      );
    }

    const data = (await res.json()) as ITunesRawResponse;
    const results: ITunesTrack[] = (data.results ?? [])
      .filter((item) => item.trackId && item.trackName)
      .map((item) => ({
        trackId: item.trackId!,
        title: item.trackName!,
        artist: item.artistName ?? "",
        collectionName: item.collectionName ?? "",
        artworkUrl: item.artworkUrl100
          ? item.artworkUrl100.replace(/100x100bb/i, "600x600bb")
          : "",
        previewUrl: item.previewUrl ?? null,
        externalUrl: item.trackViewUrl ?? null,
        primaryGenreName: item.primaryGenreName ?? null,
        releaseDate: item.releaseDate ?? null,
        trackTimeMillis: item.trackTimeMillis ?? null,
      }));

    return NextResponse.json({ results });
  } catch (error) {
    console.error("iTunes API proxy error:", error);
    return NextResponse.json(
      { error: "Failed to fetch from iTunes API", results: [] },
      { status: 500 }
    );
  }
}

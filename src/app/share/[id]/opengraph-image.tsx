import { ImageResponse } from "next/og";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { loadJapaneseOgFont } from "@/lib/ogFont";
import { SEED_SONGS } from "@/data/seedSongs";
import type { SongLog } from "@/types/song";

export const alt = "新しく聞いた曲☆ シェアカード";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

async function fetchSongForOg(id: string): Promise<SongLog | null> {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    if (supabase) {
      const { data } = await supabase
        .from("song_logs")
        .select("*")
        .eq("id", id)
        .eq("is_public", true)
        .maybeSingle();
      if (data) return data as SongLog;
    }
  }
  return SEED_SONGS.find((s) => s.id === id) ?? null;
}

export default async function OpenGraphImage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const song = await fetchSongForOg(id);

  const title = song?.title ?? "新しく聞いた曲☆";
  const artist = song?.artist ?? "Music Log App";
  const date = song?.listened_date ?? "";
  const ratingText = song?.rating
    ? "★".repeat(song.rating) + "☆".repeat(5 - song.rating)
    : "";
  const memo = song?.memo
    ? song.memo.length > 72
      ? `${song.memo.slice(0, 72)}...`
      : song.memo
    : "日々の新しく聴いた曲をジャケット・試聴・感想付きで記録";

  const fontData = await loadJapaneseOgFont(
    `新しく聞いた曲☆·♪${title}${artist}${date}${ratingText}${memo}`,
    700
  );

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "64px",
          background:
            "linear-gradient(135deg, #09090d 0%, #191326 55%, #241022 100%)",
          color: "#ffffff",
          fontFamily: fontData ? '"Noto Sans JP", sans-serif' : "sans-serif",
        }}
      >
        {/* Left Artwork */}
        <div
          style={{
            width: "380px",
            height: "380px",
            borderRadius: "32px",
            overflow: "hidden",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background:
              "linear-gradient(135deg, rgba(244,63,94,0.45), rgba(168,85,247,0.45))",
            border: "2px solid rgba(255,255,255,0.18)",
            boxShadow: "0 24px 60px rgba(0,0,0,0.55)",
            flexShrink: 0,
          }}
        >
          {song?.artwork_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={song.artwork_url}
              alt={title}
              width={380}
              height={380}
              style={{ objectFit: "cover", width: "100%", height: "100%" }}
            />
          ) : (
            <div
              style={{
                display: "flex",
                fontSize: "88px",
                color: "rgba(255,255,255,0.85)",
              }}
            >
              ♪
            </div>
          )}
        </div>

        {/* Right Info */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            width: "630px",
            height: "380px",
            paddingLeft: "48px",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "12px",
                fontSize: "22px",
                color: "#fda4af",
                marginBottom: "18px",
              }}
            >
              <span>新しく聞いた曲☆</span>
              {date ? (
                <span style={{ color: "#a1a1b5" }}>· {date}</span>
              ) : null}
            </div>

            <div
              style={{
                fontSize: "52px",
                fontWeight: 700,
                lineHeight: 1.15,
                color: "#ffffff",
                marginBottom: "14px",
              }}
            >
              {title}
            </div>

            <div
              style={{
                fontSize: "28px",
                color: "#d4d4e0",
                marginBottom: "20px",
              }}
            >
              {artist}
            </div>

            {ratingText ? (
              <div
                style={{
                  fontSize: "30px",
                  color: "#fbbf24",
                  letterSpacing: "4px",
                }}
              >
                {ratingText}
              </div>
            ) : null}
          </div>

          <div
            style={{
              display: "flex",
              padding: "20px 24px",
              borderRadius: "20px",
              background: "rgba(255,255,255,0.06)",
              border: "1px solid rgba(255,255,255,0.12)",
              fontSize: "22px",
              lineHeight: 1.45,
              color: "#e4e4ee",
            }}
          >
            {memo}
          </div>
        </div>
      </div>
    ),
    {
      ...size,
      ...(fontData
        ? {
            fonts: [
              {
                name: "Noto Sans JP",
                data: fontData,
                style: "normal" as const,
                weight: 700 as const,
              },
            ],
          }
        : {}),
    }
  );
}

import { ImageResponse } from "next/og";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { loadJapaneseOgFont } from "@/lib/ogFont";
import { SEED_SONGS } from "@/data/seedSongs";
import type { SongLog } from "@/types/song";

export const alt = "その日聴いた曲☆ シェアカード";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

async function fetchDaySongsForOg(date: string): Promise<SongLog[]> {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    if (supabase) {
      const { data } = await supabase
        .from("song_logs")
        .select("*")
        .eq("listened_date", date)
        .eq("is_public", true)
        .order("created_at", { ascending: true });
      if (data && data.length > 0) return data as SongLog[];
    }
  }
  return SEED_SONGS.filter((s) => s.listened_date === date && s.is_public);
}

export default async function DailyOpenGraphImage({
  params,
}: {
  params: Promise<{ date: string }>;
}) {
  const { date } = await params;
  const songs = await fetchDaySongsForOg(date);
  const displayed = songs.slice(0, 6);

  const fontText = [
    "DAILY MUSIC LOG · 新しく聞いた曲☆",
    "MUSIC LOG APP",
    `${songs.length} TRACKS`,
    date,
    ...displayed.map((s, idx) => `${idx + 1}${s.title}${s.artist ?? ""}Music Log…`),
  ].join("");
  const fontData = await loadJapaneseOgFont(fontText, 700);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px 64px",
          background:
            "linear-gradient(135deg, #09090d 0%, #1a1128 50%, #260f20 100%)",
          color: "#ffffff",
          fontFamily: fontData ? '"Noto Sans JP", sans-serif' : "sans-serif",
        }}
      >
        {/* Top Row */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div
              style={{
                fontSize: "20px",
                color: "#fda4af",
                marginBottom: "8px",
                fontWeight: 700,
              }}
            >
              DAILY MUSIC LOG · 新しく聞いた曲☆
            </div>
            <div
              style={{
                fontSize: "48px",
                fontWeight: 800,
                color: "#ffffff",
              }}
            >
              {date}
            </div>
          </div>

          <div
            style={{
              display: "flex",
              padding: "12px 24px",
              borderRadius: "999px",
              background: "rgba(244, 63, 94, 0.2)",
              border: "1px solid rgba(251, 113, 133, 0.4)",
              fontSize: "24px",
              fontWeight: 700,
              color: "#fecdd3",
            }}
          >
            {songs.length} TRACKS
          </div>
        </div>

        {/* Tracklist Grid */}
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "16px",
            marginTop: "24px",
          }}
        >
          {displayed.map((song, idx) => (
            <div
              key={song.id}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "16px",
                width: "524px",
                padding: "16px 20px",
                borderRadius: "20px",
                background: "rgba(255,255,255,0.06)",
                border: "1px solid rgba(255,255,255,0.12)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  width: "36px",
                  height: "36px",
                  borderRadius: "10px",
                  background: "rgba(244, 63, 94, 0.22)",
                  color: "#fda4af",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "18px",
                  fontWeight: 700,
                  flexShrink: 0,
                }}
              >
                {idx + 1}
              </div>
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    fontSize: "24px",
                    fontWeight: 700,
                    color: "#ffffff",
                  }}
                >
                  {song.title.length > 22
                    ? `${song.title.slice(0, 22)}…`
                    : song.title}
                </div>
                <div
                  style={{
                    fontSize: "17px",
                    color: "#a1a1b5",
                  }}
                >
                  {song.artist || "Music Log"}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            fontSize: "18px",
            color: "rgba(255,255,255,0.45)",
          }}
        >
          <span>MUSIC LOG APP</span>
          <span>新しく聞いた曲☆</span>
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

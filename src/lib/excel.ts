import * as XLSX from "xlsx";
import type { SongLog, SongLogInput } from "@/types/song";

function excelSerialToIsoDate(serial: number): string {
  // Excel epoch starts at 1899-12-30
  const utcDays = Math.floor(serial - 25569);
  const utcValue = utcDays * 86400 * 1000;
  const date = new Date(utcValue);
  const yyyy = date.getUTCFullYear();
  const mm = String(date.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(date.getUTCDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function parseDateCell(value: unknown): string | null {
  if (typeof value === "number" && value > 20000 && value < 80000) {
    return excelSerialToIsoDate(value);
  }
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    const yyyy = value.getFullYear();
    const mm = String(value.getMonth() + 1).padStart(2, "0");
    const dd = String(value.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
  }
  if (typeof value === "string") {
    const trimmed = value.trim();
    const match = trimmed.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
    if (match) {
      return `${match[1]}-${match[2].padStart(2, "0")}-${match[3].padStart(
        2,
        "0"
      )}`;
    }
  }
  return null;
}

/**
 * 「新しく聞いた曲☆.xlsx」形式（A列: 日付, B列以降: 1曲目〜N曲目）のExcelファイルを読み込む
 */
export async function parseExcelSongs(file: File): Promise<SongLogInput[]> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: "array" });
  const imported: SongLogInput[] = [];

  for (const sheetName of workbook.SheetNames) {
    const sheet = workbook.Sheets[sheetName];
    if (!sheet) continue;

    const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
      header: 1,
      raw: true,
    });

    for (let r = 0; r < rows.length; r++) {
      const row = rows[r];
      if (!row || row.length === 0) continue;

      const dateStr = parseDateCell(row[0]);
      if (!dateStr) continue;

      for (let c = 1; c < row.length; c++) {
        const cell = row[c];
        if (typeof cell !== "string") continue;
        const title = cell.trim();
        if (!title) continue;

        imported.push({
          listened_date: dateStr,
          title,
          artist: null,
          artwork_url: null,
          preview_url: null,
          external_url: null,
          rating: null,
          tags: [],
          memo: null,
          bpm: null,
          musical_key: null,
          is_public: true,
        });
      }
    }
  }

  return imported;
}

/**
 * 現在の記録を「新しく聞いた曲☆.xlsx」互換の月別シート形式でダウンロードする
 */
export function exportSongsToExcel(songs: SongLog[]) {
  const workbook = XLSX.utils.book_new();
  const byMonth = new Map<string, Map<string, SongLog[]>>();

  const sorted = [...songs].sort((a, b) =>
    a.listened_date.localeCompare(b.listened_date)
  );

  for (const song of sorted) {
    const monthKey = song.listened_date.slice(0, 7); // YYYY-MM
    if (!byMonth.has(monthKey)) {
      byMonth.set(monthKey, new Map());
    }
    const dayMap = byMonth.get(monthKey)!;
    if (!dayMap.has(song.listened_date)) {
      dayMap.set(song.listened_date, []);
    }
    dayMap.get(song.listened_date)!.push(song);
  }

  const monthNames = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];

  for (const [monthKey, dayMap] of byMonth.entries()) {
    let maxSongs = 6;
    for (const list of dayMap.values()) {
      if (list.length > maxSongs) maxSongs = list.length;
    }

    const header = [
      "日付",
      ...Array.from({ length: maxSongs }, (_, i) => `${i + 1}曲目`),
    ];
    const rows: (string | number)[][] = [header];

    for (const [date, list] of dayMap.entries()) {
      rows.push([
        date,
        ...list.map((s) => (s.artist ? `${s.title} / ${s.artist}` : s.title)),
      ]);
    }

    const sheet = XLSX.utils.aoa_to_sheet(rows);
    const monthIdx = Number(monthKey.slice(5, 7)) - 1;
    const sheetTitle = `${monthNames[monthIdx] ?? monthKey}_${monthKey.slice(
      0,
      4
    )}`;
    XLSX.utils.book_append_sheet(workbook, sheet, sheetTitle.slice(0, 31));
  }

  if (workbook.SheetNames.length === 0) {
    const sheet = XLSX.utils.aoa_to_sheet([["日付", "1曲目"]]);
    XLSX.utils.book_append_sheet(workbook, sheet, "Songs");
  }

  XLSX.writeFile(workbook, "新しく聞いた曲☆_export.xlsx");
}

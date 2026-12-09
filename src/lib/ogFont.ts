export async function loadJapaneseOgFont(
  text: string,
  weight: 400 | 700 = 700
): Promise<ArrayBuffer | null> {
  try {
    const uniqueChars = Array.from(new Set(text)).join("");
    if (!uniqueChars) return null;

    const cssUrl = `https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@${weight}&text=${encodeURIComponent(
      uniqueChars
    )}`;

    const cssRes = await fetch(cssUrl, {
      next: { revalidate: 86400 },
    });
    if (!cssRes.ok) return null;

    const css = await cssRes.text();
    const fontUrlMatch = css.match(
      /src:\s*url\(([^)]+)\)\s*format\(['"]?(opentype|truetype|woff)['"]?\)/
    );
    if (!fontUrlMatch?.[1]) return null;

    const fontRes = await fetch(fontUrlMatch[1], {
      next: { revalidate: 86400 },
    });
    if (!fontRes.ok) return null;

    return await fontRes.arrayBuffer();
  } catch {
    return null;
  }
}

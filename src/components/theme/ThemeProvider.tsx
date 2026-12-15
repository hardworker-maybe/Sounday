"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { buildSoundayFaviconDataUrl } from "@/lib/soundayIcon";
import {
  ConcreteFontId,
  DEFAULT_FONT_PREFERENCE,
  DEFAULT_THEME_ID,
  FONT_STORAGE_KEY,
  FontPreference,
  getThemeDefinition,
  isFontPreference,
  isThemeId,
  resolveFontId,
  THEME_STORAGE_KEY,
  ThemeDefinition,
  ThemeId,
} from "@/lib/themes";

interface ThemeContextValue {
  themeId: ThemeId;
  theme: ThemeDefinition;
  fontPreference: FontPreference;
  resolvedFontId: ConcreteFontId;
  setThemeId: (id: ThemeId) => void;
  setFontPreference: (pref: FontPreference) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function applyDocumentTheme(themeId: ThemeId, fontPreference: FontPreference) {
  if (typeof document === "undefined") return;
  const def = getThemeDefinition(themeId);
  const resolvedFont = resolveFontId(themeId, fontPreference);
  const root = document.documentElement;
  root.dataset.theme = themeId;
  root.dataset.themeMode = def.mode;
  root.dataset.font = resolvedFont;

  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute("content", def.themeColor);
  }

  // Update browser tab favicon to match the active theme
  const faviconHref = buildSoundayFaviconDataUrl(themeId);
  let faviconLink = document.querySelector<HTMLLinkElement>(
    "link#sounday-dynamic-favicon"
  );
  if (!faviconLink) {
    document
      .querySelectorAll('link[rel="icon"], link[rel="shortcut icon"]')
      .forEach((el) => el.remove());
    faviconLink = document.createElement("link");
    faviconLink.id = "sounday-dynamic-favicon";
    faviconLink.rel = "icon";
    faviconLink.type = "image/svg+xml";
    document.head.appendChild(faviconLink);
  }
  faviconLink.href = faviconHref;
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [themeId, setThemeIdState] = useState<ThemeId>(DEFAULT_THEME_ID);
  const [fontPreference, setFontPreferenceState] = useState<FontPreference>(
    DEFAULT_FONT_PREFERENCE
  );

  // Sync initial preferences from localStorage on mount
  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
      const savedFont = localStorage.getItem(FONT_STORAGE_KEY);
      const nextTheme: ThemeId = isThemeId(savedTheme)
        ? savedTheme
        : DEFAULT_THEME_ID;
      const nextFont: FontPreference = isFontPreference(savedFont)
        ? savedFont
        : DEFAULT_FONT_PREFERENCE;

      applyDocumentTheme(nextTheme, nextFont);
      queueMicrotask(() => {
        setThemeIdState(nextTheme);
        setFontPreferenceState(nextFont);
      });
    } catch {
      applyDocumentTheme(DEFAULT_THEME_ID, DEFAULT_FONT_PREFERENCE);
    }
  }, []);

  const setThemeId = useCallback(
    (nextId: ThemeId) => {
      setThemeIdState(nextId);
      try {
        localStorage.setItem(THEME_STORAGE_KEY, nextId);
      } catch {
        // Ignore storage errors
      }
      applyDocumentTheme(nextId, fontPreference);
    },
    [fontPreference]
  );

  const setFontPreference = useCallback(
    (nextPref: FontPreference) => {
      setFontPreferenceState(nextPref);
      try {
        localStorage.setItem(FONT_STORAGE_KEY, nextPref);
      } catch {
        // Ignore storage errors
      }
      applyDocumentTheme(themeId, nextPref);
    },
    [themeId]
  );

  const value = useMemo<ThemeContextValue>(() => {
    const theme = getThemeDefinition(themeId);
    const resolvedFontId = resolveFontId(themeId, fontPreference);
    return {
      themeId,
      theme,
      fontPreference,
      resolvedFontId,
      setThemeId,
      setFontPreference,
    };
  }, [themeId, fontPreference, setThemeId, setFontPreference]);

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useTheme must be used inside ThemeProvider");
  }
  return ctx;
}

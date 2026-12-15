"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  useTransition,
} from "react";
import { useRouter } from "next/navigation";
import {
  LOCALE_COOKIE_NAME,
  LOCALE_META,
  type Locale,
} from "@/lib/i18n/config";
import { LOCALE_GOOGLE_FONTS_URL } from "@/lib/i18n/localeFonts";
import {
  createTranslator,
  loadDictionary,
  type Messages,
  type Translator,
} from "@/lib/i18n/dictionaries";

interface I18nContextValue {
  locale: Locale;
  messages: Messages;
  t: Translator;
  setLocale: (next: Locale) => Promise<void>;
  isSwitching: boolean;
}

const I18nContext = createContext<I18nContextValue | null>(null);

interface I18nProviderProps {
  initialLocale: Locale;
  initialMessages: Messages;
  children: React.ReactNode;
}

export function I18nProvider({
  initialLocale,
  initialMessages,
  children,
}: I18nProviderProps) {
  const router = useRouter();
  const [override, setOverride] = useState<{
    locale: Locale;
    messages: Messages;
  } | null>(null);
  const [isLoadingDict, setIsLoadingDict] = useState(false);
  const [isPending, startTransition] = useTransition();

  const locale = override?.locale ?? initialLocale;
  const messages =
    override && override.locale !== initialLocale
      ? override.messages
      : initialMessages;

  const setLocale = useCallback(
    async (next: Locale) => {
      if (next === locale) return;
      setIsLoadingDict(true);
      try {
        // Persist in cookie (1 year) so SSR and API routes immediately respect it
        document.cookie = `${LOCALE_COOKIE_NAME}=${next}; path=/; max-age=31536000; SameSite=Lax`;
        document.documentElement.lang = LOCALE_META[next].htmlLang;

        // Load locale-specific Google Fonts stylesheet on demand (skip for ja)
        const fontUrl = LOCALE_GOOGLE_FONTS_URL[next];
        const existingLink = document.getElementById(
          "sounday-locale-fonts"
        ) as HTMLLinkElement | null;
        if (fontUrl) {
          if (existingLink) {
            if (existingLink.href !== fontUrl) {
              existingLink.href = fontUrl;
            }
          } else {
            const link = document.createElement("link");
            link.id = "sounday-locale-fonts";
            link.rel = "stylesheet";
            link.href = fontUrl;
            document.head.appendChild(link);
          }
        } else if (existingLink) {
          existingLink.remove();
        }

        const nextDict = await loadDictionary(next);
        setOverride({ locale: next, messages: nextDict });

        startTransition(() => {
          router.refresh();
        });
      } finally {
        setIsLoadingDict(false);
      }
    },
    [locale, router]
  );

  const t = useMemo(() => createTranslator(messages), [messages]);

  const value = useMemo<I18nContextValue>(
    () => ({
      locale,
      messages,
      t,
      setLocale,
      isSwitching: isLoadingDict || isPending,
    }),
    [locale, messages, t, setLocale, isLoadingDict, isPending]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error("useI18n must be used within an I18nProvider");
  }
  return ctx;
}

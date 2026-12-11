import { cookies, headers } from "next/headers";
import {
  DEFAULT_LOCALE,
  LOCALE_COOKIE_NAME,
  detectLocaleFromAcceptLanguage,
  normalizeLocale,
  type Locale,
} from "./config";
import {
  createTranslator,
  loadDictionary,
  type Messages,
  type Translator,
} from "./dictionaries";

/**
 * Resolve the active locale on the server:
 * 1. Explicit cookie saved by the user
 * 2. Browser Accept-Language header
 * 3. Default locale ("ja")
 */
export async function getServerLocale(explicitLang?: string | null): Promise<Locale> {
  const fromExplicit = normalizeLocale(explicitLang);
  if (fromExplicit) return fromExplicit;

  try {
    const cookieStore = await cookies();
    const cookieVal = cookieStore.get(LOCALE_COOKIE_NAME)?.value;
    const fromCookie = normalizeLocale(cookieVal);
    if (fromCookie) return fromCookie;
  } catch {
    // Ignore when called outside request context
  }

  try {
    const headerStore = await headers();
    const acceptLanguage = headerStore.get("accept-language");
    if (acceptLanguage) {
      return detectLocaleFromAcceptLanguage(acceptLanguage);
    }
  } catch {
    // Ignore when called outside request context
  }

  return DEFAULT_LOCALE;
}

export async function getServerI18n(explicitLang?: string | null): Promise<{
  locale: Locale;
  messages: Messages;
  t: Translator;
}> {
  const locale = await getServerLocale(explicitLang);
  const messages = await loadDictionary(locale);
  const t = createTranslator(messages);
  return { locale, messages, t };
}

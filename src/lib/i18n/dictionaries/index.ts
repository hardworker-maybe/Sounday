import type { Locale } from "../config";
import { interpolate, type TranslationParams } from "../format";
import type { MessageKey, Messages } from "./ja";

export type { MessageKey, Messages };

export async function loadDictionary(locale: Locale): Promise<Messages> {
  switch (locale) {
    case "en": {
      const mod = await import("./en");
      return mod.en;
    }
    case "zh": {
      const mod = await import("./zh");
      return mod.zh;
    }
    case "ko": {
      const mod = await import("./ko");
      return mod.ko;
    }
    case "ja":
    default: {
      const mod = await import("./ja");
      return mod.ja;
    }
  }
}

export type Translator = (key: MessageKey, params?: TranslationParams) => string;

export function createTranslator(messages: Messages): Translator {
  return (key: MessageKey, params?: TranslationParams): string => {
    const dotIndex = key.indexOf(".");
    if (dotIndex === -1) return key;
    const section = key.slice(0, dotIndex) as keyof Messages;
    const field = key.slice(dotIndex + 1);
    const group = messages[section] as Record<string, string> | undefined;
    const template = group?.[field];
    if (typeof template !== "string") return key;
    return interpolate(template, params);
  };
}

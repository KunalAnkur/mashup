"use client";

import { createContext, useContext, useState, useEffect, useCallback, useMemo, ReactNode } from "react";
import { locales, defaultLocale, isRtlLocale, type Locale } from "./config";
import enMessages from "./messages/en.json";

/** English's keys, each optional: Indonesian has no singular form. scripts/messages.test.mjs guards the rest. */
type Messages<T = typeof enMessages> = { [K in keyof T]?: T[K] extends string ? string : Messages<T[K]> };

/** English ships with the app because it is the fallback; every other language is its own download. */
const messageLoaders: Record<Exclude<Locale, "en">, () => Promise<{ default: Messages }>> = {
  tr: () => import("./messages/tr.json"),
  es: () => import("./messages/es.json"),
  pt: () => import("./messages/pt.json"),
  fr: () => import("./messages/fr.json"),
  de: () => import("./messages/de.json"),
  id: () => import("./messages/id.json"),
  ar: () => import("./messages/ar.json"),
};

interface ActiveLanguage {
  locale: Locale;
  messages: Messages;
}

const english: ActiveLanguage = { locale: "en", messages: enMessages };

/** A language with its words, or English when the download fails: a readable app beats a blank one. */
async function loadLanguage(locale: Locale): Promise<ActiveLanguage> {
  if (locale === "en") return english;
  try {
    return { locale, messages: (await messageLoaders[locale]()).default };
  } catch {
    return english;
  }
}

function localeFromCookie(): Locale {
  const value = document.cookie.match(/(?:^|;\s*)NEXT_LOCALE=([^;]*)/)?.[1];
  return locales.find((locale) => locale === value) ?? defaultLocale;
}

// Start the download with the app's own code instead of after React has started. The provider
// asks again on mount and gets the same download.
if (typeof document !== "undefined") void loadLanguage(localeFromCookie());

interface I18nContextType {
  locale: Locale;
  messages: Messages;
  t: (key: string, params?: Record<string, string | number>) => string;
  setLocale: (locale: Locale) => void;
}

const I18nContext = createContext<I18nContextType | null>(null);

function lookup(messages: Messages, path: string): string | undefined {
  let result: unknown = messages;

  for (const key of path.split(".")) {
    if (!result || typeof result !== "object" || !(key in result)) return undefined;
    result = (result as Record<string, unknown>)[key];
  }

  return typeof result === "string" ? result : undefined;
}

function interpolate(template: string, params?: Record<string, string | number>): string {
  if (!params) return template;
  
  return template.replace(/\{(\w+)\}/g, (_, key) => {
    return params[key]?.toString() ?? `{${key}}`;
  });
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<ActiveLanguage | null>(null);

  /**
   * Every page is prerendered at build time, and one build cannot know a visitor's language. It
   * is in the NEXT_LOCALE cookie, which the script at the top of <body> has already read (and,
   * for a first visit, written from the browser's own languages) by the time this runs.
   */
  useEffect(() => {
    let cancelled = false;
    void loadLanguage(localeFromCookie()).then((loaded) => {
      if (cancelled) return;
      // Already right, unless the download failed: English must not stay right-to-left.
      document.documentElement.lang = loaded.locale;
      document.documentElement.dir = isRtlLocale(loaded.locale) ? "rtl" : "ltr";
      setLanguage(loaded);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const setLocale = useCallback((newLocale: Locale) => {
    if (locales.includes(newLocale)) {
      // Set cookie
      document.cookie = `NEXT_LOCALE=${newLocale};path=/;max-age=31536000`;
      // Reload to apply changes (including RTL direction)
      window.location.reload();
    }
  }, []);

  const contextValue = useMemo<I18nContextType | null>(
    () =>
      language && {
        ...language,
        t: (key, params) =>
          interpolate(lookup(language.messages, key) ?? lookup(enMessages, key) ?? key, params),
        setLocale,
      },
    [language, setLocale]
  );

  // Nothing is drawn until the words are here, so nobody sees English first and nothing acts on
  // the wrong language. The prerendered page is empty anyway: PersistGate waits for the store.
  if (!contextValue) return null;

  return <I18nContext.Provider value={contextValue}>{children}</I18nContext.Provider>;
}

export function useTranslations(namespace?: string) {
  const context = useContext(I18nContext);
  
  if (!context) {
    throw new Error("useTranslations must be used within an I18nProvider");
  }

  const t = useCallback(
    (key: string, params?: Record<string, string | number>): string => {
      const fullKey = namespace ? `${namespace}.${key}` : key;
      return context.t(fullKey, params);
    },
    [context, namespace]
  );

  return t;
}

export function useLocale(): Locale {
  const context = useContext(I18nContext);
  
  if (!context) {
    throw new Error("useLocale must be used within an I18nProvider");
  }

  return context.locale;
}

export function useI18n() {
  const context = useContext(I18nContext);
  
  if (!context) {
    throw new Error("useI18n must be used within an I18nProvider");
  }

  return context;
}

"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  DEFAULT_LOCALE,
  fmt,
  getDictionary,
  intlTagFor,
  isLocale,
  resolveEngineMessage,
  type Dictionary,
  type Locale,
} from "./index";
import type { I18nMessage } from "@/types/invoice";

const STORAGE_KEY = "fakturaguard.locale";

interface I18nContextValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  /** The active dictionary. Accessed as `d.reviewer.linesTitle` — typo-proof. */
  d: Dictionary;
  /** Fills `{name}` placeholders in a dictionary string. */
  t: (template: string, params?: Record<string, string | number>) => string;
  /** Renders a sentence the audit engine produced, in the active language. */
  e: (message: I18nMessage | undefined, fallback: string) => string;
  /** BCP-47 tag for `toLocaleString` so numbers and dates follow the language. */
  intlTag: string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: React.ReactNode }) {
  // Always start on the default so the server render and the first client
  // render agree; the stored choice is applied in an effect below. Reading
  // localStorage during render would be a hydration mismatch.
  const [locale, setLocaleState] = useState<Locale>(DEFAULT_LOCALE);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (isLocale(stored)) setLocaleState(stored);
    } catch {
      // Private mode or blocked storage: the default language still works.
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Not persisting is survivable; switching languages must still work.
    }
  }, []);

  const value = useMemo<I18nContextValue>(() => {
    const d = getDictionary(locale);
    return {
      locale,
      setLocale,
      d,
      t: (template, params) => (params ? fmt(template, params) : template),
      e: (message, fallback) => resolveEngineMessage(d, message, fallback),
      intlTag: intlTagFor(locale),
    };
  }, [locale, setLocale]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error("useI18n must be used inside <I18nProvider>");
  }
  return ctx;
}

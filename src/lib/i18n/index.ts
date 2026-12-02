import { az } from "./dictionaries/az";
import { ru } from "./dictionaries/ru";
import { en } from "./dictionaries/en";

/**
 * Three languages, one dictionary shape.
 *
 * Azerbaijani is the source of truth: `Dictionary` is derived from it, so a key
 * added to `az` that is missing from `ru` or `en` is a compile error, not a
 * string that silently falls back to the wrong language on stage.
 *
 * What is NOT translated, deliberately: supplier names, ERP nomenclature names,
 * SKU codes, VÖEN numbers and document numbers. Those are *data* read out of the
 * plant's own base. The product's whole point is that it reconciles a Russian
 * supplier description against an Azerbaijani ERP name in one row — rewriting
 * either side would destroy the thing being demonstrated.
 */
export type Locale = "az" | "ru" | "en";

export const DEFAULT_LOCALE: Locale = "az";

export const LOCALES: ReadonlyArray<{
  id: Locale;
  /** Endonym — a language picker that renames languages is a hostile picker. */
  label: string;
  shortLabel: string;
  htmlLang: string;
  /** Intl tag used for dates and number grouping. */
  intlTag: string;
}> = [
  { id: "az", label: "Azərbaycanca", shortLabel: "AZ", htmlLang: "az", intlTag: "az-AZ" },
  { id: "ru", label: "Русский", shortLabel: "RU", htmlLang: "ru", intlTag: "ru-RU" },
  { id: "en", label: "English", shortLabel: "EN", htmlLang: "en", intlTag: "en-GB" },
];

/** Derived from `az`, with every leaf widened to `string`. */
export type Dictionary = typeof az;

const DICTIONARIES: Record<Locale, Dictionary> = { az, ru, en };

export function getDictionary(locale: Locale): Dictionary {
  return DICTIONARIES[locale] ?? DICTIONARIES[DEFAULT_LOCALE];
}

export function isLocale(value: unknown): value is Locale {
  return value === "az" || value === "ru" || value === "en";
}

/**
 * Every money and quantity readout formats with THIS locale, never with the
 * selected one. Two reasons, both load-bearing:
 *
 * 1. `az-AZ` renders `8.530,00` under Node's full ICU and `8,530.00` in a
 *    browser that falls back — the server and client HTML then disagree and
 *    React throws a hydration error on every page load.
 * 2. The demo figures are quoted verbatim in README.md and in the deck
 *    (`1,490.00`, `1,758.20`, `11,732`). A decimal separator that moves with
 *    the UI language would make the screen disagree with the pitch.
 *
 * The numbers are instrument readouts, not prose. The labels around them
 * translate; the digits do not move.
 */
export const NUMBER_LOCALE = "en-US";

export function intlTagFor(locale: Locale): string {
  return LOCALES.find((l) => l.id === locale)?.intlTag ?? "az-AZ";
}

/**
 * Fills `{name}` placeholders.
 *
 * Kept deliberately dumb: no plural rules, no date formatting, no ICU parser.
 * Every interpolated value in this product is a number already formatted by the
 * caller or a document code, and the three languages here pluralise counted
 * nouns compatibly enough that a plural engine would be ceremony. If that stops
 * being true, replace this function — not the call sites.
 */
export function fmt(
  template: string,
  params: Record<string, string | number>
): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in params ? String(params[key]) : match
  );
}

/**
 * Resolves an `I18nMessage` the audit engine attached to an anomaly or a
 * reasoning step.
 *
 * Falls back to the engine's own Azerbaijani prose when the message is absent
 * or names a key this dictionary does not carry. A missing translation must
 * degrade to a correct sentence in the wrong language, never to a blank line or
 * a raw key — an audit finding that fails to render is a finding the accountant
 * does not act on.
 */
export function resolveEngineMessage(
  dictionary: Dictionary,
  message: { key: string; params?: Record<string, string | number> } | undefined,
  fallback: string
): string {
  if (!message) return fallback;
  const template = (dictionary.engine as Record<string, string>)[message.key];
  if (!template) return fallback;
  return message.params ? fmt(template, message.params) : template;
}

export { az, ru, en };

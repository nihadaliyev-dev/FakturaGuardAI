"use client";

import React from "react";
import { Languages } from "lucide-react";
import { LOCALES } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/I18nProvider";

/**
 * Segmented control in the instrument bar.
 *
 * Deliberately the same shape as the Live AI / Demo switch beside it: both are
 * settings on the chassis, so they read as one row of instrument controls
 * rather than two unrelated widgets. Labels are endonyms abbreviated to two
 * letters, which stay legible at the bar's 0.75rem type.
 */
export default function LanguageSwitcher() {
  const { locale, setLocale, d } = useI18n();

  return (
    <div
      role="group"
      aria-label={d.locale.switchLabel}
      className="flex items-center gap-0.5 p-0.5 rounded bg-black/30 border border-white/[0.07]"
    >
      <Languages
        className="w-3.5 h-3.5 text-slate-500 ml-1.5 mr-0.5 shrink-0"
        aria-hidden="true"
      />
      {LOCALES.map((item) => {
        const isActive = item.id === locale;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => setLocale(item.id)}
            aria-pressed={isActive}
            title={item.label}
            className={`px-2.5 py-1.5 rounded-sm font-mono text-[0.6875rem] font-medium tracking-wide transition-colors ${
              isActive
                ? "bg-blue-600 text-white"
                : "text-slate-400 hover:text-white"
            }`}
          >
            {item.shortLabel}
            <span className="sr-only"> — {item.label}</span>
          </button>
        );
      })}
    </div>
  );
}

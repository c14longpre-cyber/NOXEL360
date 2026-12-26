/**
 * NOXEL NEXUS — formats du visiteur (dates, heures, montants, nombres).
 *
 * Branche le moteur de région (RegionStore) sur l'affichage : la langue vient
 * de LanguageStore, la région de RegionStore, et les préférences de l'usager
 * (12 h / 24 h, fuseau, devise affichée) passent avant les défauts du pays.
 * Exemple fr + CA : « 26 déc. 2026, 14 h 05 » et « 29,00 $ ».
 */
import { useMemo } from "react";
import { useLanguage } from "../language/LanguageStore";
import { useRegion } from "./RegionStore";

export type RegionFormatter = {
  /** Locale BCP 47 utilisée, ex. "fr-CA". */
  locale: string;
  formatDate: (value: string | number | Date | null | undefined) => string;
  formatDateTime: (value: string | number | Date | null | undefined) => string;
  formatTime: (value: string | number | Date | null | undefined) => string;
  formatMoney: (amount: number, currency?: string) => string;
  formatNumber: (value: number) => string;
};

/** "fr" + "CA" → "fr-CA" ; retombe sur la langue seule si la paire est refusée. */
export function buildLocale(language: string, region: string): string {
  const candidates = [`${language}-${region}`, language, "en"];
  for (const candidate of candidates) {
    try {
      const [canonical] = Intl.getCanonicalLocales(candidate);
      if (canonical) return canonical;
    } catch {
      /* code refusé : on essaie le suivant */
    }
  }
  return "en";
}

function toDate(value: string | number | Date | null | undefined): Date | null {
  if (value === null || value === undefined || value === "") return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function createRegionFormatter(options: {
  language: string;
  region: string;
  timeFormat?: "12h" | "24h";
  timezone?: string | null;
  currency?: string;
}): RegionFormatter {
  const locale = buildLocale(options.language, options.region);
  const hour12 = options.timeFormat ? options.timeFormat === "12h" : undefined;
  const timeZone = options.timezone || undefined;
  const currency = options.currency || "USD";

  const safe = (fn: () => string, fallback: () => string) => {
    try {
      return fn();
    } catch {
      return fallback();
    }
  };

  return {
    locale,
    formatDate(value) {
      const d = toDate(value);
      if (!d) return "—";
      return safe(
        () => new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone }).format(d),
        () => d.toDateString()
      );
    },
    formatDateTime(value) {
      const d = toDate(value);
      if (!d) return "—";
      return safe(
        () =>
          new Intl.DateTimeFormat(locale, {
            year: "numeric",
            month: "short",
            day: "numeric",
            hour: "numeric",
            minute: "2-digit",
            hour12,
            timeZone,
          }).format(d),
        () => d.toLocaleString()
      );
    },
    formatTime(value) {
      const d = toDate(value);
      if (!d) return "—";
      return safe(
        () => new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit", hour12, timeZone }).format(d),
        () => d.toLocaleTimeString()
      );
    },
    formatMoney(amount, cur) {
      return safe(
        () => new Intl.NumberFormat(locale, { style: "currency", currency: cur || currency }).format(amount),
        () => `${amount.toFixed(2)} ${cur || currency}`
      );
    },
    formatNumber(value) {
      return safe(
        () => new Intl.NumberFormat(locale).format(value),
        () => String(value)
      );
    },
  };
}

/** Formats de la langue et de la région actives, avec les préférences de l'usager. */
export function useRegionFormat(): RegionFormatter {
  const { language } = useLanguage();
  const { region, regionInfo, preferences } = useRegion();

  return useMemo(
    () =>
      createRegionFormatter({
        language,
        region,
        timeFormat: preferences.timeFormat ?? regionInfo.timeFormat,
        timezone: preferences.timezone,
        currency: preferences.preferredCurrency || regionInfo.currencyCode,
      }),
    [language, region, regionInfo, preferences]
  );
}

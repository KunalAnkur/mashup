/**
 * Small formatting helpers for Our space. Dates and times go through Intl in the page's
 * language, so "Sun, Dec 21" reads "Paz 21 Ara" in Turkish and is written right to left in Arabic.
 */

const DAY_MS = 24 * 60 * 60 * 1000;

/** "TR" → "Türkiye", "US" → "US" (the short name, it sits next to a clock), in the page's language. */
export function countryName(code: string | null | undefined, locale: string): string {
  if (!code) return "";
  try {
    return new Intl.DisplayNames(locale, { type: "region", style: "short", fallback: "none" }).of(code) || "";
  } catch {
    return "";
  }
}

/** The device's IANA timezone, or null if the browser won't say. */
export function browserTimeZone(): string | null {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || null;
  } catch {
    return null;
  }
}

function safeFormat(locale: string, options: Intl.DateTimeFormatOptions, date: Date): string {
  try {
    return new Intl.DateTimeFormat(locale, options).format(date);
  } catch {
    // An unknown timezone: show it in the browser's own time rather than nothing.
    return new Intl.DateTimeFormat(locale, { ...options, timeZone: undefined }).format(date);
  }
}

/** "9:41 PM" in that place. */
export function clockIn(timeZone: string | null | undefined, locale: string, now = new Date()): string {
  return safeFormat(locale, { hour: "numeric", minute: "2-digit", ...(timeZone ? { timeZone } : {}) }, now);
}

/** "Sun, Dec 21". */
export function shortDay(date: Date | string, locale: string): string {
  return safeFormat(locale, { weekday: "short", month: "short", day: "numeric" }, new Date(date));
}

/** "Dec 21, 2026". */
export function longDate(date: Date | string, locale: string): string {
  return safeFormat(locale, { year: "numeric", month: "short", day: "numeric" }, new Date(date));
}

/** Whole days since a moment, never negative. */
export function daysSince(date: Date | string | null | undefined, now = new Date()): number {
  if (!date) return 0;
  return Math.max(0, Math.floor((now.getTime() - new Date(date).getTime()) / DAY_MS));
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * DAY_MS);
}

/** The first word of a name: "Maya Kaya" → "Maya". */
export function firstName(name: string | null | undefined): string {
  return (name || "").trim().split(/\s+/)[0] || "";
}

/** A loose check, the server has the real one. */
export function looksLikeEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());
}

/** "maya.k@gmail.com" → "maya.k@…", for the small chip under the waiting circle. */
export function shortEmail(email: string): string {
  const at = email.indexOf("@");
  return at > 0 ? `${email.slice(0, at)}@…` : email;
}

/** Month and weekday names start small in some languages; on their own they start big. */
export function capitalize(text: string, locale: string): string {
  return text.charAt(0).toLocaleUpperCase(locale) + text.slice(1);
}

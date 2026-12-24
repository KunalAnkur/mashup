"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useLocale, useTranslations } from "@/i18n/I18nProvider";
import { Modal } from "@/components/UI";
import { ourSpaceArt } from "@/constants/assets";
import {
  ourSpaceErrorType,
  useAddDateMutation,
  useDeleteDateMutation,
  useSetHolidaysMutation,
  useUpdateDateMutation,
  type DatesOverview,
  type HolidayKey,
  type ImportantDateKind,
  type ImportantDateView,
  type OurSpaceMember,
} from "@/lib/store/api/ourSpaceApi";
import { showError } from "@/utils/toast";
import { usePhone, useTicker } from "./OurSpaceTogether";
import { ourSpaceFontVars } from "./fonts";
import { firstName, shortDay } from "./format";
import s from "./ourSpace.module.css";

/**
 * Important dates and the visit countdown (canvas page "Final · 3" v9 + "13 Dates + visit"):
 * the "Coming up for us" calendar pages, the "until you're together" card, and their windows
 * (Add a date, tap a page, delete). Days come from guardian already worked out for the viewer's
 * clock (`occurs_on`); "in N days" is counted here against the browser's own today.
 */

export type DatesView =
  | { kind: "add"; preset?: ImportantDateKind | HolidayKey | null; only?: boolean }
  | { kind: "edit"; item: ImportantDateView }
  | { kind: "tap"; item: ImportantDateView }
  | { kind: "confirm"; item: ImportantDateView };

/**
 * A page to bring into the row: from the bell (page scrolls to the section, gold ring) or
 * after saving (the row alone moves, so the new page shows). `n` changes on every request.
 */
export type DateFocus = { key: string; n: number; from: "bell" | "save" };

// ── Day arithmetic (local calendar, "YYYY-MM-DD") ────────────────────────────

const pad = (n: number) => String(n).padStart(2, "0");
const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parse = (day: string) => {
  const [y, m, d] = day.split("-").map(Number);
  return { y, m, d };
};
/** Noon, so no timezone shift can move it to another day when formatted. */
const asDate = (day: string) => {
  const { y, m, d } = parse(day);
  return new Date(y, m - 1, d, 12);
};
const dayDiff = (from: string, to: string) => {
  const a = parse(from);
  const b = parse(to);
  return Math.round((Date.UTC(b.y, b.m - 1, b.d) - Date.UTC(a.y, a.m - 1, a.d)) / 86_400_000);
};
const isLeap = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
const daysIn = (month: number, year: number | null) =>
  month === 2 ? (year === null || isLeap(year) ? 29 : 28) : [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1];
const onYear = (month: number, day: number, year: number) => `${year}-${pad(month)}-${pad(Math.min(day, daysIn(month, year)))}`;

/** Same rule as guardian: the next time a day comes, on or after `today`; null once a one-time day passed. */
function nextOn(month: number, day: number, year: number | null, yearly: boolean, today: string): string | null {
  if (!yearly) {
    if (year === null) return null;
    const on = onYear(month, day, year);
    return on >= today ? on : null;
  }
  const y = parse(today).y;
  const on = onYear(month, day, y);
  return on >= today ? on : onYear(month, day, y + 1);
}

// ── Words and colours ────────────────────────────────────────────────────────

const BAND: Record<string, string> = {
  birthday: "#e11d48",
  anniversary: "#db2777",
  visit: "#0284c7",
  custom: "#7c3aed",
  new_year: "#7c3aed",
  valentines: "#be185d",
};
export const bandOf = (item: Pick<ImportantDateView, "kind" | "holiday">) =>
  item.kind === "holiday" ? BAND[item.holiday ?? "new_year"] : BAND[item.kind];

const EMOJI: Record<string, string> = { birthday: "🎂", anniversary: "💞", visit: "✈️", new_year: "🥂", valentines: "💌" };
export const emojiOf = (item: Pick<ImportantDateView, "kind" | "holiday" | "emoji">) =>
  item.kind === "holiday" ? EMOJI[item.holiday ?? "new_year"] : item.kind === "custom" ? item.emoji || "✨" : EMOJI[item.kind];

const PICTURES = ["📞", "🌹", "🎉", "🏠", "💍", "🐶", "🎓", "⭐"];

/**
 * Turkish puts the owner's suffix on the name and it follows the last vowel: "Maya'nın",
 * "Theo'nun", "Ece'nin", "Ayşe'nin". Other languages keep the name as it is.
 */
function ownerName(name: string, locale: string): string {
  if (!locale.startsWith("tr") || !name) return name;
  const vowels = name.toLocaleLowerCase("tr").match(/[aıoueiöü]/g);
  const last = vowels ? vowels[vowels.length - 1] : "e";
  const v = { a: "ı", ı: "ı", o: "u", u: "u", e: "i", i: "i", ö: "ü", ü: "ü" }[last] ?? "i";
  const endsInVowel = /[aıoueiöü]$/i.test(name);
  return `${name}'${endsInVowel ? "n" : ""}${v}n`;
}

/** Plural keys picked with Intl.PluralRules (the i18n has no ICU). */
function usePlural() {
  const locale = useLocale();
  return useCallback((count: number) => new Intl.PluralRules(locale).select(count), [locale]);
}

/** `meId` null (the bell): a birthday is always the partner's, since yours never reaches you. */
export function useDateWords(meId: string | null, partner: Pick<OurSpaceMember, "name">) {
  const t = useTranslations("ourSpace.dates");
  const locale = useLocale();
  const plural = usePlural();
  const partnerName = firstName(partner.name);

  const label = useCallback(
    (item: Pick<ImportantDateView, "kind" | "holiday" | "title" | "owner_id" | "years">) => {
      switch (item.kind) {
        case "birthday":
          return meId && item.owner_id === meId ? t("myBirthday") : t("theirBirthday", { name: ownerName(partnerName, locale) });
        case "anniversary":
          return item.years ? t(`yearsOfUs.${plural(item.years)}`, { count: item.years }) : t("anniversary");
        case "visit":
          return t("togetherAgain");
        case "holiday":
          return item.holiday === "valentines" ? t("valentines") : t("newYear");
        default:
          return item.title ?? "";
      }
    },
    [t, meId, partnerName, locale, plural],
  );

  /** The little chip under the name: "in 9 days", "tomorrow", "today 🎉". */
  const left = useCallback(
    (days: number) => (days <= 0 ? t("today") : days === 1 ? t("tomorrow") : t(`inDays.${plural(days)}`, { count: days })),
    [t, plural],
  );

  /** The card's title on the day itself. */
  const onTheDay = useCallback(
    (item: ImportantDateView) => {
      switch (item.kind) {
        case "birthday":
          return meId && item.owner_id === meId ? t("onDay.birthdayMine") : t("onDay.birthdayTheirs", { name: ownerName(partnerName, locale) });
        case "anniversary":
          return item.years ? t(`onDay.years.${plural(item.years)}`, { count: item.years }) : t("onDay.anniversary");
        case "visit":
          return t("onDay.visit");
        case "holiday":
          return item.holiday === "valentines" ? t("onDay.valentines") : t("onDay.newYear");
        default:
          return t("onDay.custom", { title: `${emojiOf(item)} ${item.title ?? ""}` });
      }
    },
    [t, meId, partnerName, locale, plural],
  );

  return { label, left, onTheDay };
}

function Ic({ size = 16, children, className = "" }: { size?: number; children: ReactNode; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      {children}
    </svg>
  );
}
const PLUS = <path d="M12 5v14M5 12h14" />;
const CLOSE = <path d="M6 6l12 12M18 6L6 18" />;
const CHEV = <path d="M6 9l6 6 6-6" />;
const PEN = <path d="M4 20h4L19 9l-4-4L4 16z" />;
const TRASH = <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />;
const EYE_OFF = (
  <path d="M3 3l18 18M10.6 6.1A9.8 9.8 0 0 1 12 6c5 0 9 6 9 6a17 17 0 0 1-3 3.5M6.4 7.6C4.3 9.2 3 12 3 12s4 6 9 6c1.4 0 2.7-.4 3.9-1" />
);

// ── One calendar page ────────────────────────────────────────────────────────

export function CalendarPage({
  occursOn,
  band,
  name,
  chip,
  today = false,
  gold = false,
  width = 188,
  height = 266,
  dayFont,
  question = false,
}: {
  occursOn: string | null;
  band: string;
  name: ReactNode;
  chip: ReactNode;
  today?: boolean;
  gold?: boolean;
  width?: number;
  height?: number;
  /** The row's pages follow the v9 board (76 / 62 px); windows scale with the width. */
  dayFont?: number;
  /** The blank "?" page of the day-1 state. */
  question?: boolean;
}) {
  const t = useTranslations("ourSpace.dates");
  const locale = useLocale();
  const date = occursOn ? asDate(occursOn) : null;
  const upper = (text: string) => text.toLocaleUpperCase(locale);
  const size = dayFont ?? Math.floor((76 * width) / 188);
  // Phone pages are narrow: a smaller name so two lines still fit under the day.
  const compact = width < 176;
  return (
    <span className={`${s.cal} ${gold ? s.calGold : ""} ${question ? s.calQ : ""} block`} style={{ width }}>
      <span className={s.calRing} style={{ insetInlineStart: "28%" }} aria-hidden="true" />
      <span className={s.calRing} style={{ insetInlineStart: "68%" }} aria-hidden="true" />
      <span className={s.calPage} style={{ height }}>
        <span className={s.calBand} style={{ background: band, opacity: question ? 0.75 : 1 }}>
          {question ? "· · ·" : today ? t("todayBand") : date ? upper(new Intl.DateTimeFormat(locale, { month: "long" }).format(date)) : ""}
        </span>
        <span
          className={s.calDay}
          style={{ fontSize: size, color: question ? "#d9cfc2" : today ? "#e11d48" : "#1f1420", marginTop: question ? 18 : 14 }}
        >
          {question ? "?" : date ? new Intl.DateTimeFormat(locale, { day: "numeric" }).format(date) : ""}
        </span>
        {!question && date ? (
          <span className={s.calWeekday}>{upper(new Intl.DateTimeFormat(locale, { weekday: "long" }).format(date))}</span>
        ) : null}
        <span className={s.calWhat} style={compact ? { padding: "8px 8px 10px", gap: 4 } : undefined}>
          {/* The inner span keeps the space between emoji and name inside the clamped box. */}
          <b className={`${compact ? "text-[13px] leading-[15px] line-clamp-2" : "text-[14px] leading-tight line-clamp-3"} break-words`}>
            <span>{name}</span>
          </b>
          <span className={s.calLeft} style={{ background: `${band}1f`, color: band }}>
            {chip}
          </span>
        </span>
      </span>
    </span>
  );
}

// ── "Coming up for us" ───────────────────────────────────────────────────────

const CONFETTI: [number, number, string][] = [
  [70, 8, "#f472b6"],
  [80, 14, "#fde68a"],
  [90, 6, "#a78bfa"],
  [96, 22, "#fb7185"],
  [62, 16, "#6ee7b7"],
  [85, 88, "#f472b6"],
  [93, 80, "#fde68a"],
  [75, 92, "#a78bfa"],
  [2, 60, "#fb7185"],
  [97, 50, "#6ee7b7"],
];
export function Confetti() {
  return (
    <>
      {CONFETTI.map(([x, y, c], i) => (
        <span
          key={i}
          className={s.conf}
          aria-hidden="true"
          style={{ insetInlineStart: `${x}%`, top: `${y}%`, background: c, animationDelay: `${(i * 0.2).toFixed(1)}s` }}
        />
      ))}
    </>
  );
}

export function DatesSection({
  dates,
  me,
  partner,
  focus,
  onOpen,
  onWatch,
}: {
  dates: DatesOverview;
  me: OurSpaceMember;
  partner: OurSpaceMember;
  focus: DateFocus | null;
  onOpen: (view: DatesView) => void;
  /** "Watch together tonight" on the day. */
  onWatch: () => void;
}) {
  const t = useTranslations("ourSpace.dates");
  const tEx = useTranslations("ourSpace.examples");
  const locale = useLocale();
  const phone = usePhone();
  const now = useTicker(60_000);
  const today = ymd(now);
  const { label, left, onTheDay } = useDateWords(me.id, partner);
  const rowRef = useRef<HTMLDivElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const [edge, setEdge] = useState({ start: true, end: false, pages: 1, page: 0 });

  // Days the browser already sees as past (a page left open overnight) drop out until the next refresh.
  const items = dates.items.filter((item) => item.occurs_on >= today);
  const first = items[0];
  const isToday = Boolean(first && first.occurs_on === today);
  const focusKey = focus?.from === "bell" ? focus.key : null;
  const goldKey = focusKey && items.some((i) => i.key === focusKey) ? focusKey : first?.key ?? null;
  const empty = dates.count === 0;
  const myBirthday = dates.items.some((i) => i.kind === "birthday" && i.owner_id === me.id);
  const anniversary = dates.items.some((i) => i.kind === "anniversary");

  const measure = useCallback(() => {
    const el = rowRef.current;
    if (!el) return;
    const from = Math.abs(el.scrollLeft);
    const room = el.scrollWidth - el.clientWidth;
    const pages = Math.max(1, Math.ceil(el.scrollWidth / el.clientWidth));
    setEdge({ start: from <= 2, end: from >= room - 2, pages, page: room > 0 ? Math.round((from / room) * (pages - 1)) : 0 });
  }, []);
  useEffect(() => {
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [measure, items.length]);

  // Bring a page into the row. After a save it waits for the refreshed pages, since the
  // page is new or has moved; from the bell it goes at once.
  const handled = useRef(0);
  const itemsAtFocus = useRef<{ n: number; items: ImportantDateView[] } | null>(null);
  useEffect(() => {
    if (!focus || handled.current === focus.n) return;
    if (focus.from === "save") {
      if (itemsAtFocus.current?.n !== focus.n) itemsAtFocus.current = { n: focus.n, items: dates.items };
      if (itemsAtFocus.current.items === dates.items) return;
    }
    handled.current = focus.n;
    if (focus.from === "bell") sectionRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    const row = rowRef.current;
    const page = row?.querySelector<HTMLElement>(`[data-key="${CSS.escape(focus.key)}"]`);
    if (row && page) {
      // Only the row moves sideways.
      const delta = page.getBoundingClientRect().left - row.getBoundingClientRect().left - (row.clientWidth - page.offsetWidth) / 2;
      row.scrollBy({ left: delta, behavior: "smooth" });
    }
  }, [focus, dates.items]);

  const scrollBy = (dir: 1 | -1) => {
    const el = rowRef.current;
    if (!el) return;
    const rtl = getComputedStyle(el).direction === "rtl";
    el.scrollBy({ left: dir * (rtl ? -1 : 1) * el.clientWidth * 0.8, behavior: "smooth" });
  };

  // v9 board: 188 × 266 pages; the day-1 state 176 × 249; phones 150 × 213.
  const w = phone ? 150 : empty ? 176 : 188;
  const h = phone ? 213 : empty ? 249 : 266;
  const font = phone ? 62 : 76;

  const page = (item: ImportantDateView) => {
    const days = Math.max(0, dayDiff(today, item.occurs_on));
    const name = (
      <>
        {emojiOf(item)} <bdi>{label(item)}</bdi>
      </>
    );
    const body = (
      <CalendarPage
        occursOn={item.occurs_on}
        band={bandOf(item)}
        name={name}
        chip={left(days)}
        today={days === 0}
        gold={item.key === goldKey && (!empty || item.key === focusKey)}
        width={w}
        height={h}
        dayFont={font}
      />
    );
    // The partner's birthday opens nothing: only they change it.
    if (item.kind === "birthday" && !item.can_edit) {
      return (
        <div key={item.key} data-key={item.key} role="listitem" className="shrink-0 snap-start" aria-label={`${label(item)}, ${shortDay(asDate(item.occurs_on), locale)}`}>
          {body}
        </div>
      );
    }
    return (
      <button
        key={item.key}
        data-key={item.key}
        type="button"
        role="listitem"
        className={`${s.calBtn} snap-start`}
        onClick={() => onOpen({ kind: "tap", item })}
      >
        {body}
      </button>
    );
  };

  const question = (kind: "birthday" | "anniversary", text: string) => (
    <button key={kind} type="button" role="listitem" className={`${s.calBtn} snap-start`} onClick={() => onOpen({ kind: "add", preset: kind })}>
      <CalendarPage
        occursOn={null}
        question
        band={BAND[kind]}
        name={`${EMOJI[kind]} ${text}`}
        chip={
          <span className="inline-flex items-center gap-1">
            <Ic size={12}>{PLUS}</Ic>
            {t("add")}
          </span>
        }
        width={phone ? 150 : 176}
        height={phone ? 214 : 250}
        dayFont={phone ? 54 : 64}
      />
    </button>
  );

  const addPage = (
    <button key="add" type="button" role="listitem" className={`${s.calBtn} snap-start`} onClick={() => onOpen({ kind: "add" })}>
      <span className={`${s.cal} ${s.calGhost} block`} style={{ width: w }}>
      <span className={s.calRing} style={{ insetInlineStart: "28%" }} aria-hidden="true" />
      <span className={s.calRing} style={{ insetInlineStart: "68%" }} aria-hidden="true" />
      <span className={s.calPage} style={{ height: h }}>
        <span className={s.plusCircle}>
          <Ic size={22}>{PLUS}</Ic>
        </span>
        <b className="text-[14px]">{t("addDate")}</b>
        <span className="px-4 text-center text-xs text-[#8f8994]">{tEx("addDateHint")}</span>
      </span>
      </span>
    </button>
  );

  const head = empty ? (
    <div className="relative pe-6 max-sm:pe-4">
      <h2 className={`${s.serif} m-0 text-[22px] font-semibold leading-tight max-sm:!text-[21px]`}>{t("emptyTitle")}</h2>
      <div className="mt-0.5 text-[13px] text-[#a39da7]">{t("emptySub", { name: firstName(partner.name) })}</div>
    </div>
  ) : (
    <div className="relative flex items-center justify-between gap-3 pe-6 max-sm:pe-4">
      <h2 className={`${s.serif} m-0 min-w-0 text-[22px] font-semibold leading-tight max-sm:!text-[21px] ${isToday ? "!font-bold max-sm:!text-[20px]" : ""}`}>
        {isToday ? onTheDay(first) : t("title")}
      </h2>
      {!isToday ? (
        <div className="flex shrink-0 items-center gap-2">
          <button type="button" className={`${s.pill} max-sm:!h-[34px] max-sm:!px-[13px]`} onClick={() => onOpen({ kind: "add" })}>
            <Ic size={15}>{PLUS}</Ic>
            {phone ? t("add") : t("addDate")}
          </button>
          <button type="button" className={`${s.arw} max-sm:!hidden`} aria-label={t("prev")} disabled={edge.start} onClick={() => scrollBy(-1)}>
            <Ic size={18} className="rtl:-scale-x-100">
              <path d="M15 5l-7 7 7 7" />
            </Ic>
          </button>
          <button type="button" className={`${s.arw} max-sm:!hidden`} aria-label={t("next")} disabled={edge.end} onClick={() => scrollBy(1)}>
            <Ic size={18} className="rtl:-scale-x-100">
              <path d="M9 5l7 7-7 7" />
            </Ic>
          </button>
        </div>
      ) : null}
    </div>
  );

  return (
    <section
      ref={sectionRef}
      aria-label={empty ? t("emptyTitle") : t("title")}
      className={`${s.card} flex flex-col gap-3 py-6 ps-[26px] max-sm:!gap-2.5 max-sm:!pb-[18px] max-sm:!pt-5 max-sm:!ps-4`}
      style={{
        background: isToday
          ? "radial-gradient(circle at 0% 0%, rgba(225,29,72,.3), rgba(225,29,72,0) 55%), radial-gradient(circle at 100% 100%, rgba(192,38,211,.22), rgba(192,38,211,0) 60%), #160f16"
          : "radial-gradient(circle at 100% 0%, rgba(253,230,138,.12), rgba(253,230,138,0) 50%), #120f16",
      }}
    >
      {isToday ? <Confetti /> : null}
      {head}
      <div
        ref={rowRef}
        role="list"
        onScroll={measure}
        // Starts 3px early so the gold ring of the first page isn't cut by the scroll edge.
        // No scroll anchoring: a page added in front (today's, a new one) must not push the row along.
        className={`${s.scrollRow} relative -ms-[3px] [overflow-anchor:none] snap-x snap-mandatory scroll-ps-[5px] pb-3.5 pe-6 ps-[5px] pt-1.5 max-sm:!gap-3 max-sm:!pb-2 max-sm:!pe-4`}
      >
        {empty ? (
          <>
            {!myBirthday ? question("birthday", t("myBirthday")) : null}
            {!anniversary ? question("anniversary", t("anniversary")) : null}
            {items.map(page)}
          </>
        ) : (
          <>
            {items.map(page)}
            {addPage}
          </>
        )}
      </div>
      {empty ? (
        <div className="relative mt-auto pe-6">
          <button type="button" className={`${s.pill} !h-[38px]`} onClick={() => onOpen({ kind: "add", preset: "custom" })}>
            <Ic size={15}>{PLUS}</Ic>
            {t("anotherDate")}
          </button>
        </div>
      ) : isToday ? (
        <div className="relative mt-auto flex gap-2 pe-6 max-sm:pe-4">
          <button type="button" className={`${s.cta} !h-11 !px-5 !text-[15px] max-sm:w-full`} onClick={onWatch}>
            <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M7 4l13 8-13 8z" fill="currentColor" className="rtl:origin-center rtl:-scale-x-100" />
            </svg>
            {t("watchTonight")}
          </button>
        </div>
      ) : edge.pages > 1 ? (
        <div aria-hidden="true" className="relative mt-auto flex justify-end gap-1.5 pe-6 max-sm:hidden">
          {Array.from({ length: edge.pages }, (_, i) => (
            <span
              key={i}
              className="h-1.5 rounded-[3px]"
              style={{ width: i === edge.page ? 18 : 6, background: i === edge.page ? "#f472b6" : "rgba(255,255,255,.2)" }}
            />
          ))}
        </div>
      ) : null}
    </section>
  );
}

// ── "Until you're together" ──────────────────────────────────────────────────

export function VisitCard({ visit, onOpen }: { visit: ImportantDateView; onOpen: (view: DatesView) => void }) {
  const t = useTranslations("ourSpace.dates");
  const tEx = useTranslations("ourSpace.examples");
  const locale = useLocale();
  const plural = usePlural();
  const now = useTicker(60_000);
  const today = ymd(now);
  const days = Math.max(0, dayDiff(today, visit.occurs_on));
  // The bar fills from the day the visit was set to the day itself.
  const from = visit.set_at ? ymd(new Date(visit.set_at)) : today;
  const span = Math.max(1, dayDiff(from, visit.occurs_on));
  const progress = Math.min(1, Math.max(0.04, 1 - days / span));

  return (
    <button
      type="button"
      className={`${s.card} block w-full min-h-[200px] cursor-pointer border-0 p-0 text-start text-inherit max-sm:!min-h-[150px] max-sm:!rounded-3xl`}
      aria-label={`${shortDay(asDate(visit.occurs_on), locale)} · ${days === 0 ? t("visitToday") : days === 1 ? t("visitTomorrow") : `${days} ${t(`visitDays.${plural(days)}`)}`} ${days > 1 ? tEx("visitUntil") : days === 1 ? t("youreTogether") : t("youreTogetherToday")}`}
      onClick={() => onOpen({ kind: "tap", item: visit })}
    >
      <span
        className="absolute inset-0 bg-[#2a2033] bg-cover bg-center"
        style={{ backgroundImage: `url(${ourSpaceArt.visit})` }}
        aria-hidden="true"
      />
      <span
        className="absolute inset-0 bg-gradient-to-r from-[rgba(9,9,12,.8)] via-[rgba(9,9,12,.3)] via-[62%] to-[rgba(9,9,12,.05)] rtl:bg-gradient-to-l"
        aria-hidden="true"
      />
      {days === 0 ? <Confetti /> : null}
      <span className="relative flex flex-col gap-1.5 px-7 py-[26px]" aria-hidden="true">
        <span className="text-[13px] text-[#ede7f0]">{shortDay(asDate(visit.occurs_on), locale)}</span>
        <span className="flex items-baseline gap-2.5">
          <span className={`${s.serif} font-bold leading-none ${days > 1 ? "text-[68px] max-sm:!text-[52px]" : "text-[56px]"}`}>
            {days === 0 ? t("visitToday") : days === 1 ? t("visitTomorrow") : new Intl.NumberFormat(locale).format(days)}
          </span>
          {days > 1 ? <span className="text-lg font-semibold">{t(`visitDays.${plural(days)}`)}</span> : null}
        </span>
        <span className="text-[15px] font-semibold max-sm:!text-sm">
          {days > 1 ? tEx("visitUntil") : days === 1 ? t("youreTogether") : t("youreTogetherToday")}
        </span>
        {days > 0 ? (
          <span className="mt-2 block h-1.5 w-3/5 overflow-hidden rounded-[3px] bg-white/[.22]">
            <span className="block h-full bg-white" style={{ width: `${Math.round(progress * 100)}%` }} />
          </span>
        ) : null}
      </span>
    </button>
  );
}

// ── The windows ──────────────────────────────────────────────────────────────

type Kind = ImportantDateKind | "holiday";

export function DatesWindow({
  view,
  onChange,
  dates,
  me,
  partner,
  onSaved,
}: {
  view: DatesView | null;
  onChange: (view: DatesView | null) => void;
  dates: DatesOverview;
  me: OurSpaceMember;
  partner: OurSpaceMember;
  /** The page that was added, moved or shown again. */
  onSaved: (key: string) => void;
}) {
  const t = useTranslations("ourSpace.dates");
  const tEx = useTranslations("ourSpace.examples");
  const phone = usePhone();
  const label =
    view?.kind === "add" ? (view.only && view.preset === "visit" ? tEx("addVisit") : t("addDate")) : view?.kind === "edit" ? t("edit") : view?.kind === "confirm" ? t("deleteTitle") : t("title");
  const narrow = view?.kind === "tap" || view?.kind === "confirm";
  return (
    <Modal
      open={view !== null}
      onClose={() => onChange(null)}
      ariaLabel={label}
      overlayClassName={`!bg-[rgba(6,5,8,.72)] !backdrop-blur-[3px] max-sm:!items-end max-sm:!p-0`}
      panelClassName={`${ourSpaceFontVars} ${narrow ? "sm:max-w-[400px]" : view?.kind === "add" && view.only ? "sm:max-w-[560px]" : "sm:max-w-[660px]"} max-sm:!max-w-none`}
    >
      {view?.kind === "add" || view?.kind === "edit" ? (
        <AddDate
          key={view.kind === "edit" ? view.item.key : `add-${view.preset ?? ""}`}
          view={view}
          dates={dates}
          me={me}
          partner={partner}
          phone={phone}
          onChange={onChange}
          onSaved={onSaved}
        />
      ) : null}
      {view?.kind === "tap" ? <TapPage item={view.item} me={me} partner={partner} phone={phone} onChange={onChange} /> : null}
      {view?.kind === "confirm" ? <ConfirmDelete item={view.item} me={me} partner={partner} phone={phone} onChange={onChange} /> : null}
    </Modal>
  );
}

const sheetCls = (phone: boolean) => (phone ? "!rounded-b-none !rounded-t-[28px]" : "");

function Select({
  label,
  value,
  onChange,
  options,
  disabled,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; text: string }[];
  disabled?: boolean;
}) {
  return (
    <label className="flex min-w-0 flex-col gap-1.5">
      <span className={s.dtLbl}>{label}</span>
      <span className={s.dtSel}>
        <select value={value} onChange={(e) => onChange(e.target.value)} disabled={disabled}>
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.text}
            </option>
          ))}
        </select>
        <Ic size={16}>{CHEV}</Ic>
      </span>
    </label>
  );
}

function AddDate({
  view,
  dates,
  me,
  partner,
  phone,
  onChange,
  onSaved,
}: {
  view: Extract<DatesView, { kind: "add" } | { kind: "edit" }>;
  dates: DatesOverview;
  me: OurSpaceMember;
  partner: OurSpaceMember;
  phone: boolean;
  onChange: (view: DatesView | null) => void;
  onSaved: (key: string) => void;
}) {
  const t = useTranslations("ourSpace.dates");
  const tEx = useTranslations("ourSpace.examples");
  const tErr = useTranslations("ourSpace.errors");
  const locale = useLocale();
  const { label, left } = useDateWords(me.id, partner);
  const today = ymd(new Date());
  const thisYear = parse(today).y;
  const editing = view.kind === "edit" ? view.item : null;

  const hasMyBirthday = dates.items.some((i) => i.kind === "birthday" && i.owner_id === me.id);
  const hasAnniversary = dates.items.some((i) => i.kind === "anniversary");
  const hiddenHolidays = (Object.keys(dates.hidden) as HolidayKey[]).filter((k) => dates.hidden[k]);
  // Opened for one kind (the countdown's "Add your next visit"): no other kinds to pick.
  const only = view.kind === "add" && view.only && view.preset ? view.preset : null;
  const choices: { id: Kind | HolidayKey; emoji: string; text: string; back?: boolean }[] = editing || only
    ? []
    : [
        ...(!hasMyBirthday ? [{ id: "birthday" as const, emoji: "🎂", text: t("kindBirthday") }] : []),
        ...(!hasAnniversary ? [{ id: "anniversary" as const, emoji: "💞", text: t("kindAnniversary") }] : []),
        { id: "visit" as const, emoji: "✈️", text: t("kindVisit") },
        { id: "custom" as const, emoji: "✨", text: t("kindOther") },
        ...hiddenHolidays.map((k) => ({ id: k, emoji: EMOJI[k], text: k === "valentines" ? t("valentines") : t("newYear"), back: true })),
      ];
  const preset = view.kind === "add" ? view.preset ?? null : null;
  const [choice, setChoice] = useState<Kind | HolidayKey>(
    editing ? editing.kind : only ? only : preset && choices.some((c) => c.id === preset) ? preset : choices[0]?.id ?? "custom",
  );
  const kind: Kind = choice === "new_year" || choice === "valentines" ? "holiday" : (choice as Kind);
  const holiday: HolidayKey | null = kind === "holiday" ? (choice as HolidayKey) : null;

  const start = parse(today);
  const [month, setMonth] = useState(editing?.month ?? start.m);
  const [day, setDay] = useState(editing?.day ?? start.d);
  const [year, setYear] = useState<number | null>(editing ? editing.year : start.y);
  const [title, setTitle] = useState(editing?.title ?? "");
  const [emoji, setEmoji] = useState(editing?.emoji ?? PICTURES[0]);
  const [yearly, setYearly] = useState(editing?.repeats_yearly ?? true);
  const [error, setError] = useState<string | null>(null);
  const [add, { isLoading: adding }] = useAddDateMutation();
  const [update, { isLoading: saving }] = useUpdateDateMutation();
  const [setHolidays, { isLoading: showing }] = useSetHolidaysMutation();
  const busy = adding || saving || showing;

  // What each kind asks for.
  const needsYear = kind === "visit" || (kind === "custom" && !yearly);
  const showsYear = kind === "visit" || kind === "anniversary" || kind === "custom";
  const yearOptional = kind === "anniversary" || (kind === "custom" && yearly);
  const effYear = kind === "birthday" ? null : showsYear ? year : null;
  const repeats = kind === "visit" ? false : kind === "custom" ? yearly : true;

  // A one-time day picked in a month already gone this year means next year's (January in December).
  const pick = (m: number, d: number) => {
    setMonth(m);
    setDay(d);
    if (needsYear && year === thisYear && onYear(m, d, thisYear) < today) setYear(thisYear + 1);
  };

  // Keep the day inside the month (Feb 29 only where it can be).
  const maxDay = daysIn(month, repeats ? null : effYear);
  useEffect(() => {
    if (day > maxDay) setDay(maxDay);
  }, [day, maxDay]);
  useEffect(() => {
    if (needsYear && year === null) setYear(thisYear);
  }, [needsYear, year, thisYear]);

  const h = holiday ? { month: holiday === "valentines" ? 2 : 12, day: holiday === "valentines" ? 14 : 31 } : null;
  const occursOn = h ? nextOn(h.month, h.day, null, true, today) : nextOn(month, Math.min(day, maxDay), effYear, repeats, today);
  const passed = !h && occursOn === null;
  const futureAnniversary = kind === "anniversary" && year !== null && onYear(month, day, year) > today;
  const years =
    kind === "anniversary" && year !== null && occursOn ? Math.max(0, parse(occursOn).y - year) || null : null;

  const monthNames = useMemo(
    () => Array.from({ length: 12 }, (_, i) => new Intl.DateTimeFormat(locale, { month: "long" }).format(new Date(2024, i, 15))),
    [locale],
  );
  const num = (n: number) => new Intl.NumberFormat(locale, { useGrouping: false }).format(n);
  const yearRange =
    kind === "anniversary"
      ? Array.from({ length: 80 }, (_, i) => thisYear - i)
      : kind === "custom" && yearly
        ? Array.from({ length: 101 }, (_, i) => thisYear + 5 - i)
        : Array.from({ length: 6 }, (_, i) => thisYear + i);
  const yearOptions = [
    ...(yearOptional ? [{ value: "", text: "—" }] : []),
    ...[...new Set([...(year !== null && !yearRange.includes(year) ? [year] : []), ...yearRange])].map((y) => ({ value: String(y), text: num(y) })),
  ];

  const previewName = (
    <>
      {h ? EMOJI[holiday!] : kind === "custom" ? emoji : EMOJI[kind]}{" "}
      <bdi>
        {kind === "custom"
          ? title.trim() || t("namePlaceholder")
          : label({ kind, holiday, title: null, owner_id: me.id, years })}
      </bdi>
    </>
  );
  const pageWidth = phone ? 150 : 176;
  const preview = (
    <CalendarPage
      // A day that has passed still shows on the page, with the error under the fields.
      occursOn={occursOn ?? (effYear !== null ? onYear(month, day, effYear) : null)}
      band={bandOf({ kind, holiday })}
      name={previewName}
      chip={occursOn ? left(dayDiff(today, occursOn)) : "—"}
      today={occursOn === today}
      width={pageWidth}
      height={phone ? 214 : 250}
    />
  );

  const submit = async () => {
    if (busy) return;
    setError(null);
    try {
      if (holiday) {
        await setHolidays({ [holiday]: true }).unwrap();
        onSaved(holiday);
      } else {
        const body = {
          month,
          day: Math.min(day, maxDay),
          year: effYear,
          ...(kind === "custom" ? { title: title.trim(), emoji, repeats_yearly: yearly } : {}),
        };
        const saved = editing?.id
          ? await update({ id: editing.id, ...body }).unwrap()
          : await add({ kind: kind as ImportantDateKind, ...body }).unwrap();
        onSaved(saved.key);
      }
      onChange(null);
    } catch (e) {
      const type = ourSpaceErrorType(e);
      const known: Record<string, string> = {
        DATE_PASSED: t("errPassed"),
        DATE_IN_FUTURE: t("errFuture"),
        BIRTHDAY_EXISTS: t("errBirthday"),
        ANNIVERSARY_EXISTS: t("errAnniversary"),
        TOO_MANY_DATES: t("errTooMany"),
        BAD_DATE: t("errBadDate"),
        TITLE_REQUIRED: t("errName"),
        NETWORK: tErr("network"),
      };
      setError(known[type] ?? tErr("generic"));
    }
  };

  const blocked = passed || futureAnniversary || (kind === "custom" && !title.trim());
  const inlineError = passed ? t("errPassed") : futureAnniversary ? t("errFuture") : null;

  const fields = holiday ? null : (
    <>
      {kind === "custom" ? (
        <>
          <label className="flex flex-col gap-1.5">
            <span className={s.dtLbl}>{t("name")}</span>
            <input
              className={s.dtInput}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={60}
              dir="auto"
              placeholder={t("namePlaceholder")}
              disabled={busy}
            />
          </label>
          <div role="group" aria-label={t("picture")} className="flex gap-1.5 max-sm:justify-between max-sm:gap-0">
            {PICTURES.map((e) => (
              <button key={e} type="button" className={`${s.dtEmo} max-sm:!h-9 max-sm:!w-9 max-sm:!text-[17px]`} aria-pressed={emoji === e} aria-label={e} onClick={() => setEmoji(e)}>
                {e}
              </button>
            ))}
          </div>
        </>
      ) : null}
      {/* Beside the page the day, month and year stand one under another; with a name and pictures
          above them (own days) they share a row. */}
      <div
        className="grid gap-2.5"
        style={{
          gridTemplateColumns:
            kind !== "custom" && !phone ? "1fr" : showsYear ? (phone ? "74px 1fr 96px" : "92px 1fr 112px") : phone ? "74px 1fr" : "92px 1fr",
        }}
      >
        <Select
          label={t("day")}
          value={String(Math.min(day, maxDay))}
          onChange={(v) => pick(month, Number(v))}
          options={Array.from({ length: maxDay }, (_, i) => ({ value: String(i + 1), text: num(i + 1) }))}
          disabled={busy}
        />
        <Select
          label={t("month")}
          value={String(month)}
          onChange={(v) => pick(Number(v), day)}
          options={monthNames.map((m, i) => ({ value: String(i + 1), text: m }))}
          disabled={busy}
        />
        {showsYear ? (
          <Select
            label={t("year")}
            value={year === null ? "" : String(year)}
            onChange={(v) => setYear(v ? Number(v) : null)}
            options={yearOptions}
            disabled={busy}
          />
        ) : null}
      </div>
      {kind === "custom" ? (
        <div className="flex items-center justify-between gap-3 px-0.5 pt-1">
          <span className="text-[15px] font-semibold">{t("everyYear")}</span>
          <button type="button" role="switch" aria-checked={yearly} aria-label={t("everyYear")} className={s.dtTgl} onClick={() => setYearly(!yearly)} />
        </div>
      ) : null}
    </>
  );

  return (
    <form
      className={`${s.dtWin} ${sheetCls(phone)} gap-[22px] px-[30px] pb-[30px] pt-7 max-sm:!gap-4 max-sm:!px-5 max-sm:!pb-7 max-sm:!pt-2.5`}
      onSubmit={(e) => {
        e.preventDefault();
        if (!blocked) submit();
      }}
    >
      {phone ? <span className={s.dtGrab} aria-hidden="true" /> : null}
      <div className="flex items-center justify-between gap-3">
        <h2 className={`${s.serif} m-0 text-[28px] font-semibold max-sm:!text-2xl`}>
          {editing ? t("edit") : only === "visit" ? tEx("addVisit") : t("addDate")}
        </h2>
        <button type="button" className={s.dtX} aria-label={t("close")} onClick={() => onChange(null)}>
          <Ic size={18}>{CLOSE}</Ic>
        </button>
      </div>
      {choices.length ? (
        <div
          role="group"
          aria-label={t("addDate")}
          className={`flex gap-2 ${phone ? `${s.scrollRow} -me-5 !gap-2 pe-5` : "flex-wrap"}`}
        >
          {choices.map((c) => (
            <button
              key={c.id}
              type="button"
              className={`${s.dtChip} ${c.back ? s.dtChipBack : ""}`}
              aria-pressed={choice === c.id}
              onClick={() => {
                setChoice(c.id);
                setError(null);
              }}
            >
              <span aria-hidden="true">{c.emoji}</span>
              {c.text}
            </button>
          ))}
        </div>
      ) : null}
      {phone ? (
        <>
          <div className="flex justify-center">{preview}</div>
          <div className="flex flex-col gap-4">{fields}</div>
        </>
      ) : (
        <div className="flex items-start gap-7">
          <div className="pt-0.5">{preview}</div>
          <div className="flex min-w-0 flex-1 flex-col gap-4">{fields}</div>
        </div>
      )}
      {error || inlineError ? (
        <div className="text-[13px] text-[#f0a3b8]" role="alert">
          {error ?? inlineError}
        </div>
      ) : null}
      <button type="submit" className={`${s.dtCream} w-full`} disabled={busy || blocked}>
        {busy ? <span className={s.spinner} /> : null}
        {holiday ? t("showAgain") : editing ? t("save") : t("addBtn")}
      </button>
    </form>
  );
}

function TapPage({
  item,
  me,
  partner,
  phone,
  onChange,
}: {
  item: ImportantDateView;
  me: OurSpaceMember;
  partner: OurSpaceMember;
  phone: boolean;
  onChange: (view: DatesView | null) => void;
}) {
  const t = useTranslations("ourSpace.dates");
  const tErr = useTranslations("ourSpace.errors");
  const { label, left } = useDateWords(me.id, partner);
  const today = ymd(new Date());
  const [setHolidays, { isLoading }] = useSetHolidaysMutation();
  const days = Math.max(0, dayDiff(today, item.occurs_on));

  const hide = async () => {
    try {
      await setHolidays({ [item.holiday!]: false }).unwrap();
      onChange(null);
    } catch {
      showError(tErr("generic"));
    }
  };

  return (
    <div className={`${s.dtWin} ${sheetCls(phone)} gap-5 px-6 pb-6 pt-[22px] max-sm:!px-5 max-sm:!pb-7 max-sm:!pt-2.5`}>
      {phone ? <span className={s.dtGrab} aria-hidden="true" /> : null}
      {!phone ? (
        <div className="-mb-[18px] flex justify-end">
          <button type="button" className={s.dtX} aria-label={t("close")} onClick={() => onChange(null)}>
            <Ic size={18}>{CLOSE}</Ic>
          </button>
        </div>
      ) : null}
      <div className="flex justify-center">
        <CalendarPage
          occursOn={item.occurs_on}
          band={bandOf(item)}
          name={
            <>
              {emojiOf(item)} <bdi>{label(item)}</bdi>
            </>
          }
          chip={left(days)}
          today={days === 0}
          gold={item.kind !== "holiday"}
          width={phone ? 180 : 200}
          height={phone ? 256 : 282}
        />
      </div>
      {item.kind === "holiday" ? (
        <button type="button" className={`${s.dtGhost} w-full`} onClick={hide} disabled={isLoading}>
          {isLoading ? <span className={s.spinner} /> : <Ic size={17}>{EYE_OFF}</Ic>}
          {t("hide")}
        </button>
      ) : (
        <div className="flex gap-2.5">
          <button type="button" className={`${s.dtGhost} flex-1`} onClick={() => onChange({ kind: "edit", item })}>
            <Ic size={17}>{PEN}</Ic>
            {t("edit")}
          </button>
          <button type="button" className={`${s.dtDanger} flex-1`} onClick={() => onChange({ kind: "confirm", item })}>
            <Ic size={17}>{TRASH}</Ic>
            {t("delete")}
          </button>
        </div>
      )}
    </div>
  );
}

function ConfirmDelete({
  item,
  me,
  partner,
  phone,
  onChange,
}: {
  item: ImportantDateView;
  me: OurSpaceMember;
  partner: OurSpaceMember;
  phone: boolean;
  onChange: (view: DatesView | null) => void;
}) {
  const t = useTranslations("ourSpace.dates");
  const tErr = useTranslations("ourSpace.errors");
  const locale = useLocale();
  const { label } = useDateWords(me.id, partner);
  const [remove, { isLoading }] = useDeleteDateMutation();

  const go = async () => {
    try {
      await remove(item.id!).unwrap();
      onChange(null);
    } catch (e) {
      // Already gone (the partner deleted it): the page refreshes itself.
      if (ourSpaceErrorType(e) === "DATE_NOT_FOUND") onChange(null);
      else showError(tErr("generic"));
    }
  };

  return (
    <div className={`${s.dtWin} ${sheetCls(phone)} gap-5 px-6 pb-6 pt-[30px] max-sm:!px-5 max-sm:!pb-7 max-sm:!pt-2.5`}>
      {phone ? <span className={s.dtGrab} aria-hidden="true" /> : null}
      <div className="flex flex-col items-center gap-2 text-center">
        <span className="text-4xl" aria-hidden="true">
          {emojiOf(item)}
        </span>
        <h2 className={`${s.serif} m-0 text-2xl font-semibold`}>{t("deleteTitle")}</h2>
        <span className="text-sm text-[#a39da7]">
          <bdi>{label(item)}</bdi> · {shortDay(asDate(item.occurs_on), locale)}
        </span>
      </div>
      <div className="flex gap-2.5">
        <button type="button" className={`${s.dtGhost} flex-1`} onClick={() => onChange({ kind: "tap", item })} disabled={isLoading}>
          {t("keep")}
        </button>
        <button type="button" className={`${s.dtRed} flex-1`} onClick={go} disabled={isLoading}>
          {isLoading ? <span className={s.spinner} /> : null}
          {t("delete")}
        </button>
      </div>
    </div>
  );
}

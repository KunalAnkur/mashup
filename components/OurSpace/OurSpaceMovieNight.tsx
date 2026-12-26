"use client";

import { useEffect, useMemo, useRef, useState, type FocusEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "@/i18n/I18nProvider";
import { Modal } from "@/components/UI";
import { useGetMySubscriptionQuery } from "@/lib/store/api/userApi";
import { useGetSubscriptionPlansQuery } from "@/lib/store/api/subscriptionPlanApi";
import { SubscriptionTier } from "@/types/subscriptionTypes";
import { ourSpaceArt } from "@/constants/assets";
import {
  ourSpaceErrorType,
  useCancelMovieNightMutation,
  useAddWatchlistItemMutation,
  usePlanMovieNightMutation,
  type MovieNight,
  type OurSpaceMember,
  type WatchlistItem,
  type WatchlistSource,
} from "@/lib/store/api/ourSpaceApi";
import { formatPlanPrice, hasActivePaidSubscription } from "@/utils/subscription";
import { showError } from "@/utils/toast";
import { trackUpgradeClicked } from "@/lib/analytics";
import OurSpaceAvatar from "./OurSpaceAvatar";
import { hoursMinutesText, usePhone, useTicker } from "./OurSpaceTogether";
import { Art, toLink } from "./OurSpaceWatchlist";
import { ourSpaceFontVars } from "./fonts";
import { firstName } from "./format";
import s from "./ourSpace.module.css";

/**
 * Movie night (canvas page "14 Movie night"): the ticket on Our space and its windows
 * (Plan a movie night, tap a planned ticket, Call it off). guardian keeps one planned night per
 * couple; the start is one moment, shown here on each partner's own clock.
 */

export type MovieNightView =
  /** `item` comes chosen ("Make it movie night" in Up next). With a night planned, this changes it. */
  | { kind: "plan"; item?: WatchlistItem | null }
  | { kind: "night" }
  | { kind: "calloff" };

const MIN = 60_000;
/** "It's time" starts this long before the start. */
const NOW_BEFORE_MS = 15 * MIN;
/** Free rooms stop after this much a day. */
const FREE_MINUTES = 45;
const DAY_CHIPS = 4;
const MAX_DAYS_AHEAD = 60;

// ── Small pieces ─────────────────────────────────────────────────────────────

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
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

const CLOSE = <path d="M6 6l12 12M18 6L6 18" />;
const CHEV = <path d="M6 9l6 6 6-6" />;
const PEN = <path d="M4 20h4L19 9l-4-4L4 16z" />;
const PLUS = <path d="M12 5v14M5 12h14" />;
const CHECK = <path d="M5 12.5l4.5 4.5L19 7.5" />;
const PLAY = <path d="M8 5v14l11-7z" fill="currentColor" stroke="none" />;
const CLOCK = (
  <>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </>
);
const CAL = (
  <>
    <rect x="3" y="5" width="18" height="16" rx="3" />
    <path d="M3 10h18M8 3v4M16 3v4" />
  </>
);
const TICKET = (
  <>
    <path d="M3 8a2 2 0 0 0 2-2h14a2 2 0 0 0 2 2v8a2 2 0 0 0-2 2H5a2 2 0 0 0-2-2z" />
    <path d="M9 6v12" strokeDasharray="2 2" />
  </>
);
const SPARK = <path d="M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2z" />;
const SOURCE_ICON: Record<WatchlistSource, ReactNode> = {
  youtube: (
    <>
      <rect x="3" y="6" width="18" height="12" rx="3" />
      <path d="M10.5 9.5v5l4-2.5z" />
    </>
  ),
  url: (
    <>
      <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" />
      <path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />
    </>
  ),
  file: (
    <>
      <path d="M6 3h8l4 4v14H6z" />
      <path d="M14 3v4h4" />
    </>
  ),
  screen: (
    <>
      <rect x="3" y="4" width="18" height="12" rx="2" />
      <path d="M8 20h8M12 16v4" />
    </>
  ),
  none: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M8 12h.01M12 12h.01M16 12h.01" />
    </>
  ),
};

const sheetCls = (phone: boolean) => (phone ? "!rounded-b-none !rounded-t-[28px]" : "");

function fmt(locale: string, options: Intl.DateTimeFormatOptions, at: Date, timeZone?: string | null): string {
  try {
    return new Intl.DateTimeFormat(locale, { ...options, ...(timeZone ? { timeZone } : {}) }).format(at);
  } catch {
    return new Intl.DateTimeFormat(locale, options).format(at);
  }
}
const timeIn = (locale: string, at: Date, timeZone?: string | null) => fmt(locale, { hour: "numeric", minute: "2-digit" }, at, timeZone);
const dayIn = (locale: string, at: Date, timeZone?: string | null) =>
  fmt(locale, { weekday: "short", month: "short", day: "numeric" }, at, timeZone);

/** "2 d 4 h", "3 h 20 min", "12 min" in the page's language. */
function countdown(locale: string, ms: number): string {
  const unit = (value: number, u: "day" | "hour" | "minute") =>
    new Intl.NumberFormat(locale, { style: "unit", unit: u, unitDisplay: "narrow" }).format(value);
  const minutes = Math.max(1, Math.ceil(ms / MIN));
  const d = Math.floor(minutes / (24 * 60));
  const h = Math.floor((minutes % (24 * 60)) / 60);
  const m = minutes % 60;
  if (d > 0) return `${unit(d, "day")} ${unit(h, "hour")}`;
  if (h > 0) return `${unit(h, "hour")} ${unit(m, "minute")}`;
  return unit(m, "minute");
}

/** A sentence with its {params} in bold: the i18n helper only returns strings. */
function boldParams(template: (params: Record<string, string>) => string, values: Record<string, string>): ReactNode[] {
  const keys = Object.keys(values);
  const marks = Object.fromEntries(keys.map((k, i) => [k, `\u0001${i}\u0001`]));
  return template(marks)
    .split(/\u0001(\d+)\u0001/)
    .map((part, i) =>
      i % 2 ? (
        <b key={i} className="font-bold text-[#fde68a]">
          {values[keys[Number(part)]]}
        </b>
      ) : (
        part
      )
    );
}

/** "Sat 20": the day's name first, as on the design, in every language. */
function weekdayDay(locale: string, at: Date, timeZone?: string | null): string {
  return `${fmt(locale, { weekday: "short" }, at, timeZone)} ${fmt(locale, { day: "numeric" }, at, timeZone)}`;
}

const sameLocalDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

type Phase = "planned" | "today" | "now";
function phaseOf(night: MovieNight, now: Date): Phase {
  const start = new Date(night.starts_at);
  if (start.getTime() - now.getTime() <= NOW_BEFORE_MS) return "now";
  return sameLocalDay(start, now) ? "today" : "planned";
}

/** "YouTube link", "File on Maya's laptop", "Screen share", "Decide later". */
function useSourceLine(me: OurSpaceMember, partner: OurSpaceMember) {
  const t = useTranslations("ourSpace.movieNight");
  return (item: { source_type: WatchlistSource; url: string | null; file_owner_id: string | null }) => {
    switch (item.source_type) {
      case "youtube":
        return t("srcYoutube");
      case "url": {
        try {
          return new URL(item.url ?? "").hostname.replace(/^www\./, "");
        } catch {
          return t("srcLink");
        }
      }
      case "file":
        return item.file_owner_id === me.id
          ? t("srcFileMine")
          : t("srcFileTheirs", { name: firstName(partner.name) });
      case "screen":
        return t("srcScreen");
      default:
        return t("srcLater");
    }
  };
}

/** You and your person, each with the night on their own clock. */
function BothTimes({ at, me, partner, compact = false }: { at: Date; me: OurSpaceMember; partner: OurSpaceMember; compact?: boolean }) {
  const t = useTranslations("ourSpace.movieNight");
  const locale = useLocale();
  const side = (who: OurSpaceMember, label: string) => (
    <div className="flex min-w-0 flex-1 items-center gap-2.5">
      <OurSpaceAvatar name={who.name} photoUrl={who.photo_thumb_url} size={36} />
      <div className="flex min-w-0 flex-col leading-tight">
        <span className="text-[12.5px] text-[#a39da7]">{label}</span>
        <b className="whitespace-nowrap text-[15px]">{timeIn(locale, at, who.timezone)}</b>
        <span className="truncate text-[12.5px] text-[#a39da7]">{dayIn(locale, at, who.timezone)}</span>
      </div>
    </div>
  );
  return (
    <div className={`flex items-center gap-3.5 rounded-[18px] bg-[#1b1620] px-4 max-sm:gap-2.5 max-sm:px-3.5 ${compact ? "py-3" : "py-3.5"}`}>
      {side(me, t("you"))}
      <span className="w-px self-stretch bg-white/10" aria-hidden="true" />
      {side(partner, firstName(partner.name))}
    </div>
  );
}

/**
 * The ticket's plan line, for people on the free plan only: free rooms stop after 45 minutes a day,
 * and a button to the monthly Couple plan. A length we know to fit in a free room hides it.
 */
export function TicketPlanLine({ seconds = null }: { seconds?: number | null }) {
  const t = useTranslations("ourSpace.movieNight");
  const locale = useLocale();
  const router = useRouter();
  // Asked here too: on phones the sidebar that usually loads it is not on screen.
  const { data: mine, isSuccess: planKnown } = useGetMySubscriptionQuery(undefined);
  const { data: plans } = useGetSubscriptionPlansQuery();
  const couple = plans?.find((p) => p.tier === SubscriptionTier.COUPLE && p.billing_cycle === "monthly");
  if (!planKnown || hasActivePaidSubscription(mine?.data)) return null;
  if (seconds !== null && seconds <= FREE_MINUTES * 60) return null;
  const limit = new Intl.NumberFormat(locale, { style: "unit", unit: "minute", unitDisplay: "short" }).format(FREE_MINUTES);
  return (
    <div
      className="relative flex cursor-default flex-wrap items-center gap-x-4 gap-y-2.5 border-t border-[rgba(251,207,232,.16)] bg-[rgba(12,6,14,.72)] px-5 py-3 text-[13.5px] text-[#f3e8f0] backdrop-blur-[10px] sm:min-h-[52px] sm:px-8 sm:py-2.5"
      onClick={(e) => e.stopPropagation()}
    >
      {/* The basis makes the button drop under the text instead of squeezing it. */}
      <span className="flex min-w-0 flex-1 basis-[230px] items-center gap-3">
        <Ic size={17} className="text-[#fde68a]">{CLOCK}</Ic>
        <span className="min-w-0">
          {seconds === null
            ? boldParams((p) => t("freeLineAny", p), { limit })
            : boldParams((p) => t("freeLine", p), { length: hoursMinutesText(locale, seconds), limit })}
        </span>
      </span>
      <button
        type="button"
        className="inline-flex h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-[20px] bg-gradient-to-br from-[#fde68a] to-[#f59e0b] px-4 text-[13px] font-extrabold text-[#3b1d06] max-sm:h-11 max-sm:w-full max-sm:rounded-[22px] max-sm:text-[14px]"
        onClick={() => {
          trackUpgradeClicked("movie_night", null, couple?.slug);
          router.push(couple ? `/pricing?plan=${encodeURIComponent(couple.slug)}` : "/pricing");
        }}
      >
        <Ic size={14}>{SPARK}</Ic>
        {couple ? t("getCouplePrice", { price: formatPlanPrice(couple.price, couple.currency) }) : t("getCouple")}
      </button>
    </div>
  );
}

// ── The ticket on the page ───────────────────────────────────────────────────

/**
 * A planned night (canvas board "The ticket · every state"): B planned, C on the day, D time to
 * watch (with "Join Maya" if she is in a room), E the free host's 45-minute line. With nothing
 * planned the page keeps the faded example (A).
 */
export function MovieNightTicket({
  night,
  me,
  partner,
  partnerInRoom,
  onOpen,
  onRoom,
}: {
  night: MovieNight;
  me: OurSpaceMember;
  partner: OurSpaceMember;
  /** Your person is in a room right now. */
  partnerInRoom: boolean;
  /** Tap on the ticket: window B. */
  onOpen: () => void;
  /** The stub's button: join them, or open our room with the night's title. */
  onRoom: () => void;
}) {
  const t = useTranslations("ourSpace.movieNight");
  const tEx = useTranslations("ourSpace.examples");
  const locale = useLocale();
  const now = useTicker(20_000);
  const start = new Date(night.starts_at);
  const phase = phaseOf(night, now);
  const upper = (text: string) => text.toLocaleUpperCase(locale);
  const duration = night.item?.duration_seconds ?? null;
  const joining = phase === "now" && partnerInRoom;

  const admit = phase === "now" ? t("admitNow") : phase === "today" ? t("admitTonight") : tEx("ticketAdmit");
  const stubKey = phase === "now" ? t("itsTime") : t("startsIn");
  const button = joining ? t("joinName", { name: firstName(partner.name) }) : t("openRoom");

  return (
    // The whole ticket opens its window (Change, Call it off). Focusable too, so the keyboard gets there.
    <section
      data-movie-ticket=""
      aria-label={`${admit} · ${night.title}`}
      tabIndex={0}
      className={`${s.ticket} cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[#f9a8d4]`}
      onClick={onOpen}
      onKeyDown={(e) => {
        if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          onOpen();
        }
      }}
    >
      <div className={s.ticketMain}>
        <div
          className="absolute inset-0 bg-[#2a1424] bg-cover"
          style={{ backgroundImage: `url(${night.item?.thumbnail_url || ourSpaceArt.ticket})`, backgroundPosition: "center 60%" }}
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-[rgba(30,12,30,.92)] via-[rgba(30,12,30,.66)] to-[rgba(30,12,30,.2)] rtl:bg-gradient-to-l"
          aria-hidden="true"
        />
        <div className="relative flex flex-1 flex-col justify-between gap-5 px-5 py-6 sm:px-8">
          <span className="text-[11px] font-bold tracking-[.14em] text-pink-200 sm:text-xs sm:tracking-[.32em]">{upper(admit)}</span>
          <div className="flex flex-col gap-4">
            <span className="flex min-w-0 flex-wrap items-center gap-x-3.5 gap-y-2">
              <span dir="auto" className={`${s.serif} line-clamp-2 text-[28px] font-bold leading-tight sm:text-[40px]`}>
                {night.title}
              </span>
              {duration ? (
                <span className="inline-flex h-[26px] items-center gap-[5px] whitespace-nowrap rounded-[13px] bg-white/[0.16] px-2.5 text-xs font-bold">
                  <Ic size={13}>{CLOCK}</Ic>
                  {hoursMinutesText(locale, duration)}
                </span>
              ) : null}
            </span>
            <div className="flex text-[13px] sm:text-sm">
              {[
                [upper(tEx("ticketDate")), phase !== "planned" ? t("today") : dayIn(locale, start, me.timezone)],
                [upper(tEx("ticketYou")), timeIn(locale, start, me.timezone)],
                [upper(firstName(partner.name)), timeIn(locale, start, partner.timezone)],
              ].map(([label, value], i) => (
                <div key={i} className={`min-w-0 ${i ? "ps-3.5 sm:ps-[22px]" : ""} ${i < 2 ? "border-e border-white/30 pe-3.5 sm:pe-[22px]" : ""}`}>
                  <div className="truncate text-[10.5px] tracking-[.08em] text-[#e7dcec] sm:tracking-[.2em]">{label}</div>
                  <b className="whitespace-nowrap">{value}</b>
                </div>
              ))}
            </div>
          </div>
        </div>
        <TicketPlanLine seconds={duration} />
      </div>
      <div className={`${s.ticketTear} border-white/45`} aria-hidden="true" />
      <div className={s.ticketStub}>
        <div className={s.stubBody}>
          <div className="flex min-w-0 flex-col gap-1.5 sm:gap-2.5">
          <span className="text-[11px] font-bold tracking-[.12em] text-[#7a4a3a] sm:tracking-[.25em]">{upper(stubKey)}</span>
          {joining ? (
            <span className="flex items-center gap-2.5">
              <span className="shrink-0 rounded-full shadow-[0_0_0_2px_#fff]">
                <OurSpaceAvatar name={partner.name} photoUrl={partner.photo_thumb_url} size={34} />
              </span>
              <span className="text-[14px] font-bold leading-tight sm:max-lg:hidden">{t("inRoom", { name: firstName(partner.name) })}</span>
            </span>
          ) : phase !== "now" ? (
            <span className={`${s.serif} text-[26px] font-bold leading-none sm:max-lg:text-[22px] lg:text-[34px]`}>
              {countdown(locale, start.getTime() - now.getTime())}
            </span>
          ) : null}
          </div>
          <button
            type="button"
            className={`${s.stubButton} inline-flex cursor-pointer items-center justify-center gap-2 ${phase === "now" ? "!bg-[#db2777]" : ""}`}
            onClick={(e) => {
              e.stopPropagation();
              onRoom();
            }}
          >
            {joining ? <Ic size={14}>{PLAY}</Ic> : null}
            {button}
          </button>
        </div>
        <div className={`${s.barcode} max-lg:hidden`} aria-hidden="true" />
      </div>
    </section>
  );
}

// ── The windows ──────────────────────────────────────────────────────────────

export function MovieNightWindow({
  view,
  onChange,
  night,
  me,
  partner,
  titles,
  onRoom,
}: {
  view: MovieNightView | null;
  onChange: (view: MovieNightView | null) => void;
  night: MovieNight | null;
  me: OurSpaceMember;
  partner: OurSpaceMember;
  /** "Up next" titles to choose from (active, list order). */
  titles: WatchlistItem[];
  onRoom: () => void;
}) {
  const t = useTranslations("ourSpace.movieNight");
  const phone = usePhone();
  // Window B and C need a night; if it went away (called off by the partner), close.
  const kind = view && view.kind !== "plan" && !night ? null : view?.kind ?? null;
  const width = kind === "calloff" ? "sm:max-w-[440px]" : kind === "night" ? "sm:max-w-[600px]" : "sm:max-w-[560px]";
  const label = kind === "calloff" ? t("callOffTitle") : kind === "night" ? t("ticketLabel") : night ? t("change") : t("plan");
  return (
    <Modal
      open={kind !== null}
      onClose={() => onChange(null)}
      ariaLabel={label}
      overlayClassName="!bg-[rgba(6,5,8,.72)] !backdrop-blur-[3px] max-sm:!items-end max-sm:!p-0"
      panelClassName={`${ourSpaceFontVars} ${width} max-sm:!max-w-none`}
    >
      {view?.kind === "plan" ? (
        <PlanView
          key={`plan-${view.item?.id ?? ""}`}
          night={night}
          item={view.item ?? null}
          me={me}
          partner={partner}
          titles={titles}
          phone={phone}
          onChange={onChange}
        />
      ) : null}
      {kind === "night" && night ? (
        <NightView night={night} me={me} partner={partner} phone={phone} onChange={onChange} onRoom={onRoom} />
      ) : null}
      {kind === "calloff" && night ? <CallOffView night={night} partner={partner} phone={phone} onChange={onChange} /> : null}
    </Modal>
  );
}

const pad = (n: number) => String(n).padStart(2, "0");
const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const atLocal = (day: string, minutes: number) => {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(y, m - 1, d, Math.floor(minutes / 60), minutes % 60);
};

/**
 * Window A: "Plan a movie night" (or "Change movie night" with one planned). Kept quiet on
 * purpose (her review 2026-12-19): posters instead of boxed rows, one "When?", the partner's
 * time as a plain line, no switches or small print. The reminder email always goes.
 */
function PlanView({
  night,
  item: chosen,
  me,
  partner,
  titles,
  phone,
  onChange,
}: {
  night: MovieNight | null;
  item: WatchlistItem | null;
  me: OurSpaceMember;
  partner: OurSpaceMember;
  titles: WatchlistItem[];
  phone: boolean;
  onChange: (view: MovieNightView | null) => void;
}) {
  const t = useTranslations("ourSpace.movieNight");
  const tWl = useTranslations("ourSpace.watchlist");
  const tErr = useTranslations("ourSpace.errors");
  const locale = useLocale();
  const sourceLine = useSourceLine(me, partner);
  const [plan, { isLoading: planning }] = usePlanMovieNightMutation();
  const [addTitle, { isLoading: adding }] = useAddWatchlistItemMutation();
  const saving = planning || adding;
  const now = useTicker(60_000);
  const today = ymd(now);

  // The choices: the title that came chosen (or the planned night's, even if it has left the
  // list since), then the start of "Up next".
  const choices = useMemo(() => {
    const planned = night?.item ? ({ ...night.item, title: night.title } as unknown as WatchlistItem) : null;
    const first = chosen ?? (planned ? titles.find((i) => i.id === planned.id) ?? planned : null);
    const rest = titles.filter((i) => i.id !== first?.id);
    return [...(first ? [first] : []), ...rest].slice(0, phone ? 3 : 4);
  }, [titles, chosen, night, phone]);

  const startAt = night ? new Date(night.starts_at) : null;
  const [picked, setPicked] = useState<string | "typed" | null>(() => {
    if (chosen) return chosen.id;
    if (night) return night.item ? night.item.id : "typed";
    return choices[0]?.id ?? null;
  });
  // "Something not on our list": a name and, if they have one, a link. It joins "Up next".
  const [typed, setTyped] = useState(night && !night.item ? night.title : "");
  const [link, setLink] = useState("");
  const typedRef = useRef<HTMLDivElement>(null);
  const lastPicked = useRef<string | null>(picked === "typed" ? choices[0]?.id ?? null : picked);
  const openTyped = () => {
    if (picked !== "typed") lastPicked.current = picked;
    setPicked("typed");
  };
  // Left empty: back to the plain "+ Something not on our list" and the title chosen before.
  const foldTyped = (e: FocusEvent<HTMLDivElement>) => {
    if (typedRef.current?.contains(e.relatedTarget as Node | null)) return;
    if (!typed.trim() && !link.trim()) setPicked(lastPicked.current);
  };

  const days = Array.from({ length: DAY_CHIPS }, (_, i) => ymd(new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, 12)));
  // Past the last half hour of today nothing is left tonight (unless the planned night is tonight).
  const tonightOver = atLocal(today, 23 * 60 + 30).getTime() <= now.getTime() && !(startAt && ymd(startAt) === today);
  const [day, setDay] = useState<string>(() => (startAt ? ymd(startAt) : tonightOver ? days[1] : today));
  const [otherDay, setOtherDay] = useState(() => Boolean(startAt && !days.includes(ymd(startAt))));
  // Every half hour; today only what is still ahead.
  const times = Array.from({ length: 48 }, (_, i) => i * 30).filter((m) => day !== today || atLocal(day, m).getTime() > now.getTime());
  const [minutes, setMinutes] = useState<number>(() => (startAt ? startAt.getHours() * 60 + startAt.getMinutes() : 21 * 60));
  useEffect(() => {
    // The day changed: keep the time, unless it has already passed today; then the next one still ahead.
    if (times.length && atLocal(day, minutes).getTime() <= now.getTime()) setMinutes(times[0]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [day]);

  const when = atLocal(day, minutes);
  const title = picked === "typed" ? typed.trim() : choices.find((i) => i.id === picked)?.title ?? "";
  const blocked = !title || when.getTime() <= now.getTime() || saving;
  const maxDay = ymd(new Date(now.getFullYear(), now.getMonth(), now.getDate() + MAX_DAYS_AHEAD, 12));
  const timeOptions = times.includes(minutes) ? times : [minutes, ...times].sort((a, b) => a - b);
  const dayLabel = (d: string, i: number) =>
    i === 0 ? t("tonight") : i === 1 ? t("tomorrow") : weekdayDay(locale, atLocal(d, 12 * 60));

  // The partner's clock, only when it reads differently from mine.
  const mine = `${timeIn(locale, when, me.timezone)} ${dayIn(locale, when, me.timezone)}`;
  const theirs = `${timeIn(locale, when, partner.timezone)} ${dayIn(locale, when, partner.timezone)}`;
  const theirDayDiffers = dayIn(locale, when, partner.timezone) !== dayIn(locale, when, me.timezone);
  const theirWhen = theirDayDiffers
    ? `${timeIn(locale, when, partner.timezone)}, ${fmt(locale, { weekday: "short" }, when, partner.timezone)}`
    : timeIn(locale, when, partner.timezone);

  // The typed title goes on "Up next" first, so "Open our room" knows where to watch it.
  const typedItemId = async (): Promise<string | null | undefined> => {
    const name = typed.trim();
    const rawLink = link.trim();
    // A night already planned with this same name and no link: keep it as it is.
    if (night && !night.item && name === night.title && !rawLink) return null;
    const url = rawLink ? toLink(rawLink) : null;
    if (rawLink && !url) {
      showError(tWl("badLink"));
      return undefined;
    }
    try {
      const saved = await addTitle(url ? { title: name, source_type: "url", url } : { title: name, source_type: "none" }).unwrap();
      return saved.id;
    } catch (e) {
      const type = ourSpaceErrorType(e);
      if (type === "LIST_FULL") return null; // The night still works, just not on the list.
      showError(
        type === "ALREADY_ON_LIST" ? tWl("alreadyOnList") : type === "ALREADY_WATCHED" ? tWl("alreadyWatched") : type === "HTTP_422" ? tWl("badLink") : tErr("generic"),
      );
      return undefined;
    }
  };

  const submit = async () => {
    try {
      let target: { watchlist_item_id: string } | { title: string; watchlist_item_id: null };
      if (picked === "typed") {
        const id = await typedItemId();
        if (id === undefined) return;
        target = id ? { watchlist_item_id: id } : { title: typed.trim(), watchlist_item_id: null };
      } else {
        target = { watchlist_item_id: picked! };
      }
      await plan({ starts_at: when.toISOString(), ...target }).unwrap();
      onChange(null);
    } catch (e) {
      const type = ourSpaceErrorType(e);
      showError(
        type === "TIME_PASSED" ? t("errPassed") : type === "MOVIE_NIGHT_EXISTS" ? t("errExists", { name: firstName(partner.name) }) : tErr("generic")
      );
    }
  };

  return (
    <form
      className={`${s.dtWin} ${sheetCls(phone)} max-h-[calc(100dvh-40px)] gap-6 overflow-y-auto [&>*]:shrink-0 px-7 pb-7 pt-[26px] max-sm:!gap-5 max-sm:!px-5 max-sm:!pb-7 max-sm:!pt-2.5`}
      onSubmit={(e) => {
        e.preventDefault();
        if (!blocked) submit();
      }}
    >
      {phone ? <span className={s.dtGrab} aria-hidden="true" /> : null}
      <div className="flex items-center justify-between gap-3">
        <h2 className={`${s.serif} m-0 text-[26px] font-bold max-sm:!text-[23px]`}>{night ? t("change") : t("plan")}</h2>
        <button type="button" className={s.dtX} aria-label={t("close")} onClick={() => onChange(null)}>
          <Ic size={18}>{CLOSE}</Ic>
        </button>
      </div>

      <fieldset className="m-0 flex min-w-0 flex-col gap-1 border-0 p-0">
        <legend className={`${s.dtLbl} mb-2 p-0`}>{t("what")}</legend>
        {choices.map((item) => {
          const on = picked === item.id;
          return (
            <label
              key={item.id}
              className={`flex cursor-pointer items-center gap-3.5 rounded-2xl p-2 transition-colors ${on ? "bg-[rgba(244,114,182,.12)]" : "hover:bg-white/[0.04]"}`}
            >
              <Art item={item} width={40} height={56} radius={9} />
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <b dir="auto" className="truncate text-[15px] rtl:text-right">{item.title}</b>
                <span className="flex items-center gap-1.5 truncate text-[12.5px] text-[#a39da7]">
                  <Ic size={13}>{SOURCE_ICON[item.source_type]}</Ic>
                  {sourceLine(item)}
                </span>
              </span>
              <input type="radio" name="mn-title" className="sr-only" checked={on} onChange={() => setPicked(item.id)} />
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${on ? "bg-[#f472b6] text-[#1a0d14]" : "shadow-[inset_0_0_0_1.5px_rgba(255,255,255,.2)]"}`}
                aria-hidden="true"
              >
                {on ? <Ic size={14}>{CHECK}</Ic> : null}
              </span>
            </label>
          );
        })}
        {picked === "typed" ? (
          <div ref={typedRef} onBlur={foldTyped} className="mt-1 flex flex-col gap-2 rounded-2xl bg-[rgba(244,114,182,.08)] p-2.5">
            <input
              className={s.dtInput}
              autoFocus={!night || Boolean(night.item)}
              maxLength={200}
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              placeholder={t("typedPlaceholder")}
              aria-label={t("somethingElse")}
              dir="auto"
            />
            <input
              className={s.dtInput}
              // Plain text: "youtu.be/…" without https:// is fine here (toLink fills it in).
              inputMode="url"
              autoComplete="off"
              maxLength={2048}
              value={link}
              onChange={(e) => setLink(e.target.value)}
              placeholder={t("linkPlaceholder")}
              aria-label={t("linkPlaceholder")}
              dir="ltr"
            />
          </div>
        ) : (
          <button
            type="button"
            className="flex items-center gap-3.5 rounded-2xl p-2 text-start text-[14px] font-semibold text-[#f9a8d4] hover:bg-white/[0.04]"
            onClick={openTyped}
          >
            <span className="flex h-[56px] w-10 shrink-0 items-center justify-center rounded-[9px] bg-white/[0.05]">
              <Ic size={18}>{PLUS}</Ic>
            </span>
            {t("somethingElse")}
          </button>
        )}
      </fieldset>

      <div className="flex flex-col gap-3">
        <span className={s.dtLbl}>{t("when")}</span>
        <div className="flex gap-2 max-sm:-mx-5 max-sm:overflow-x-auto max-sm:px-5 sm:flex-wrap">
          {days.map((d, i) => (
            <button
              key={d}
              type="button"
              className={s.dtChip}
              aria-pressed={!otherDay && day === d}
              disabled={i === 0 && tonightOver}
              onClick={() => {
                setOtherDay(false);
                setDay(d);
              }}
            >
              {dayLabel(d, i)}
            </button>
          ))}
          <button
            type="button"
            className={`${s.dtChip} ${otherDay ? "" : s.dtChipBack}`}
            aria-pressed={otherDay}
            onClick={() => setOtherDay(true)}
          >
            <Ic size={16}>{CAL}</Ic>
            {otherDay ? fmt(locale, { weekday: "short", month: "short", day: "numeric" }, atLocal(day, 12 * 60)) : t("otherDay")}
          </button>
        </div>
        {otherDay ? (
          <input
            type="date"
            className={`${s.dtInput} [color-scheme:dark]`}
            min={tonightOver ? days[1] : today}
            max={maxDay}
            value={day}
            aria-label={t("otherDay")}
            onChange={(e) => e.target.value && setDay(e.target.value)}
          />
        ) : null}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <label className={`${s.dtSel} w-[150px]`}>
            <span className="sr-only">{t("time")}</span>
            <select value={minutes} onChange={(e) => setMinutes(Number(e.target.value))}>
              {timeOptions.map((m) => (
                <option key={m} value={m}>
                  {timeIn(locale, atLocal(day, m))}
                </option>
              ))}
            </select>
            <Ic size={16}>{CHEV}</Ic>
          </label>
          {mine !== theirs ? (
            <span className="flex min-w-0 items-center gap-2 text-[14px] text-[#cfc8d4]">
              <OurSpaceAvatar name={partner.name} photoUrl={partner.photo_thumb_url} size={24} />
              <span>{t("theirTime", { when: theirWhen, name: firstName(partner.name) })}</span>
            </span>
          ) : null}
        </div>
      </div>

      <button type="submit" className={`${s.dtCream} w-full`} disabled={blocked}>
        {saving ? <span className={s.spinner} /> : <Ic size={18}>{TICKET}</Ic>}
        {night ? t("save") : t("planIt")}
      </button>
    </form>
  );
}

/** Window B: a tap on the planned ticket. */
function NightView({
  night,
  me,
  partner,
  phone,
  onChange,
  onRoom,
}: {
  night: MovieNight;
  me: OurSpaceMember;
  partner: OurSpaceMember;
  phone: boolean;
  onChange: (view: MovieNightView | null) => void;
  onRoom: () => void;
}) {
  const t = useTranslations("ourSpace.movieNight");
  const tEx = useTranslations("ourSpace.examples");
  const locale = useLocale();
  const sourceLine = useSourceLine(me, partner);
  const who = night.created_by === me.id ? t("byYou") : t("byName", { name: firstName(partner.name) });
  return (
    <div className={`${s.dtWin} ${sheetCls(phone)} gap-5 px-7 pb-6 pt-[26px] max-sm:!gap-4 max-sm:!px-5 max-sm:!pb-7 max-sm:!pt-2.5`}>
      {phone ? <span className={s.dtGrab} aria-hidden="true" /> : null}
      <div className="flex items-center justify-between gap-3">
        <span className="text-[11px] font-bold tracking-[.2em] text-[#f9a8d4] sm:text-xs sm:tracking-[.32em]">
          {tEx("ticketAdmit").toLocaleUpperCase(locale)}
        </span>
        <button type="button" className={s.dtX} aria-label={t("close")} onClick={() => onChange(null)}>
          <Ic size={18}>{CLOSE}</Ic>
        </button>
      </div>
      <div className="flex flex-col gap-2">
        <h2 dir="auto" className={`${s.serif} m-0 text-[34px] font-bold leading-tight max-sm:!text-[28px]`}>
          {night.title}
        </h2>
        <span className="flex items-center gap-1.5 text-[14px] text-[#a39da7]">
          {night.item ? <Ic size={16}>{SOURCE_ICON[night.item.source_type]}</Ic> : null}
          {night.item ? `${sourceLine(night.item)} · ${who}` : who}
        </span>
      </div>
      <BothTimes at={new Date(night.starts_at)} me={me} partner={partner} />
      <div className="flex flex-wrap items-center gap-2.5 max-sm:grid max-sm:grid-cols-2">
        <button
          type="button"
          className={`${s.dtCream} max-sm:col-span-2`}
          onClick={() => {
            onChange(null);
            onRoom();
          }}
        >
          <Ic size={16}>{PLAY}</Ic>
          {t("openRoom")}
        </button>
        <button type="button" className={`${s.pill} !h-[50px] !px-5 !text-[15px] max-sm:justify-center`} onClick={() => onChange({ kind: "plan" })}>
          <Ic size={16}>{PEN}</Ic>
          {t("changeShort")}
        </button>
        <button type="button" className={`${s.dtDanger} sm:ms-auto`} onClick={() => onChange({ kind: "calloff" })}>
          {t("callOff")}
        </button>
      </div>
    </div>
  );
}

/** Window C: "Call off movie night?". */
function CallOffView({
  night,
  partner,
  phone,
  onChange,
}: {
  night: MovieNight;
  partner: OurSpaceMember;
  phone: boolean;
  onChange: (view: MovieNightView | null) => void;
}) {
  const t = useTranslations("ourSpace.movieNight");
  const tErr = useTranslations("ourSpace.errors");
  const locale = useLocale();
  const [cancel, { isLoading }] = useCancelMovieNightMutation();
  const go = async () => {
    try {
      await cancel().unwrap();
      onChange(null);
    } catch (e) {
      if (ourSpaceErrorType(e) === "NO_MOVIE_NIGHT") onChange(null);
      else showError(tErr("generic"));
    }
  };
  return (
    <div className={`${s.dtWin} ${sheetCls(phone)} gap-4 px-7 pb-6 pt-[26px] max-sm:!px-5 max-sm:!pb-7 max-sm:!pt-2.5`}>
      {phone ? <span className={s.dtGrab} aria-hidden="true" /> : null}
      <h2 className={`${s.serif} m-0 text-2xl font-bold`}>{t("callOffTitle")}</h2>
      <p className="m-0 text-[14px] leading-relaxed text-[#cfc8d4]">
        {t("callOffBody", { title: night.title, day: dayIn(locale, new Date(night.starts_at)), name: firstName(partner.name) })}
      </p>
      <div className="grid grid-cols-2 gap-2.5">
        <button type="button" className={s.dtGhost} onClick={() => onChange({ kind: "night" })} disabled={isLoading}>
          {t("keep")}
        </button>
        <button type="button" className={s.dtRed} onClick={go} disabled={isLoading}>
          {isLoading ? <span className={s.spinner} /> : null}
          {t("callOff")}
        </button>
      </div>
    </div>
  );
}

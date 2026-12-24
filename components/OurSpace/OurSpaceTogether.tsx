"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { ImSpinner2 } from "react-icons/im";
import { LuArrowRight, LuBell, LuChevronDown, LuChevronUp, LuKeyRound, LuMoon, LuPlay, LuPlus } from "react-icons/lu";
import { useLocale, useTranslations } from "@/i18n/I18nProvider";
import { useJoinRoom } from "@/hooks";
import { Input, Modal } from "@/components/UI";
import { useDropdownDismiss } from "@/components/UI/useDropdownDismiss";
import { ACTION_THEMES, useWatchSourceActions } from "@/components/Onboard/SourceSelection";
import { ROOM_CODE_LENGTH } from "@/utils/validation";
import {
  type OurSpaceLive,
  type OurSpaceMember,
  type OurSpaceMemory,
  type OurSpaceStreak,
  type TogetherSource,
} from "@/lib/store/api/ourSpaceApi";
import OurSpaceAvatar from "./OurSpaceAvatar";
import { AddedTag, memoryDay, memoryPicture } from "./OurSpaceAddMemory";
import MemoryView from "./OurSpaceMemoryView";
import { QuestionPaper, useQuestionText } from "./OurSpaceQuestion";
import { firstName } from "./format";
import s from "./ourSpace.module.css";
import { trackOurSpace } from "@/lib/analytics";

export const FLAME_PATH =
  "M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-2.6 1.3-4.4 2.6-5.6.2 2.2 1.2 3.4 2.4 3.6C10.6 8.4 10 5.2 12 2z";

/** True below Tailwind's `sm` (640 px): menus become sheets and the bell its own screen. The phone tabs go up to 760. */
export function usePhone(maxWidth = 639): boolean {
  const [phone, setPhone] = useState(false);
  useEffect(() => {
    const query = window.matchMedia(`(max-width: ${maxWidth}px)`);
    const update = () => setPhone(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, [maxWidth]);
  return phone;
}

/** The current time, refreshed every `everyMs` so countdowns move. */
export function useTicker(everyMs = 30_000): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), everyMs);
    return () => window.clearInterval(id);
  }, [everyMs]);
  return now;
}

function unit(locale: string, value: number, u: "hour" | "minute", display: "long" | "short" | "narrow") {
  return new Intl.NumberFormat(locale, { style: "unit", unit: u, unitDisplay: display }).format(value);
}

/** "12 min" in the page's language. */
export function minutesText(locale: string, seconds: number): string {
  return unit(locale, Math.max(1, Math.round(seconds / 60)), "minute", "short");
}

/** "7h 48m" (narrow units, so every language stays short). */
export function hoursMinutesText(locale: string, seconds: number): string {
  const total = Math.max(0, Math.round(seconds / 60));
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h === 0) return unit(locale, m, "minute", "narrow");
  if (m === 0) return unit(locale, h, "hour", "narrow");
  return `${unit(locale, h, "hour", "narrow")} ${unit(locale, m, "minute", "narrow")}`;
}

/** "61 hours" (whole hours, long units). */
export function hoursText(locale: string, seconds: number): string {
  return unit(locale, Math.floor(seconds / 3600), "hour", "long");
}

/** "file share", "YouTube", … for a source, in the page's language. */
export function useSourceLabel() {
  const t = useTranslations("ourSpace.together");
  return (source: TogetherSource | null | undefined): string | null => {
    switch (source) {
      case "file":
        return t("sourceFile");
      case "screen":
        return t("sourceScreen");
      case "youtube":
        return t("sourceYoutube");
      case "url":
        return t("sourceUrl");
      case "game":
        return t("sourceGame");
      default:
        return null;
    }
  };
}

// ── Watch together ▾ ─────────────────────────────────────────────────────────

// The menu's choices, named like a title's source in the events.
const MENU_SOURCE: Record<string, string> = { screenShare: "screen", fileShare: "file", addUrl: "url", youtube: "youtube" };

/** The same four choices as Home, as a menu under the button (desktop) or a sheet (phone). */
export function SourcePicker({ open, onClose, anchorRef, sheet = false }: {
  open: boolean;
  onClose: () => void;
  anchorRef: React.RefObject<HTMLElement | null>;
  /** Always the sheet: the phone tabs also show on widths where the menu would be used. */
  sheet?: boolean;
}) {
  const tHome = useTranslations("home");
  const t = useTranslations("ourSpace.together");
  const actions = useWatchSourceActions();
  const narrow = usePhone();
  const phone = sheet || narrow;
  const menuRef = useRef<HTMLDivElement>(null);

  useDropdownDismiss({ isOpen: open && !phone, onClose, refs: [anchorRef, menuRef], closeOnEscape: true });

  useEffect(() => {
    if (!open || !phone) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, phone, onClose]);

  useEffect(() => {
    if (open) menuRef.current?.querySelector<HTMLButtonElement>("button")?.focus();
  }, [open, phone]);

  if (!open) return null;

  const items = actions.map(({ key, Icon, onClick }) => (
    <button
      key={key}
      type="button"
      role="menuitem"
      className={`${s.menuItem} ${phone ? "!h-[62px] !text-[16px]" : ""}`}
      onClick={() => {
        onClose();
        trackOurSpace("our_space_watch_started", { via: "menu", source: MENU_SOURCE[key] });
        onClick();
      }}
    >
      <span
        className={`${s.menuChip} ${phone ? "!h-10 !w-10" : ""}`}
        style={{ background: ACTION_THEMES[key].gradient }}
        aria-hidden="true"
      >
        <Icon size={phone ? 20 : 18} />
      </span>
      {tHome(key)}
    </button>
  ));

  if (phone) {
    return createPortal(
      <div className="fixed inset-0 z-[9990]" onClick={onClose}>
        <div className="absolute inset-0 bg-[rgba(4,3,6,.62)]" aria-hidden="true" />
        <div
          ref={menuRef}
          role="menu"
          aria-label={t("watchTogether")}
          className={s.sheet}
          onClick={(e) => e.stopPropagation()}
        >
          <span aria-hidden="true" className="mb-2.5 h-[5px] w-10 self-center rounded-[3px] bg-white/[0.18]" />
          {items}
        </div>
      </div>,
      document.body
    );
  }

  return (
    <div
      ref={menuRef}
      role="menu"
      aria-label={t("watchTogether")}
      className={`${s.popover} absolute start-1/2 top-[calc(100%+10px)] z-30 w-[300px] -translate-x-1/2 rtl:translate-x-1/2`}
    >
      {items}
    </div>
  );
}

/** "or join with a code": the same field and checks as Home's join card, in a small window. */
function JoinCodeDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const tHome = useTranslations("home");
  const t = useTranslations("ourSpace.together");
  const { roomId, isJoining, joinError, isJoinDisabled, inputRef, handleRoomIdChange, handleJoinRoom, handleKeyDown } =
    useJoinRoom();

  useEffect(() => {
    if (open) requestAnimationFrame(() => inputRef.current?.focus());
  }, [open, inputRef]);

  return (
    <Modal open={open} onClose={onClose} panelClassName="max-w-[400px]">
      <div className={`${s.window} !gap-4`}>
        <b className="text-xl">{t("joinTitle")}</b>
        <div className="flex gap-2">
          <Input
            ref={inputRef}
            variant="raw"
            type="text"
            placeholder={tHome("roomIdPlaceholder")}
            value={roomId}
            onChange={handleRoomIdChange}
            onKeyDown={handleKeyDown}
            disabled={isJoining}
            maxLength={ROOM_CODE_LENGTH}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="characters"
            spellCheck={false}
            aria-invalid={joinError ? true : undefined}
            className={s.input}
          />
          <button
            type="button"
            onClick={handleJoinRoom}
            disabled={isJoinDisabled || isJoining}
            aria-label={tHome("join")}
            className={`${s.cta} !h-12 !w-12 !px-0 disabled:!opacity-50`}
          >
            {isJoining ? <ImSpinner2 className="animate-spin" size={16} /> : <LuArrowRight size={18} className="rtl:rotate-180" />}
          </button>
        </div>
        {joinError ? <span className="text-[13px] text-rose-300">{joinError}</span> : null}
      </div>
    </Modal>
  );
}

/** Where the live bar's room goes. Rooms open by their code, like "Join with a code". */
export const roomPath = (roomId: string) => `/room/${encodeURIComponent(roomId)}`;

/**
 * The button under the two photos, in its four states:
 * 1. nobody in a room → "Watch together ▾" (the picker) and "or join with a code";
 * 2. your person in a room → "● LIVE · Maya is watching · Join";
 * 3. only you in a room → "Back to your room";
 * 4. both in the same room → "● LIVE · You're together · Back to the room".
 */
export function LiveControl({ live, me, partner, todaySeconds, pickerOpen, onPickerChange }: {
  live: OurSpaceLive;
  me: OurSpaceMember;
  partner: OurSpaceMember;
  todaySeconds: number;
  pickerOpen: boolean;
  onPickerChange: (open: boolean) => void;
}) {
  const t = useTranslations("ourSpace.together");
  const locale = useLocale();
  const router = useRouter();
  const sourceLabel = useSourceLabel();
  const now = useTicker(20_000);
  const anchorRef = useRef<HTMLDivElement>(null);
  const [joinOpen, setJoinOpen] = useState(false);
  const name = firstName(partner.name);
  const avatar = "max-sm:!h-[34px] max-sm:!w-[34px]";

  if (live.together && live.me) {
    return (
      <div className={`${s.livebar} ${s.livebarStack}`} role="status">
        <span className="flex shrink-0">
          <OurSpaceAvatar name={partner.name} photoUrl={partner.photo_thumb_url || partner.photo_url} size={40} className={`${avatar} shadow-[0_0_0_2px_#1a0d16]`} />
          <OurSpaceAvatar name={me.name} photoUrl={me.photo_thumb_url || me.photo_url} size={40} className={`${avatar} -ms-3 shadow-[0_0_0_2px_#1a0d16]`} />
        </span>
        <span className={s.livetag}>
          <span className={`${s.liveDot} h-[7px] w-[7px] !bg-white`} aria-hidden="true" />
          {t("live")}
        </span>
        <span className="flex min-w-0 flex-col text-start max-sm:flex-1">
          <b className="whitespace-nowrap text-[15px]">{t("together")}</b>
          {todaySeconds > 0 ? (
            <span className="whitespace-nowrap text-[12px] text-[#f1d7e3]">{t("todayTogether", { time: minutesText(locale, todaySeconds) })}</span>
          ) : null}
        </span>
        <button type="button" className={`${s.wbtn} max-sm:w-full max-sm:justify-center`} onClick={() => router.push(roomPath(live.me!.room_id))}>
          {t("backToTheRoom")}
        </button>
      </div>
    );
  }

  if (live.partner) {
    const what = live.partner.title || sourceLabel(live.partner.source_type);
    const since = Math.max(0, (now.getTime() - new Date(live.partner.since).getTime()) / 1000);
    return (
      <div className={`${s.livebar} max-sm:!gap-2.5`} role="status">
        <OurSpaceAvatar name={partner.name} photoUrl={partner.photo_thumb_url || partner.photo_url} size={40} className={`${avatar} shrink-0`} />
        <span className={s.livetag}>
          <span className={`${s.liveDot} h-[7px] w-[7px] !bg-white`} aria-hidden="true" />
          {t("live")}
        </span>
        <span className="flex min-w-0 flex-col text-start">
          <b className="truncate text-[14px] sm:text-[15px]">
            {live.partner.source_type === "game" ? t("isPlaying", { name }) : t("isWatching", { name })}
          </b>
          {/* The title gives way, the minutes always show. */}
          <span className="flex min-w-0 max-w-[150px] text-[12px] text-[#f1d7e3] sm:max-w-[240px]">
            {what ? <span dir="auto" className="min-w-0 truncate">{what}</span> : null}
            <span className="shrink-0 whitespace-pre">{what ? " · " : ""}{minutesText(locale, since)}</span>
          </span>
        </span>
        <button type="button" className={`${s.wbtn} max-sm:!px-4`} onClick={() => {
          trackOurSpace("our_space_partner_joined", { via: "live" });
          router.push(roomPath(live.partner!.room_id));
        }}>
          {t("join")}
        </button>
      </div>
    );
  }

  if (live.me) {
    return (
      <>
        <button type="button" className={`${s.cta} sm:!h-14 sm:!px-[30px] sm:!text-[17px]`} onClick={() => router.push(roomPath(live.me!.room_id))}>
          <LuPlay size={16} className="fill-current" aria-hidden="true" />
          {t("backToYourRoom")}
        </button>
        <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#f1ebf3] [text-shadow:0_1px_8px_rgba(0,0,0,.6)] sm:text-[14px]">
          <LuBell size={14} aria-hidden="true" />
          {t("gotPing", { name })}
        </span>
      </>
    );
  }

  return (
    <>
      <div ref={anchorRef} className="relative">
        <button
          type="button"
          className={`${s.cta} sm:!h-14 sm:!px-[30px] sm:!text-[17px]`}
          aria-haspopup="menu"
          aria-expanded={pickerOpen}
          onClick={() => onPickerChange(!pickerOpen)}
          style={pickerOpen ? { boxShadow: "0 0 0 4px rgba(244,114,182,.35), 0 10px 34px rgba(219,39,119,.45)" } : undefined}
        >
          <LuPlay size={16} className="fill-current" aria-hidden="true" />
          {t("watchTogether")}
          {pickerOpen ? <LuChevronUp size={16} className="opacity-85" aria-hidden="true" /> : <LuChevronDown size={16} className="opacity-85" aria-hidden="true" />}
        </button>
        <SourcePicker open={pickerOpen} onClose={() => onPickerChange(false)} anchorRef={anchorRef} />
      </div>
      <button type="button" className={`${s.link} inline-flex items-center gap-1.5 max-sm:!text-[13px]`} onClick={() => setJoinOpen(true)}>
        <LuKeyRound size={15} aria-hidden="true" />
        {t("joinWithCode")}
      </button>
      <JoinCodeDialog open={joinOpen} onClose={() => setJoinOpen(false)} />
    </>
  );
}

// ── Streak ───────────────────────────────────────────────────────────────────

function Flame({ size, fill }: { size: number; fill: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path fill={fill} d={FLAME_PATH} />
    </svg>
  );
}

/** The streak: days in a row, this week as seven flames, and what today still needs. */
export function StreakCard({ streak }: { streak: OurSpaceStreak }) {
  const t = useTranslations("ourSpace.together");
  const locale = useLocale();
  // "1 day" vs "5 days": the form follows the language's own plural rules (Arabic has six).
  const countLabel = t(`streakCount.${new Intl.PluralRules(locale).select(streak.current)}`);
  const now = useTicker(30_000);
  const todayIndex = streak.week.findIndex((d) => d.day === streak.today);
  // The orange line runs to today while the streak lives, otherwise to the last lit day.
  const lastLit = streak.week.reduce((last, d, i) => (d.done ? i : last), -1);
  const reach = streak.current > 0 && todayIndex >= 0 ? Math.max(todayIndex, lastLit) : lastLit;
  const left = Math.max(0, (new Date(streak.ends_at).getTime() - now.getTime()) / 1000);

  let line: string;
  if (streak.today_done) line = t("streakDone");
  else if (streak.current > 0) line = t("streakMakeIt", { count: streak.current + 1 });
  else line = t("streakStart");

  const weekdayLetter = (day: string) =>
    new Intl.DateTimeFormat(locale, { weekday: "narrow", timeZone: "UTC" }).format(new Date(`${day}T12:00:00Z`));

  const week = (
    <div className="relative flex justify-between">
      <span className="absolute inset-x-[18px] top-[17px] h-[3px] rounded-sm bg-white/[0.08] lg:inset-x-[22px] lg:top-[21px]" aria-hidden="true" />
      {reach > 0 ? (
        <span
          className="absolute start-[18px] top-[17px] h-[3px] rounded-sm bg-gradient-to-r from-amber-400 to-orange-500 lg:start-[22px] lg:top-[21px] rtl:bg-gradient-to-l"
          style={{ width: `calc((100% - var(--os-dot)) * ${reach} / 6)` }}
          aria-hidden="true"
        />
      ) : null}
      {streak.week.map((d, i) => {
        const isToday = i === todayIndex;
        return (
          <span key={d.day} className="relative z-[1] flex w-9 flex-col items-center gap-[5px] sm:gap-1.5 lg:w-11">
            {d.done ? (
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-b from-amber-400 to-orange-500 shadow-[0_4px_14px_rgba(249,115,22,.4)] lg:h-11 lg:w-11">
                <Flame size={20} fill="#fff7ed" />
              </span>
            ) : isToday ? (
              <span className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-dashed border-amber-400 bg-amber-400/[0.08] lg:h-11 lg:w-11">
                <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                  <path d={FLAME_PATH} fill="none" stroke="#fbbf24" strokeWidth="1.6" />
                </svg>
              </span>
            ) : (
              <span className="h-9 w-9 rounded-full bg-white/[0.06] lg:h-11 lg:w-11" />
            )}
            <span className={`whitespace-nowrap text-[10px] sm:text-[12px] ${isToday ? "font-bold text-amber-400" : "text-[#a39da7]"}`}>
              {isToday ? t("today") : weekdayLetter(d.day)}
            </span>
          </span>
        );
      })}
    </div>
  );

  const endsTag =
    streak.current > 0 && !streak.today_done ? (
      <span className={`${s.tag} bg-indigo-200/10 text-indigo-200`}>
        <LuMoon size={14} aria-hidden="true" />
        {t("endsIn", { time: hoursMinutesText(locale, left) })}
      </span>
    ) : null;

  return (
    <section
      aria-label={`${streak.current} ${countLabel}`}
      className={`${s.card} flex flex-col gap-3.5 p-[18px] [--os-dot:36px] sm:flex-row sm:items-center sm:gap-6 sm:px-[26px] sm:py-6 lg:[--os-dot:44px]`}
      style={{ background: "radial-gradient(circle at 10% 30%, rgba(249,115,22,.25), rgba(249,115,22,0) 50%), #120f16" }}
    >
      <svg width="0" height="0" className="absolute" aria-hidden="true">
        <defs>
          <linearGradient id="os-flame-live" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fde047" />
            <stop offset="1" stopColor="#f97316" />
          </linearGradient>
        </defs>
      </svg>
      {/* Phone: flame, number and today's line in one row */}
      <div className="flex items-center gap-3 sm:hidden">
        <span className="flex h-[54px] w-[54px] shrink-0 items-center justify-center rounded-full" style={{ background: "radial-gradient(circle, rgba(251,191,36,.3), rgba(251,191,36,0) 70%)" }}>
          <Flame size={30} fill="url(#os-flame-live)" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline gap-1.5">
            <span className={`${s.serif} text-[34px] font-bold leading-none`}>{streak.current}</span>
            <span className="text-[14px] font-semibold">{countLabel}</span>
          </div>
          <div className="mt-0.5 text-[13px] text-[#d6cfda]">{line}</div>
        </div>
      </div>
      {/* Desktop: the round badge */}
      <div
        className="hidden h-[112px] w-[112px] shrink-0 flex-col items-center justify-center rounded-full sm:flex"
        style={{ background: "radial-gradient(circle, rgba(251,191,36,.28), rgba(251,191,36,0) 70%)" }}
      >
        <Flame size={40} fill="url(#os-flame-live)" />
        <span className={`${s.serif} text-[40px] font-bold leading-[.95]`}>{streak.current}</span>
        <span className="whitespace-nowrap text-[12px] text-[#d6cfda]">{countLabel}</span>
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-3.5">
        {week}
        <div className="hidden items-center justify-between gap-3 sm:flex">
          <span className="text-[16px] font-semibold">{line}</span>
          {endsTag}
        </div>
        {endsTag ? <div className="sm:hidden">{endsTag}</div> : null}
      </div>
    </section>
  );
}

// ── Memories ─────────────────────────────────────────────────────────────────

/** "Theo added a memory" opens it: the row scrolls to it and it glows for a moment. */
export type MemoryFocus = { id: string; n: number };

export function MemoriesRow({
  memories,
  totalSeconds,
  meId,
  partnerName,
  fresh,
  focus,
  onAdd,
  onSeeAll,
  photos,
}: {
  memories: OurSpaceMemory[];
  totalSeconds: number;
  meId: string;
  partnerName: string;
  /** Faces for a question memory's answers. */
  photos?: { me: string | null; partner: string | null; myName: string };
  /** The memory just added (it may be older than the eight shown, so it is put first). */
  fresh: OurSpaceMemory | null;
  focus: MemoryFocus | null;
  onAdd: () => void;
  /** "See all": every memory, in a window like Up next's. */
  onSeeAll: () => void;
}) {
  const t = useTranslations("ourSpace.together");
  const tEx = useTranslations("ourSpace.examples");
  const tMem = useTranslations("ourSpace.memories");
  const locale = useLocale();
  const [editing, setEditing] = useState<OurSpaceMemory | null>(null);
  const [focusGlow, setFocusGlow] = useState<string | null>(null);
  const sectionRef = useRef<HTMLElement>(null);

  const shown = fresh && !memories.some((m) => m.id === fresh.id) ? [fresh, ...memories] : memories;
  const glowing = fresh?.id ?? focusGlow;

  // A new memory or a bell note: bring it into view.
  useEffect(() => {
    const id = fresh?.id ?? null;
    if (!id) return;
    const el = sectionRef.current?.querySelector<HTMLElement>(`[data-memory="${id}"]`);
    sectionRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    el?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
  }, [fresh?.id]);
  useEffect(() => {
    if (!focus) return;
    sectionRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    const el = sectionRef.current?.querySelector<HTMLElement>(`[data-memory="${focus.id}"]`);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
    setFocusGlow(focus.id);
    const timer = window.setTimeout(() => setFocusGlow(null), 4000);
    return () => window.clearTimeout(timer);
  }, [focus]);

  if (shown.length === 0) return null;

  const hours = totalSeconds >= 3600
    ? unit(locale, Math.floor(totalSeconds / 3600), "hour", "long")
    : unit(locale, Math.max(1, Math.round(totalSeconds / 60)), "minute", "long");
  const tilts = ["-rotate-3", "rotate-2", "-rotate-[1.5deg]", "rotate-3"];

  return (
    <section ref={sectionRef} className="flex flex-col gap-3.5" aria-label={tEx("memoriesTitle")}>
      <div className="flex items-center justify-between gap-3">
        <h2 className={`${s.h2} m-0 max-sm:!text-[20px]`}>
          {tEx("memoriesTitle")}
          {totalSeconds > 0 ? (
            <span className="font-parkinsans text-[12px] font-normal text-[#a39da7] sm:text-[14px]"> · {t("hoursTogether", { time: hours })}</span>
          ) : null}
        </h2>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            className={`${s.pill} !bg-transparent !px-1.5 !text-[#f6f4f2] !shadow-none max-sm:!h-9 max-sm:!text-[13px]`}
            onClick={onSeeAll}
          >
            {tMem("seeAll")}
          </button>
          <button type="button" aria-label={tMem("addMemory")} className={`${s.pill} shrink-0 max-sm:!px-2.5`} onClick={onAdd}>
            <LuPlus size={15} aria-hidden="true" />
            <span className="max-sm:hidden">{tEx("add")}</span>
          </button>
        </div>
      </div>
      <div className={`${s.scrollRow} ${s.rowFade} items-start gap-5 px-2 pb-4 pt-4 sm:gap-7`}>
        {shown.map((m, i) => (
          <MemoryPolaroid
            key={m.id}
            memory={m}
            meId={meId}
            partnerName={partnerName}
            glow={glowing === m.id}
            look="row"
            className={tilts[i % tilts.length]}
            onOpen={() => setEditing(m)}
          />
        ))}
        <button
          type="button"
          className={`${s.polaroid} ${s.polaroidGhost} -rotate-2 !w-[140px] cursor-pointer !p-2 !pb-0 sm:!w-[200px] sm:!p-2.5 sm:!pb-0`}
          onClick={onAdd}
        >
          <span className="flex h-[110px] flex-col items-center justify-center gap-2.5 rounded-sm bg-pink-400/[0.06] sm:h-[150px]">
            <span className={s.plusCircle}>
              <LuPlus size={22} />
            </span>
            <b className="px-1 text-center text-[13px] sm:text-[14px]">{tMem("addMemory")}</b>
          </span>
          <span className="h-[40px] sm:h-[46px]" />
        </button>
      </div>
      <MemoryView
        // The newest copy, so a rename by the partner shows in the open memory too.
        memory={editing ? shown.find((m) => m.id === editing.id) ?? editing : null}
        meId={meId}
        partnerName={partnerName}
        photos={photos}
        onClose={() => setEditing(null)}
      />
    </section>
  );
}

/** Sizes of a memory polaroid: in the row on Our space, and in the See all window's grid. */
const POLAROID_LOOK = {
  row: {
    frame: "!w-[140px] !p-2 !pb-0 sm:!w-[200px] sm:!p-2.5 sm:!pb-0",
    picture: "h-[110px] sm:h-[150px]",
    caption: "px-0.5 pb-2.5 pt-1.5 sm:px-1 sm:pb-3 sm:pt-2",
    main: "text-[20px] sm:text-2xl",
  },
  grid: {
    frame: "!w-auto min-w-0 !p-2.5 !pb-0",
    picture: "h-[112px] sm:h-[128px]",
    caption: "px-1 pb-3 pt-2",
    main: "text-[20px] sm:text-[22px]",
  },
} as const;

/** One memory as a polaroid: its picture (or the question on paper), a hand-written name and a small line. */
export function MemoryPolaroid({
  memory: m,
  meId,
  partnerName,
  glow,
  look,
  className = "",
  style,
  onOpen,
}: {
  memory: OurSpaceMemory;
  meId: string;
  partnerName: string;
  /** Just added or opened from the bell: a pink glow and sparkles. */
  glow: boolean;
  look: keyof typeof POLAROID_LOOK;
  /** The tilt. */
  className?: string;
  style?: CSSProperties;
  onOpen: () => void;
}) {
  const t = useTranslations("ourSpace.together");
  const tMem = useTranslations("ourSpace.memories");
  const tQ = useTranslations("ourSpace.question");
  const locale = useLocale();
  const sourceLabel = useSourceLabel();
  const questionText = useQuestionText();
  const size = POLAROID_LOOK[look];
  const partner = firstName(partnerName);
  const date = memoryDay(m.happened_on, locale);
  const frame = `${s.polaroid} ${className} ${glow ? s.amGlow : ""} ${size.frame} cursor-pointer text-start`;
  const sparkles = glow ? (
    <>
      <span className={s.amSpark} style={{ insetInlineStart: -12, top: -8 }} aria-hidden="true">✦</span>
      <span className={s.amSpark} style={{ insetInlineEnd: -10, top: 30, fontSize: 13 }} aria-hidden="true">✦</span>
      <span className={s.amSpark} style={{ insetInlineStart: 40, top: -14, fontSize: 12 }} aria-hidden="true">✦</span>
    </>
  ) : null;

  if (m.kind === "question" && m.question) {
    const text = questionText(m.question.text, m.question.suggestion_key);
    const asker = m.question.asked_by === meId ? tQ("youAsked") : tQ("theyAsked", { name: partner });
    return (
      <button type="button" data-memory={m.id} className={frame} style={style} onClick={onOpen} aria-label={`${tQ("title")} · ${text} · ${date}`}>
        {sparkles}
        <QuestionPaper text={text} className={size.picture} />
        <span className={`block ${size.caption}`}>
          <span className={`${s.hand} block truncate leading-none ${size.main}`}>{tQ("title")}</span>
          <span className="block truncate text-[10px] text-[#7a6f80] sm:text-[11px]">
            {date} · {asker}
          </span>
        </span>
      </button>
    );
  }

  const kindLabel = m.kind === "game_night" ? t("gameNight") : t("filmNight");
  const added = Boolean(m.created_by);
  const mine = m.created_by === meId;
  const named = m.title || m.auto_title;
  const main = named || sourceLabel(m.source_type) || kindLabel;
  const detail = added
    ? mine
      ? tMem("addedByYouLine")
      : tMem("addedByThemLine", { name: partner })
    : named
      ? sourceLabel(m.source_type) || kindLabel
      : m.seconds
        ? hoursMinutesText(locale, m.seconds)
        : kindLabel;
  return (
    <button
      type="button"
      data-memory={m.id}
      className={frame}
      style={style}
      onClick={onOpen}
      aria-label={`${main} · ${date}${m.title ? "" : ` · ${t("addName")}`}`}
    >
      {sparkles}
      <span className={`relative block bg-[#2a1424] bg-cover bg-center ${size.picture}`} style={{ backgroundImage: `url(${memoryPicture(m)})` }}>
        {added ? (
          <AddedTag label={mine ? tMem("addedByYou") : tMem("addedByThem", { name: partner })} />
        ) : m.title ? null : (
          <span className="absolute inset-0 flex items-center justify-center bg-black/35 text-[13px] font-bold text-white sm:text-sm">{t("addName")}</span>
        )}
      </span>
      <span className={`block ${size.caption}`}>
        <span dir="auto" className={`${s.hand} block truncate leading-none ${size.main}`}>{main}</span>
        <span className="block truncate text-[10px] text-[#7a6f80] sm:text-[11px]">
          {date} · {detail}
        </span>
      </span>
    </button>
  );
}

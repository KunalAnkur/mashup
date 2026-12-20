"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { LuArrowLeft, LuBell } from "react-icons/lu";
import { useLocale, useTranslations } from "@/i18n/I18nProvider";
import { useDropdownDismiss } from "@/components/UI/useDropdownDismiss";
import {
  useLazyGetNotificationsQuery,
  useMarkNotificationsReadMutation,
  type OurSpaceLive,
  type OurSpaceMember,
  type ImportantDateKind,
  type OurSpaceNotification,
} from "@/lib/store/api/ourSpaceApi";
import { ourSpaceArt } from "@/constants/assets";
import OurSpaceAvatar from "./OurSpaceAvatar";
import { HEART_PATH } from "./OurSpaceHero";
import { FLAME_PATH, usePhone, useSourceLabel } from "./OurSpaceTogether";
import { bandOf, emojiOf, useDateWords } from "./OurSpaceDates";
import { useQuestionText } from "./OurSpaceQuestion";
import { firstName, shortDay } from "./format";
import s from "./ourSpace.module.css";
import { trackOurSpace } from "@/lib/analytics";

const KNOWN = new Set([
  "link_accepted",
  "partner_unlinked",
  "partner_watching",
  "streak_at_risk",
  "partner_added_title",
  "partner_added_date",
  "date_soon",
  "partner_added_memory",
  "partner_planned_movie_night",
  "partner_changed_movie_night",
  "partner_cancelled_movie_night",
  "movie_night_soon",
  "partner_asked_question",
  "partner_answered_question",
]);

/** "now", "8:00 PM", "yesterday", "Dec 12", in the page's language. */
function when(created: string, locale: string, now: Date): string {
  const at = new Date(created);
  const seconds = (now.getTime() - at.getTime()) / 1000;
  if (seconds < 90) return new Intl.RelativeTimeFormat(locale, { numeric: "auto" }).format(0, "second");
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (at >= startOfToday) return new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit" }).format(at);
  if (at >= new Date(startOfToday.getTime() - 86_400_000)) {
    return new Intl.RelativeTimeFormat(locale, { numeric: "auto" }).format(-1, "day");
  }
  return shortDay(at, locale);
}

/**
 * The bell on Our space: a red dot while something is new, a panel under it on desktop and a
 * screen of its own on phone. Opening it marks what it shows as read.
 */
export default function OurSpaceBell({
  unread,
  partner,
  live,
  onWatch,
  onOpenTitle,
  onOpenDate,
  onOpenMemory,
  onOpenMovieNight,
  onOpenQuestion,
}: {
  unread: number;
  partner: OurSpaceMember;
  live: OurSpaceLive;
  /** "Your streak ends tonight" opens the Watch together picker. */
  onWatch: () => void;
  /** "Maya added … to your list" opens the list with that title marked. */
  onOpenTitle: (itemId: string) => void;
  /** A date note scrolls to "Coming up for us" with that page ringed. */
  onOpenDate: (key: string) => void;
  /** "Theo added a memory" scrolls to it in Memories and makes it glow. */
  onOpenMemory: (id: string) => void;
  /** A movie-night note scrolls to the ticket. */
  onOpenMovieNight: () => void;
  /** A question note scrolls to the question card. */
  onOpenQuestion: () => void;
}) {
  const t = useTranslations("ourSpace.bell");
  const locale = useLocale();
  const router = useRouter();
  const phone = usePhone();
  const sourceLabel = useSourceLabel();
  const dateWords = useDateWords(null, partner);
  const questionText = useQuestionText();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<OurSpaceNotification[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  // What was new when it was opened stays tinted while the panel is open.
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const [fetchPage, { isFetching }] = useLazyGetNotificationsQuery();
  const [markRead] = useMarkNotificationsReadMutation();
  const wrapRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const now = new Date();

  const close = useCallback(() => setOpen(false), []);
  useDropdownDismiss({ isOpen: open && !phone, onClose: close, refs: [wrapRef], closeOnEscape: true });

  const load = useCallback(
    async (from: string | null) => {
      try {
        const page = await fetchPage(from, false).unwrap();
        const shown = page.items.filter((n) => KNOWN.has(n.type));
        setItems((prev) => (from ? [...prev, ...shown] : shown));
        setCursor(page.next_cursor);
        setFailed(false);
        const newIds = shown.filter((n) => !n.read).map((n) => n.id);
        if (newIds.length) {
          setFresh((prev) => new Set([...prev, ...newIds]));
          markRead(newIds).catch(() => undefined);
        }
      } catch {
        setFailed(true);
      } finally {
        setLoaded(true);
      }
    },
    [fetchPage, markRead]
  );

  const toggle = () => {
    if (open) return setOpen(false);
    setFresh(new Set());
    setLoaded(false);
    setOpen(true);
    load(null);
  };

  // More as you scroll. After a failed page it waits for the next opening, so it can't loop.
  useEffect(() => {
    const node = sentinelRef.current;
    if (!open || !cursor || !node || failed) return;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting) && !isFetching) load(cursor);
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [open, cursor, isFetching, failed, load]);

  useEffect(() => {
    if (!open || !phone) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, phone, close]);

  const avatarOf = (n: OurSpaceNotification, size: number) => {
    const isPartner = n.payload?.partner_id === partner.id;
    return (
      <OurSpaceAvatar
        name={n.partner_name || (isPartner ? partner.name : "")}
        photoUrl={isPartner ? partner.photo_thumb_url || partner.photo_url : null}
        size={size}
        className="shrink-0"
      />
    );
  };

  const row = (n: OurSpaceNotification) => {
    const name = firstName(n.partner_name || partner.name);
    const isNew = fresh.has(n.id);
    const cls = `${s.note} ${isNew ? s.noteNew : ""}`;
    const dot = isNew ? <span className="h-2 w-2 shrink-0 rounded-full bg-pink-400" aria-label={t("new")} /> : null;
    // The first part (a title) gives way; the time after it always shows.
    const text = (title: string, sub: string, tail?: string) => (
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <b className="text-[14px] font-bold leading-snug">{title}</b>
        <span className="flex min-w-0 text-[12.5px] text-[#a39da7]">
          {sub ? <span dir="auto" className="min-w-0 truncate">{sub}</span> : null}
          {tail ? <span className="shrink-0 whitespace-pre">{sub ? " · " : ""}{tail}</span> : null}
        </span>
      </span>
    );

    if (n.type === "partner_watching") {
      const roomId = n.payload?.room_id;
      const still = Boolean(roomId && live.partner?.room_id === roomId);
      const what = n.payload?.title || sourceLabel(n.payload?.source_type) || "";
      const playing = n.payload?.source_type === "game";
      const title = still
        ? playing ? t("isPlaying", { name }) : t("isWatching", { name })
        : playing ? t("wasPlaying", { name }) : t("wasWatching", { name });
      return (
        <div key={n.id} className={cls}>
          <span className="relative shrink-0">
            {avatarOf(n, 42)}
            {still ? (
              <span className="absolute -bottom-px -end-px h-[13px] w-[13px] rounded-full bg-rose-500 shadow-[0_0_0_3px_#1a141c]" aria-hidden="true" />
            ) : null}
          </span>
          {text(title, what, when(n.created_at, locale, now))}
          {still ? (
            <button
              type="button"
              className={`${s.smallBtn} !h-[34px] !px-3.5`}
              onClick={() => {
                close();
                trackOurSpace("our_space_partner_joined", { via: "bell" });
                router.push(`/room/${encodeURIComponent(roomId!)}`);
              }}
            >
              {t("join")}
            </button>
          ) : (
            dot
          )}
        </div>
      );
    }

    if (n.type === "streak_at_risk") {
      return (
        <button
          key={n.id}
          type="button"
          className={cls}
          onClick={() => {
            close();
            onWatch();
          }}
        >
          <span className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-full bg-gradient-to-b from-amber-400 to-orange-500 shadow-[0_4px_14px_rgba(249,115,22,.35)]">
            <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="#fff7ed" d={FLAME_PATH} />
            </svg>
          </span>
          {text(t("streakEnds", { count: n.payload?.streak ?? 0 }), t("streakEndsSub"))}
          {dot}
        </button>
      );
    }

    if (n.type.endsWith("movie_night") || n.type === "movie_night_soon") {
      const p = n.payload ?? {};
      const at = p.starts_at ? new Date(p.starts_at) : null;
      const time = at ? new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit" }).format(at) : "";
      const weekday = at ? new Intl.DateTimeFormat(locale, { weekday: "short" }).format(at) : "";
      const soon = n.type === "movie_night_soon";
      const title = soon
        ? t("mnSoon")
        : n.type === "partner_planned_movie_night"
          ? t("mnPlanned", { name })
          : n.type === "partner_changed_movie_night"
            ? t("mnChanged", { name })
            : t("mnCancelled", { name });
      const sub = !at
        ? p.title ?? ""
        : soon
          ? `${p.title ?? ""} · ${at.toDateString() === now.toDateString() ? time : `${weekday} ${time}`}`
          : n.type === "partner_planned_movie_night"
            ? `${p.title ?? ""} · ${weekday} ${time}`
            : n.type === "partner_changed_movie_night"
              ? t("mnNow", { when: `${shortDay(at, locale)} · ${time}` })
              : `${p.title ?? ""} · ${shortDay(at, locale)}`;
      return (
        <button
          key={n.id}
          type="button"
          className={cls}
          onClick={() => {
            close();
            onOpenMovieNight();
          }}
        >
          {soon ? (
            <span
              className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-full bg-gradient-to-b from-pink-400 to-rose-600 text-[19px] shadow-[0_4px_14px_rgba(225,29,72,.35)]"
              aria-hidden="true"
            >
              🎟️
            </span>
          ) : (
            avatarOf(n, 42)
          )}
          {text(title, sub)}
          {dot}
        </button>
      );
    }

    if (n.type === "partner_asked_question" || n.type === "partner_answered_question") {
      const p = n.payload ?? {};
      const asked = n.type === "partner_asked_question";
      const title = asked ? t("qAsked", { name }) : p.both ? t("qAnsweredToo", { name }) : t("qAnswered", { name });
      const sub = asked ? questionText(p.text ?? "", p.suggestion_key) : p.both ? t("qSeeBoth") : t("qAnswerToSee");
      return (
        <button
          key={n.id}
          type="button"
          className={cls}
          onClick={() => {
            close();
            onOpenQuestion();
          }}
        >
          {avatarOf(n, 42)}
          {text(title, sub, when(n.created_at, locale, now))}
          {dot}
        </button>
      );
    }

    if (n.type === "partner_added_title") {
      const itemId = n.payload?.item_id;
      return (
        <button
          key={n.id}
          type="button"
          className={cls}
          onClick={() => {
            close();
            if (itemId) onOpenTitle(itemId);
          }}
        >
          {avatarOf(n, 42)}
          {text(t("addedTitle", { name, title: n.payload?.title ?? "" }), t("tapToOpen"), when(n.created_at, locale, now))}
          {dot}
        </button>
      );
    }

    if (n.type === "partner_added_date" || n.type === "date_soon") {
      const p = n.payload ?? {};
      const item = {
        kind: (p.kind ?? "custom") as ImportantDateKind | "holiday",
        holiday: p.holiday ?? null,
        title: p.title ?? null,
        emoji: p.emoji ?? null,
        owner_id: p.owner_id ?? p.partner_id ?? null,
        years: p.years ?? null,
      } as const;
      const what = dateWords.label(item);
      const on = p.occurs_on ? shortDay(`${p.occurs_on}T12:00:00`, locale) : "";
      const days = p.days ?? 3;
      const plural = new Intl.PluralRules(locale).select(days);
      const added = n.type === "partner_added_date";
      const title = added
        ? t("addedDate", { name })
        : item.kind === "visit"
          ? t(`soonVisit.${plural}`, { count: days })
          : item.kind === "anniversary" && item.years
            ? t(`soonYears.${plural}`, { what, count: days })
            : t(`soonIs.${plural}`, { what, count: days });
      const key = added ? (p.date_id ? `d:${p.date_id}` : null) : p.key ?? null;
      const band = added ? "#7c3aed" : bandOf(item);
      return (
        <button
          key={n.id}
          type="button"
          className={cls}
          onClick={() => {
            close();
            if (key) onOpenDate(key);
          }}
        >
          <span
            className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-full text-[18px]"
            style={{ background: `${band}${added ? "33" : "2e"}` }}
            aria-hidden="true"
          >
            {added ? "📅" : emojiOf(item)}
          </span>
          {text(title, added ? `${emojiOf(item)} ${what}${on ? ` · ${on}` : ""}` : on)}
          {dot}
        </button>
      );
    }

    if (n.type === "partner_added_memory") {
      const p = n.payload ?? {};
      const picture = p.photo_thumb_url || (p.art_key ? ourSpaceArt[p.art_key] : ourSpaceArt.memory);
      return (
        <button
          key={n.id}
          type="button"
          className={cls}
          onClick={() => {
            close();
            if (p.memory_id) onOpenMemory(p.memory_id);
          }}
        >
          {avatarOf(n, 40)}
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="text-[14px] leading-snug">
              <b>{t("addedMemory", { name })}</b>
              <span className="text-[12.5px] text-[#a39da7]"> · {when(n.created_at, locale, now)}</span>
            </span>
            <span dir="auto" className={`${s.hand} truncate text-[20px] leading-tight text-[#fbcfe8]`}>
              {p.title}
            </span>
          </span>
          <span
            className="h-11 w-[52px] shrink-0 rounded-md bg-[#2a1424] bg-cover bg-center shadow-[0_0_0_3px_#f7f1e8]"
            style={{ backgroundImage: `url(${picture})` }}
            aria-hidden="true"
          />
          {dot}
        </button>
      );
    }

    // "accepted your invite" and "no longer linked"
    const accepted = n.type === "link_accepted";
    return (
      <div key={n.id} className={cls}>
        <span className="relative shrink-0">
          {avatarOf(n, 42)}
          {accepted ? (
            <span className="absolute -bottom-[3px] -end-[3px] flex h-5 w-5 items-center justify-center rounded-full bg-rose-600 shadow-[0_0_0_3px_#151219]">
              <svg width="11" height="11" viewBox="0 0 24 24" fill="#fff" aria-hidden="true">
                <path d={HEART_PATH} />
              </svg>
            </span>
          ) : null}
        </span>
        {text(accepted ? t("accepted", { name }) : t("unlinked", { name }), "", when(n.created_at, locale, now))}
        {dot}
      </div>
    );
  };

  const unreadOnes = items.filter((n) => fresh.has(n.id));
  const readOnes = items.filter((n) => !fresh.has(n.id));
  const list =
    !loaded ? (
      <div className="flex justify-center py-10" aria-busy="true">
        <span className={s.spinner} />
      </div>
    ) : items.length === 0 ? (
      <div className="flex flex-col items-center gap-2.5 px-5 py-[34px]">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white/[0.06] text-[#cfc8d4]">
          <LuBell size={20} aria-hidden="true" />
        </span>
        <b className="text-[15px]">{failed ? t("failed") : t("empty")}</b>
      </div>
    ) : (
      <>
        {unreadOnes.map(row)}
        {unreadOnes.length && readOnes.length ? <div className="mx-3 my-1 h-px bg-white/[0.06]" aria-hidden="true" /> : null}
        {readOnes.map(row)}
        {cursor ? <div ref={sentinelRef} className="flex h-10 items-center justify-center">{isFetching ? <span className={s.spinner} /> : null}</div> : null}
      </>
    );

  const label = unread > 0 ? t("labelNew", { count: unread }) : t("label");

  return (
    <div ref={wrapRef} className="relative shrink-0">
      <button
        type="button"
        aria-label={label}
        title={t("label")}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={toggle}
        className={`${s.glass} relative flex h-10 w-10 items-center justify-center rounded-full text-white transition-colors hover:bg-white/20 sm:h-[46px] sm:w-[46px] ${open ? "shadow-[0_0_0_4px_rgba(244,114,182,.45)]" : ""}`}
      >
        <LuBell size={20} aria-hidden="true" />
        {unread > 0 && !open ? (
          <span className="absolute end-[9px] top-[8px] h-2 w-2 rounded-full bg-rose-500 sm:end-[10px] sm:top-[9px] sm:h-[9px] sm:w-[9px]" aria-hidden="true" />
        ) : null}
      </button>
      {open && !phone ? (
        <div
          ref={panelRef}
          role="dialog"
          aria-label={t("label")}
          className={`${s.popover} absolute end-0 top-[calc(100%+10px)] z-30 max-h-[min(560px,70vh)] w-[380px] overflow-y-auto`}
        >
          {list}
        </div>
      ) : null}
      {open && phone
        ? createPortal(
            <div role="dialog" aria-label={t("label")} className="fixed inset-0 z-[9990] flex flex-col bg-[#09090c] text-[#f6f4f2]">
              <div className="flex h-14 shrink-0 items-center gap-1.5 border-b border-white/[0.06] bg-[#0d0b10] px-2">
                <button type="button" aria-label={t("back")} onClick={close} className="flex h-11 w-11 items-center justify-center text-white">
                  <LuArrowLeft size={20} className="rtl:rotate-180" />
                </button>
                <b className="text-[17px]">{t("label")}</b>
              </div>
              <div className="flex flex-1 flex-col gap-0.5 overflow-y-auto px-1.5 py-2">{list}</div>
            </div>,
            document.body
          )
        : null}
    </div>
  );
}

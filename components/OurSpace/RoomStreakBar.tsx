"use client";

import { useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { LuCheck, LuHeart } from "react-icons/lu";
import { ourSpaceEnabled } from "@/constants/common";
import { useRoomContext } from "@/context/RoomContext";
import { useLocale, useTranslations } from "@/i18n/I18nProvider";
import type { RootState } from "@/lib/store";
import { useGetOurSpaceStatusQuery, useGetRoomTogetherQuery } from "@/lib/store/api/ourSpaceApi";
import { appWatchLimitCardClass } from "@/components/UI/classTokens";
import { FLAME_PATH, hoursMinutesText } from "./OurSpaceTogether";

/**
 * Phase 7 · the streak line in a room (canvas page 19). While both partners are in the same room
 * each sees "🔥 3 day streak · 12/20 min today" in the panel, and when today reaches 20 minutes a
 * line drops into the chat. guardian says when they are together (from the room server's beats);
 * friends in the room see nothing of it.
 */

/** Together: every 15 s, so a partner's saved moment reaches the chat soon. Apart: sooner, so the
 * line comes right after a partner joins or a page reloads. */
const POLL_MS = 15000;
const POLL_APART_MS = 10000;

export function useRoomTogether() {
  const { roomId, isJoined } = useRoomContext();
  const auth = useSelector((state: RootState) => state.auth);
  const signedIn = ourSpaceEnabled && auth.isAuthenticated && !auth.user?.isGuestUser;
  const { data: status } = useGetOurSpaceStatusQuery(undefined, { skip: !signedIn });
  const [seenTogether, setSeenTogether] = useState(false);
  const { data } = useGetRoomTogetherQuery(roomId ?? "", {
    skip: !signedIn || !roomId || !isJoined || !status?.linked,
    pollingInterval: seenTogether ? POLL_MS : POLL_APART_MS,
  });
  const view = data?.together && status?.linked ? data : null;
  useEffect(() => setSeenTogether(Boolean(view)), [view]);

  // "Today counts" in the chat only when it happens here, not for a day that already counted.
  // It stays in the chat after that, like any message, with the goal it reached.
  const wasDone = useRef<boolean | null>(null);
  const [countedHere, setCountedHere] = useState<number | null>(null);
  useEffect(() => {
    if (!view) return;
    if (wasDone.current === false && view.streak.today_done) setCountedHere(Math.round(view.streak.goal_seconds / 60));
    wasDone.current = view.streak.today_done;
  }, [view]);

  return { view, countedHere };
}

function Flame({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#fb923c" d={FLAME_PATH} />
    </svg>
  );
}

/** In the panel, under the call row: the streak and how far today is. */
export function RoomStreakBar() {
  const t = useTranslations("ourSpace.roomStreak");
  const tTogether = useTranslations("ourSpace.together");
  const tNight = useTranslations("ourSpace.roomNight");
  const locale = useLocale();
  const { view } = useRoomTogether();
  if (!view) return null;

  const { current, today_seconds, today_done, goal_seconds } = view.streak;
  const tonight = view.night?.seconds ?? 0;
  const tonightText = tonight >= 60 ? hoursMinutesText(locale, tonight) : null;
  const minutes = Math.min(Math.floor(today_seconds / 60), Math.round(goal_seconds / 60));
  const goal = Math.round(goal_seconds / 60);
  const title =
    current > 0
      ? `${current} ${tTogether(`streakCount.${new Intl.PluralRules(locale).select(current)}`)}`
      : t("start");

  return (
    <section className="shrink-0 px-2 pb-2 md:pb-3" aria-label={t("label")}>
      <div className={`relative overflow-hidden ${appWatchLimitCardClass} !rounded-full px-3 py-1.5 md:!rounded-2xl md:p-2.5`}>
        <div className="flex items-center gap-2 md:gap-2.5">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-orange-500/15 md:h-8 md:w-8">
            <Flame size={13} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[11px] font-semibold leading-tight text-white/85">{title}</p>
            {/* Tonight's time: a line under the streak in the narrow desktop panel… */}
            {tonightText && (
              <p className="mt-0.5 hidden items-center gap-1 truncate text-[10px] font-medium leading-tight text-pink-200/80 md:flex">
                <LuHeart size={10} className="shrink-0" aria-hidden="true" />
                <span className="truncate">{tNight("tonight", { time: tonightText })}</span>
              </p>
            )}
          </div>
          {/* …and a chip on the phone, where the panel is the full width. */}
          {tonightText && (
            <span
              className="flex shrink-0 items-center gap-1 rounded-full bg-pink-400/[0.12] px-2 py-0.5 text-[11px] font-semibold tabular-nums text-pink-200 md:hidden"
              aria-label={tNight("tonight", { time: tonightText })}
            >
              <LuHeart size={11} aria-hidden="true" />
              {tonightText}
            </span>
          )}
          {today_done ? (
            <span className="flex shrink-0 items-center gap-1 text-[11px] font-semibold text-emerald-300">
              <LuCheck size={12} aria-hidden="true" />
              {t("done")}
            </span>
          ) : (
            <span className="shrink-0 text-[11px] font-semibold tabular-nums text-orange-200/90">
              {t("progress", { minutes, goal })}
            </span>
          )}
        </div>
        {today_done ? null : (
          <div
            className="absolute inset-x-4 bottom-[3px] h-[2px] overflow-hidden rounded-full bg-white/[0.06] md:inset-x-3 md:bottom-1"
            role="progressbar"
            aria-label={t("progressLabel")}
            aria-valuemin={0}
            aria-valuemax={goal}
            aria-valuenow={minutes}
          >
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-400 to-orange-500 transition-[width] duration-700 rtl:bg-gradient-to-l"
              style={{ width: `${(minutes / goal) * 100}%` }}
            />
          </div>
        )}
      </div>
    </section>
  );
}

/** The grey line in the chat when today reaches 20 minutes together. */
export function RoomStreakLine({ goalMinutes }: { goalMinutes: number }) {
  const t = useTranslations("ourSpace.roomStreak");
  return (
    <div className="flex justify-center py-0.5">
      <div className="inline-flex items-center gap-1.5 text-[11px]">
        <Flame size={11} />
        <span className="text-white/45">{t("line", { goal: goalMinutes })}</span>
      </div>
    </div>
  );
}

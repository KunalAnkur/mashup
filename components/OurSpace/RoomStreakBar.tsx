"use client";

import { useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { ourSpaceEnabled } from "@/constants/common";
import { useRoomContext } from "@/context/RoomContext";
import { useTranslations } from "@/i18n/I18nProvider";
import type { RootState } from "@/lib/store";
import { useGetOurSpaceStatusQuery, useGetRoomTogetherQuery } from "@/lib/store/api/ourSpaceApi";
import { chatNoteIconClass, chatNoteLineClass } from "@/components/Panel/ChatTab/styles";
import { FLAME_PATH } from "./OurSpaceTogether";

/**
 * The streak in a room. While both partners are in the same room the computer's top bar shows it,
 * and when today reaches 20 minutes a line drops into the chat, on phones too. guardian says when they are together (from the room server's beats);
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

/** The line in the chat when today reaches 20 minutes together. */
export function RoomStreakLine({ goalMinutes }: { goalMinutes: number }) {
  const t = useTranslations("ourSpace.roomStreak");
  return (
    <div className={chatNoteLineClass}>
      <span className={chatNoteIconClass}><Flame size={12} /></span>
      <span className="min-w-0">{t("line", { goal: goalMinutes })}</span>
    </div>
  );
}

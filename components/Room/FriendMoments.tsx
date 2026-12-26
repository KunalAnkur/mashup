"use client";

import { useEffect, useRef, useState } from "react";
import { LuCheck, LuLink, LuPlay } from "react-icons/lu";
import { useSelector } from "react-redux";
import type { RootState } from "@/lib/store";
import { useRoomContext, type UserInfo } from "@/context/RoomContext";
import { useTranslations } from "@/i18n/I18nProvider";
import { formatVideoTime } from "@/utils/timeFormatter";
import {
  filmNoteAvatarClass,
  filmNoteClass,
  filmNoteWrapClass,
  roomEmptyButtonRowClass,
  roomEmptyOverFilmClass,
  roomEmptyPrimaryButtonClass,
  roomEmptySecondaryButtonClass,
} from "@/components/UI/classTokens";
import type { FilmControls } from "./filmMoments";
import { RoomEmptyScreen } from "./RoomEmptyScreen";
import { useCopyRoomLink } from "./useCopyRoomLink";

/** A refresh or a short internet drop is not leaving. */
const LEFT_AFTER_MS = 5000;
const BACK_NOTE_MS = 6000;

/**
 * For the host. When the only other person leaves, the film stops where they left; when they return, a
 * short note says so. With others still watching, it goes on. A shared screen cannot be stopped.
 */
function FriendMoments({ film }: { film: FilmControls }) {
  const t = useTranslations("room.goodbye");
  const tCommon = useTranslations("common");
  const { participants, isJoined } = useRoomContext();
  const canStop = useSelector((state: RootState) => state.room.playlist.find((item) => item.selected)?.source !== "screen");
  const { copied, copyLink } = useCopyRoomLink();
  const [left, setLeft] = useState<{ name: string; at: number } | null>(null);
  const [back, setBack] = useState<UserInfo | null>(null);

  const now = useRef({ film, canStop });
  useEffect(() => {
    now.current = { film, canStop };
  });
  const guestsRef = useRef<UserInfo[]>([]);
  const goneRef = useRef<UserInfo | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    // My own connection dropped: nobody left, I did. The next list is a fresh start.
    if (!isJoined) {
      guestsRef.current = [];
      if (timerRef.current) clearTimeout(timerRef.current);
      return;
    }

    const guests = participants.filter((person) => !person.host);
    if (guests.length > 0) {
      if (timerRef.current) clearTimeout(timerRef.current);
      const gone = goneRef.current;
      if (gone) {
        goneRef.current = null;
        setLeft(null);
        setBack(guests.find((person) => person.username === gone.username) ?? null);
      }
      guestsRef.current = guests;
      return;
    }

    const last = guestsRef.current[0];
    guestsRef.current = [];
    if (!last) return;
    const at = now.current.film.seconds();
    timerRef.current = setTimeout(() => {
      goneRef.current = last;
      setBack(null);
      const { film, canStop } = now.current;
      if (!film.playing || !canStop) return;
      // Back to the second they left, unless the host has jumped elsewhere meanwhile.
      const ran = film.seconds() - at;
      const stopAt = ran > 0 && ran < LEFT_AFTER_MS / 1000 + 5 ? at : film.seconds();
      film.pause(stopAt);
      setLeft({ name: last.username, at: stopAt });
    }, LEFT_AFTER_MS);
  }, [participants, isJoined]);

  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    },
    []
  );

  // Pressing play anywhere takes the screen away.
  useEffect(() => {
    if (film.playing) setLeft(null);
  }, [film.playing]);

  useEffect(() => {
    if (!back) return;
    const timer = setTimeout(() => setBack(null), BACK_NOTE_MS);
    return () => clearTimeout(timer);
  }, [back]);

  if (left) {
    return (
      <div className={`${roomEmptyOverFilmClass} z-20`} role="status">
        <RoomEmptyScreen
          art="seats"
          title={t("leftTitle", { name: left.name })}
          accent={t("leftAccent")}
          body={t("leftBody", { time: formatVideoTime(left.at) })}
        >
          <div className={roomEmptyButtonRowClass}>
            <button type="button" onClick={film.play} className={roomEmptyPrimaryButtonClass}>
              <LuPlay size={18} className="fill-current" aria-hidden="true" />
              {t("keepWatching")}
            </button>
            <button type="button" onClick={copyLink} className={roomEmptySecondaryButtonClass}>
              {copied ? <LuCheck size={18} aria-hidden="true" /> : <LuLink size={18} aria-hidden="true" />}
              <span aria-live="polite">{copied ? tCommon("linkCopied") : t("sendLink")}</span>
            </button>
          </div>
        </RoomEmptyScreen>
      </div>
    );
  }

  if (!back) return null;
  return (
    <div className={filmNoteWrapClass} role="status">
      <div className={`${filmNoteClass} pe-5`}>
        {back.profile ? (
          // eslint-disable-next-line @next/next/no-img-element -- their own small profile picture
          <img src={back.profile} alt="" referrerPolicy="no-referrer" className={filmNoteAvatarClass} />
        ) : (
          <span className={filmNoteAvatarClass} aria-hidden="true">
            {back.username.charAt(0).toUpperCase()}
          </span>
        )}
        <span className="min-w-0">
          <b className="block truncate font-bold">{t("back", { name: back.username })}</b>
          {!film.playing && canStop && <span className="block truncate text-[12.5px] text-dashTextDim">{t("backBody")}</span>}
        </span>
      </div>
    </div>
  );
}

/** For Player's `moments`: undefined for guests, who do not run the film. */
export function useFriendMoments(isHost: boolean) {
  return isHost ? (film: FilmControls) => <FriendMoments film={film} /> : undefined;
}

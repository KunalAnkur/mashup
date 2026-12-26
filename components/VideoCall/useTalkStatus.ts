"use client";

import { useSelector } from "react-redux";
import type { RootState } from "@/lib/store";
import { useCallStream } from "@/context/CallStreamContext";
import { useRoomContext } from "@/context/RoomContext";
import { useTranslations } from "@/i18n/I18nProvider";
import { useCallTiles } from "./useCallTiles";
import { useWhoTalks } from "./useWhoTalks";

/** The mic and camera row in words, for the panel on a computer (RoomTalk) and on a phone (PhoneTalk). */
export function useTalkStatus() {
  const t = useTranslations("room.talk");
  const tCall = useTranslations("room.call");
  const tUpsell = useTranslations("room.callUpsell");
  const { hostIsPremium, isHost } = useCallStream();
  const tiles = useCallTiles();
  const { mySocketId, me, others, anyCamera, isJoining } = tiles;
  const playing = useSelector((state: RootState) => state.room.playlist.some((item) => item.type === "activity"));
  const { participants } = useRoomContext();

  const locked = !hostIsPremium;
  const talkers = others.filter((tile) => !tile.isMuted);
  // Only while no camera is on: then the faces themselves show who talks.
  const live = anyCamera ? [] : me.isMuted ? talkers : [me, ...talkers];
  const talking = useWhoTalks(live);

  let title = t(playing ? "play" : "watch");
  let hint: string | null = null;
  if (locked) {
    hint = tUpsell(isHost ? "hostHint" : "guestHint");
  } else if (isJoining) {
    hint = tCall("startingFeed");
  } else if (!me.isMuted && talkers.length > 0) {
    title = t("youCanTalk");
    hint = talkers.length === 1 ? t("bothOn") : t("micsOn", { count: talkers.length + 1 });
  } else if (!me.isMuted) {
    title = t("onlyYou");
    hint = t(participants.length > 1 ? "onlyYouHint" : "noOneHint");
  } else if (!anyCamera && talkers.length > 0) {
    title = t("theyTalk", { name: talkers[0].shortName });
    hint = t("theyTalkHint");
  }

  const listeners = participants.length - 1;
  if (talking === me.key && listeners > 0) {
    const listener = participants.find((person) => person.socketId !== mySocketId);
    const name = (listener?.name || listener?.username || "").split(" ")[0];
    const heard = listeners === 1 && name ? t("heard", { name }) : t("heardAll");
    if (talkers.length > 0) title = heard;
    else hint = heard;
  } else if (talking && talking !== me.key) {
    title = t("voice", { name: talkers.find((tile) => tile.key === talking)?.shortName ?? "" });
  }

  return { ...tiles, isHost, locked, talkers, live, talking, title, hint };
}

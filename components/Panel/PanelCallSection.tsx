"use client";

import { useState } from "react";
import { useSelector } from "react-redux";
import { LuLoader, LuLock, LuMessageCircle, LuMic, LuMicOff, LuSmile, LuVideo, LuVideoOff } from "react-icons/lu";
import { MdCelebration } from "react-icons/md";
import { useChatContext } from "@/context/ChatContext";
import { useTranslations } from "@/i18n/I18nProvider";
import { gifsAvailable } from "@/lib/klipy";
import UpgradeSubscriptionModal from "@/components/Modals/UpgradeSubscriptionModal";
import { SaveMomentPlace } from "@/components/OurSpace/RoomNight";
import OurSpaceAvatar from "@/components/OurSpace/OurSpaceAvatar";
import CallTile from "@/components/VideoCall/CallTile";
import { useTalkStatus } from "@/components/VideoCall/useTalkStatus";
import type { RootState } from "@/lib/store";
import type { ReactionType } from "@/types/chatTypes";
import {
  panelRoomActionsMobileRowClass,
  phoneFaceClass,
  phoneFacesClass,
  phoneFacesButtonsClass,
  phoneGameFieldClass,
  phoneTalkClass,
  roomRoundButtonClass,
  roomRoundButtonInviteClass,
  phoneTalkButtonClass,
  roomRoundButtonMutedClass,
  roomRoundButtonOffClass,
  roomRoundButtonOnClass,
} from "@/components/UI/classTokens";

/** panel = in the open panel · film = all that stays of a hidden panel while people talk · game = the bar under a game. */
export type PhoneTalkPlace = "panel" | "film" | "game";

const DEFAULT_REACTIONS: ReactionType[] = ["😍", "😡", "😭", "😂", "🤯", "🔥"];

function pinnedReactions(): ReactionType[] {
  try {
    return JSON.parse(localStorage.getItem("pinnedReactions") ?? "null") ?? DEFAULT_REACTIONS;
  } catch {
    return DEFAULT_REACTIONS;
  }
}

/**
 * Mic, camera and faces in the room on a phone. (On a computer: RoomTalk and RoomCameras.)
 *
 * It stays mounted in all three places, and the faces keep their spot in the tree: a face's <video> is
 * also what plays that person's voice, so with only mics on it is there, just out of sight.
 */
export default function PanelCallSection({
  place,
  quiet = false,
  onOpenChat,
}: {
  place: PhoneTalkPlace;
  /** The keyboard is up: only the chat is left, but the voices go on. */
  quiet?: boolean;
  onOpenChat: (start: "text" | "gif" | "emoji") => void;
}) {
  const t = useTranslations("room");
  const tCall = useTranslations("room.call");
  const tChat = useTranslations("panel.chat");
  const { me, others, talkers, talking, title, locked, isHost, iAmOn, anyCamera, isJoining, pressMic, pressCamera } = useTalkStatus();
  const { sendReaction } = useChatContext();
  const panelCollapsed = useSelector((state: RootState) => state.room.settings.panelCollapsed);
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const [reactionsOpen, setReactionsOpen] = useState(false);

  const press = (action: () => void) => () => (locked ? setUpgradeOpen(true) : action());
  const lockedLabel = t(isHost ? "callUpsell.hostHint" : "callUpsell.guestHint");
  const micLabel = locked ? lockedLabel : tCall(me.isMuted ? "unmuteMic" : "muteMic");
  const cameraLabel = locked ? lockedLabel : tCall(me.isCameraOff ? "turnCameraOn" : "turnCameraOff");
  const size = place === "game" ? "h-12 w-12" : phoneTalkButtonClass;
  const iconSize = place === "game" ? 19 : 15;
  // Mine first, as in the row under the faces; mine only while my mic or camera is on.
  const faces = [...(iAmOn ? [me] : []), ...others];
  const facesShown = anyCamera && !quiet;
  // Red only next to the faces of a call I am in: before that, "off" is nothing to worry about.
  const micOffClass = facesShown && iAmOn && place !== "game" ? roomRoundButtonMutedClass : roomRoundButtonOffClass;

  const buttons = (
    <>
      <button
        type="button"
        onClick={press(pressMic)}
        disabled={isJoining}
        aria-label={micLabel}
        className={`${roomRoundButtonClass} ${size} ${me.isMuted ? micOffClass : roomRoundButtonOnClass}`}
      >
        {isJoining ? <LuLoader size={iconSize} className="animate-spin" /> : me.isMuted ? <LuMicOff size={iconSize} /> : <LuMic size={iconSize} />}
      </button>
      <button
        type="button"
        onClick={press(pressCamera)}
        disabled={isJoining}
        aria-label={cameraLabel}
        className={`${roomRoundButtonClass} ${size} ${me.isCameraOff ? roomRoundButtonInviteClass : roomRoundButtonOnClass}`}
      >
        {me.isCameraOff ? <LuVideoOff size={iconSize} /> : <LuVideo size={iconSize} />}
      </button>
    </>
  );

  // Only mics on: who you can hear, small in the row.
  const voices = !anyCamera && talkers.length > 0 && (
    <span className="mx-1 flex shrink-0 items-center" title={title}>
      {talkers.slice(0, 3).map((tile, index) => (
        <span
          key={tile.key}
          className={`rounded-full transition-shadow duration-200 ${index > 0 ? "-ms-2" : ""} ${
            talking === tile.key ? "relative z-10 shadow-[0_0_0_2.5px_#34d399,0_0_14px_4px_rgba(52,211,153,0.45)]" : "shadow-[0_0_0_2px_#34d399]"
          }`}
        >
          <OurSpaceAvatar name={tile.shortName} photoUrl={tile.avatarUrl} size={place === "game" ? 38 : 30} />
        </span>
      ))}
    </span>
  );

  // A hidden chat with nobody talking hides this row too: then the star goes onto the film.
  const star = !(place === "panel" && panelCollapsed) && <SaveMomentPlace />;

  const row =
    place === "game" ? (
      <div className="flex w-full items-center gap-2 max-room:landscape:mt-auto max-room:landscape:flex-col">
        {locked ? (
          <button
            type="button"
            onClick={() => setUpgradeOpen(true)}
            aria-label={`${t("callUpsell.title")}: ${lockedLabel}`}
            className={`${roomRoundButtonClass} ${size} bg-white/[0.12] text-white`}
          >
            <LuLock size={iconSize} />
          </button>
        ) : (
          buttons
        )}
        {voices}
        <div className={phoneGameFieldClass}>
          <button type="button" onClick={() => onOpenChat("text")} aria-label={tChat("sendMessage")} className="flex h-full min-w-0 flex-1 items-center text-start text-base text-white/65 max-room:landscape:justify-center">
            <LuMessageCircle size={19} className="hidden max-room:landscape:block" aria-hidden="true" />
            <span className="truncate max-room:landscape:hidden">{tChat("placeholder")}</span>
          </button>
          <button
            type="button"
            onClick={() => setReactionsOpen(!reactionsOpen)}
            aria-expanded={reactionsOpen}
            aria-label={tChat(reactionsOpen ? "hideReactions" : "showReactions")}
            className={`flex h-11 w-9 shrink-0 items-center justify-center max-room:landscape:hidden ${reactionsOpen ? "text-rose-300" : "text-white/65"}`}
          >
            <MdCelebration size={19} />
          </button>
          {gifsAvailable && (
            <button type="button" onClick={() => onOpenChat("gif")} aria-label="GIF" className="flex h-11 w-9 shrink-0 items-center justify-center text-white/65 max-room:landscape:hidden">
              <span className="rounded-md px-[5px] text-[10.5px] font-bold leading-[18px] ring-[1.5px] ring-inset ring-white/50">GIF</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onOpenChat("emoji")}
            aria-label={tChat("emoji")}
            className="flex h-11 w-9 shrink-0 items-center justify-center text-white/65 max-room:landscape:hidden"
          >
            <LuSmile size={20} />
          </button>
        </div>
      </div>
    ) : facesShown ? (
      <div className={phoneFacesButtonsClass}>
        {buttons}
        {star}
      </div>
    ) : (
      <div className={panelRoomActionsMobileRowClass}>
        <p className={`flex min-w-0 flex-1 items-center gap-1.5 ps-2.5 text-[13px] font-semibold text-white/90 ${place === "film" ? "max-room:landscape:hidden" : ""}`} aria-live="polite">
          {locked && <LuLock size={13} className="shrink-0 text-amber-200" aria-hidden="true" />}
          <span className="truncate">{locked ? t("callUpsell.title") : title}</span>
        </p>
        {voices}
        {buttons}
        {star}
      </div>
    );

  return (
    <section className={quiet ? "contents" : phoneTalkClass[place]}>
      {faces.length > 0 && (
        <div className={facesShown ? phoneFacesClass(faces.length, place === "panel") : "pointer-events-none absolute h-px w-px overflow-hidden opacity-0"} aria-hidden={!facesShown}>
          {faces.map((tile) => (
            <div key={tile.key} className={phoneFaceClass(faces.length, place === "panel")}>
              <CallTile
                stream={tile.stream}
                username={tile.username}
                avatarUrl={tile.avatarUrl}
                isLocal={tile.isLocal}
                isInCall={tile.isInCall}
                isMuted={tile.isMuted}
                isCameraOff={tile.isCameraOff}
                size="sm"
                fill
              />
            </div>
          ))}
        </div>
      )}
      {place === "game" && reactionsOpen && !quiet && (
        <div className="flex items-center justify-between rounded-full bg-[rgba(16,14,19,0.82)] px-3 py-1 max-room:landscape:hidden">
          {pinnedReactions().map((emoji) => (
            <button key={emoji} type="button" onClick={() => sendReaction(emoji)} className="flex h-11 w-11 items-center justify-center text-2xl transition-transform active:scale-125">
              {emoji}
            </button>
          ))}
        </div>
      )}
      {!quiet && row}
      {locked && (
        <UpgradeSubscriptionModal isOpen={upgradeOpen} onClose={() => setUpgradeOpen(false)} isHost={isHost} context="calls" />
      )}
    </section>
  );
}

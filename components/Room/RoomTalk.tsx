"use client";

import { useState } from "react";
import { LuLoader, LuLock, LuMic, LuMicOff, LuVideoOff } from "react-icons/lu";
import { useTranslations } from "@/i18n/I18nProvider";
import UpgradeSubscriptionModal from "@/components/Modals/UpgradeSubscriptionModal";
import OurSpaceAvatar from "@/components/OurSpace/OurSpaceAvatar";
import { useTalkStatus } from "@/components/VideoCall/useTalkStatus";
import VoiceWave from "@/components/VideoCall/VoiceWave";
import {
  roomBarPillClass,
  roomRoundButtonClass,
  roomRoundButtonInviteClass,
  roomRoundButtonOffClass,
  roomRoundButtonOnClass,
} from "@/components/UI/classTokens";

/**
 * Mic and camera while no camera is on (computers). With a camera on, the faces are over the panel or
 * next to the film (RoomCameras) and my buttons are on my own picture. Only while mine are both off I
 * have no picture there, and this stays: just the title and the two buttons.
 *
 * Nobody "calls" anybody: turning yours on is all there is, and the others see or hear it.
 * As soon as a mic is on the row turns into a live wave with the faces of who can be heard, and
 * says who is talking: the proof that it works. `inBar` is the small version in the top bar: only while the chat is hidden and mics are on.
 */
export default function RoomTalk({ inBar = false }: { inBar?: boolean }) {
  const tCall = useTranslations("room.call");
  const { me, talkers, live, talking, title, hint, locked, isHost, iAmOn, anyCamera, isJoining, pressMic, pressCamera } = useTalkStatus();
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  if (anyCamera && iAmOn) return null;
  if (inBar && !anyCamera && !iAmOn && talkers.length === 0) return null;

  const press = (action: () => void) => () => (locked ? setUpgradeOpen(true) : action());
  const size = inBar ? "h-[34px] w-[34px]" : "h-9 w-9";
  const lockedLabel = hint ?? "";
  const micLabel = locked ? lockedLabel : tCall(me.isMuted ? "unmuteMic" : "muteMic");
  const cameraLabel = locked ? lockedLabel : tCall("turnCameraOn");

  const buttons = (
    <div className="flex shrink-0 items-center gap-1.5">
      <button
        type="button"
        onClick={press(pressMic)}
        disabled={isJoining}
        aria-label={micLabel}
        title={micLabel}
        className={`${roomRoundButtonClass} ${size} ${me.isMuted ? roomRoundButtonOffClass : roomRoundButtonOnClass}`}
      >
        {isJoining ? <LuLoader size={16} className="animate-spin" /> : me.isMuted ? <LuMicOff size={16} /> : <LuMic size={16} />}
      </button>
      <button
        type="button"
        onClick={press(pressCamera)}
        disabled={isJoining}
        aria-label={cameraLabel}
        title={cameraLabel}
        className={`${roomRoundButtonClass} ${size} ${roomRoundButtonInviteClass}`}
      >
        <LuVideoOff size={16} />
      </button>
    </div>
  );

  const isLive = live.length > 0 && !isJoining;
  const streams = live.flatMap((tile) => (tile.stream ? [tile.stream] : []));
  // You last: the others are who you came for.
  const faces = isLive && (
    <div className="flex shrink-0 items-center">
      {[...talkers.slice(0, 2), ...(me.isMuted ? [] : [me])].map((tile, index) => (
        <span
          key={tile.key}
          className={`rounded-full transition-shadow duration-200 ${index > 0 ? "-ms-2" : ""} ${
            talking === tile.key ? "relative z-10 shadow-[0_0_0_2.5px_#f472b6,0_0_16px_4px_rgba(244,114,182,0.45)]" : "shadow-[0_0_0_2px_#1a171d]"
          }`}
        >
          <OurSpaceAvatar name={tile.isLocal ? tile.username : tile.shortName} photoUrl={tile.avatarUrl} size={inBar ? 30 : 34} />
        </span>
      ))}
    </div>
  );

  if (inBar) {
    return (
      <div data-motion="fade:talk" className={`${roomBarPillClass} shrink-0 px-1.5`} title={hint ?? undefined}>
        {faces}
        {isLive && <VoiceWave streams={streams} bars={9} className="h-5 w-[52px] shrink-0 text-pink-300" />}
        <span className="hidden max-w-[180px] truncate px-1 text-sm font-bold [@container(min-width:1060px)]:inline">{title}</span>
        {buttons}
      </div>
    );
  }

  return (
    <section className="shrink-0 px-2 pb-2.5">
      <div className={`rounded-[20px] px-3 py-2 bg-white/[0.06] md:rounded-[12px] ${isLive ? "pt-2.5" : ""}`}>
        <div className="flex items-center gap-2.5">
          {faces}
          <div className="min-w-0 flex-1">
            <p className="line-clamp-2 text-sm font-bold leading-tight text-white">{title}</p>
            {hint && (
              <p className="mt-0.5 flex items-start gap-1 text-[11.5px] leading-tight text-white/70">
                {locked && <LuLock size={11} className="mt-px shrink-0 text-amber-200" aria-hidden="true" />}
                <span className={isLive ? "truncate" : "line-clamp-2"}>{hint}</span>
              </p>
            )}
          </div>
          {buttons}
        </div>
        {isLive && <VoiceWave streams={streams} bars={41} className="mt-2 h-7 w-full text-pink-400" />}
      </div>
      {locked && (
        <UpgradeSubscriptionModal isOpen={upgradeOpen} onClose={() => setUpgradeOpen(false)} isHost={isHost} context="calls" />
      )}
    </section>
  );
}

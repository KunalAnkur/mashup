"use client";

import { useEffect, useState } from "react";
import { LuArrowUpDown, LuLoader, LuMic, LuMicOff, LuVideo, LuVideoOff } from "react-icons/lu";
import { useTranslations } from "@/i18n/I18nProvider";
import {
  roomMoreFacesClass,
  roomRoundButtonClass,
  roomRoundButtonInviteClass,
  roomStackFaceClass,
  roomStackFacesClass,
  roomTileButtonClass,
  roomTileControlsClass,
  type RoomCameraLayout,
} from "@/components/UI/classTokens";
import CallTile from "./CallTile";
import { useCallTiles } from "./useCallTiles";

/** Faces of other people that fit next to the film before "+3 See all". */
const OTHERS_BESIDE_FILM = 3;

/** How long my buttons show by themselves when my picture appears or moves, so nobody has to find them. */
const PEEK_MS = 4000;

const swapColumns = (count: number) =>
  count <= 1 ? "grid-cols-1" : count === 2 || count === 4 ? "grid-cols-2" : "grid-cols-3";

/**
 * Everyone's camera on a computer: one or two stacked over the panel, more in a row under the film,
 * beside it while the chat is hidden, or big with the film small after Swap.
 *
 * Faces are never unmounted while there is a call, even with every camera off: the tile's <video>
 * is what plays that person's voice. A face that has no place on screen is only made invisible.
 * My own picture carries my buttons. With my mic and camera both off I have no picture at all: my
 * buttons are then in the panel or the top bar (RoomTalk), and Swap is on the other person's picture.
 */
export default function RoomCameras({
  layout,
  canSwap,
  onSwap,
}: {
  layout: RoomCameraLayout;
  canSwap: boolean;
  onSwap: () => void;
}) {
  const t = useTranslations("room.call");
  const { me, others, iAmOn, anyCamera, isJoining, pressMic, pressCamera } = useCallTiles();
  const [showAll, setShowAll] = useState(false);
  const [peek, setPeek] = useState(true);
  useEffect(() => {
    setPeek(true);
    const timer = setTimeout(() => setPeek(false), PEEK_MS);
    return () => clearTimeout(timer);
  }, [layout, me.isCameraOff]);

  if (!anyCamera && !iAmOn && others.length === 0) return null;

  const off = layout === "off";
  const big = layout === "swap" || layout === "swapSide";
  const side = layout === "side" || layout === "sideFilm";
  const stack = layout === "stack";
  const duo = others.length <= 1;

  // Big and only two people: just the faces that are on. In a group everyone keeps a place.
  const visibleOthers = off
    ? 0
    : big
      ? others.filter((tile) => !duo || !tile.isCameraOff).length
      : showAll
        ? others.length
        : Math.min(others.length, OTHERS_BESIDE_FILM);
  const showMe = !off && iAmOn && !(big && duo && me.isCameraOff && visibleOthers > 0);
  const rest = big || off ? 0 : others.length - visibleOthers;
  const shown = visibleOthers + (showMe ? 1 : 0);

  // Each place measures itself, and CallTile draws the biggest 16:9 picture that fits in it.
  const tileClass = `flex items-center justify-center [container-type:size] ${
    big
      ? "min-h-0 min-w-0"
      : stack
      ? roomStackFaceClass
      : side
        ? `w-full ${showAll ? "shrink-0" : "min-h-[64px] shrink"} basis-[calc(100cqw_*_9_/_16)]`
        : `h-full ${showAll ? "flex-[0_0_213px]" : "min-w-[100px] flex-[0_1_213px]"}`
  }`;
  const outOfSight = "pointer-events-none absolute start-0 top-0 h-px w-px overflow-hidden opacity-0";

  const button = (isOn: boolean, icon: React.ReactNode, action: string, press: () => void, wait = false, offClass = "text-rose-300") => (
    <button
      type="button"
      onClick={press}
      disabled={wait}
      aria-label={action}
      title={action}
      className={`${roomRoundButtonClass} ${isOn ? "text-white" : offClass} ${roomTileButtonClass}`}
    >
      {icon}
    </button>
  );
  const iconClass = "h-[44%] w-[44%]";

  const mine = (
    <CallTile
      motionKey={off ? undefined : "me"}
      stream={me.stream}
      username={me.username}
      roomName={me.shortName}
      avatarUrl={me.avatarUrl}
      isLocal
      isInCall={me.isInCall}
      isMuted={me.isMuted}
      isCameraOff={me.isCameraOff}
    >
      {/* Not on a face that is out of sight: the keyboard would still find the buttons there. */}
      {!off && (
        <div role="group" aria-label={t("yours")} data-show={me.isCameraOff || peek} className={roomTileControlsClass}>
          {button(
            !me.isMuted,
            isJoining ? <LuLoader className={`${iconClass} animate-spin`} /> : me.isMuted ? <LuMicOff className={iconClass} /> : <LuMic className={iconClass} />,
            t(me.isMuted ? "unmuteMic" : "muteMic"),
            pressMic,
            isJoining,
          )}
          {button(
            !me.isCameraOff,
            me.isCameraOff ? <LuVideoOff className={iconClass} /> : <LuVideo className={iconClass} />,
            t(me.isCameraOff ? "turnCameraOn" : "turnCameraOff"),
            pressCamera,
            isJoining,
            roomRoundButtonInviteClass,
          )}
          {canSwap && button(true, <LuArrowUpDown className={iconClass} />, t(big ? "swapBack" : "swapAction"), onSwap)}
        </div>
      )}
    </CallTile>
  );
  // Big faces of two people, mine off: the other face gets the room, and I wait small next to the film.
  const meSmall = big && iAmOn && !showMe;
  const swapOn = canSwap && !off && !iAmOn ? others.find((tile) => !tile.isCameraOff && tile.stream?.getVideoTracks().length)?.key : undefined;

  return (
    <>
      <div
        data-motion-list
        className={
          off
            ? outOfSight
            : big
              ? `relative grid min-h-0 min-w-0 auto-rows-[minmax(0,1fr)] gap-3.5 ${swapColumns(shown)} ${shown > 6 ? "auto-rows-[minmax(170px,1fr)] overflow-y-auto" : ""}`
              : stack
              ? roomStackFacesClass
              : side
                ? "relative flex min-h-0 flex-col justify-center gap-3 overflow-y-auto scrollbar-hide [container-type:size]"
                : `relative flex min-h-0 min-w-0 items-stretch gap-3.5 max-lg:gap-2 ${showAll ? "overflow-x-auto scrollbar-hide" : "justify-center"}`
        }
        style={off || stack ? undefined : { gridArea: "faces" }}
      >
        {others.map((tile, index) => {
          const visible = big ? !duo || !tile.isCameraOff : index < visibleOthers;
          return (
            <div key={tile.key} className={visible && !off ? tileClass : outOfSight} style={{ order: index === 0 ? 1 : 4 }}>
              <CallTile
                motionKey={visible && !off ? tile.key : undefined}
                stream={tile.stream}
                username={tile.username}
                roomName={tile.shortName}
                avatarUrl={tile.avatarUrl}
                isInCall
                isMuted={tile.isMuted}
                isCameraOff={tile.isCameraOff}
              >
                {tile.key === swapOn && (
                  <div data-show={peek} className={roomTileControlsClass}>
                    {button(true, <LuArrowUpDown className={iconClass} />, t(big ? "swapBack" : "swapAction"), onSwap)}
                  </div>
                )}
              </CallTile>
            </div>
          );
        })}
        <div key="local" className={showMe ? tileClass : outOfSight} style={{ order: 3 }}>
          {showMe && mine}
        </div>
        {rest > 0 && (
          <button
            type="button"
            onClick={() => (canSwap ? onSwap() : setShowAll(true))}
            className={`${roomMoreFacesClass} flex shrink-0 flex-col items-center justify-center gap-0.5 px-4 text-white transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-300/70 ${side ? "py-2" : ""}`}
            style={{ order: 5 }}
          >
            <b className="text-lg leading-tight tabular-nums">+{rest}</b>
            <span className="whitespace-nowrap text-xs font-semibold text-white/75">{t("seeAll")}</span>
          </button>
        )}
      </div>
      {meSmall && (
        <div className="flex h-[120px] w-[213px] items-center justify-center self-center justify-self-center [container-type:size]" style={{ gridArea: "ctrl" }}>
          {mine}
        </div>
      )}
    </>
  );
}

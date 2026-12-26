"use client";

import { useTranslations } from "@/i18n/I18nProvider";
import { useCallTiles } from "./useCallTiles";
import CallTile from "./CallTile";
import { LuMic, LuMicOff, LuVideo, LuVideoOff } from "react-icons/lu";

interface CallTilesProps {
  compact?: boolean;
  showControls?: boolean;
  /**
   * "responsive" = a short side-by-side strip on mobile (so the chat keeps the panel
   * height) that becomes a normal vertical stack at md+. "row"/"column" are fixed and
   * driven by the floating overlay's own toggle.
   */
  layout?: "column" | "row" | "responsive";
  fillContainer?: boolean;
}


/**
 * Live call surface. It can render receive-only remote feeds before the local
 * user publishes, then adds the local preview once the user starts sharing.
 */
export default function CallTiles({
  compact = false,
  showControls = true,
  layout = "column",
  fillContainer = false,
}: CallTilesProps) {
  const { me, others, iAmOn, isJoining, pressMic, pressCamera } = useCallTiles();
  const t = useTranslations("room.call");

  const allTiles = [...(iAmOn ? [me] : []), ...others];
  if (allTiles.length === 0) {
    return null;
  }

  const btnBase =
    "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors disabled:opacity-60";
  const activeBtn = "bg-white/[0.12] text-white hover:bg-white/[0.18]";
  const offBtn = "bg-red-500 text-white hover:bg-red-400";
  const isRowLayout = layout === "row";
  const isResponsive = layout === "responsive";
  const soloTile = allTiles.length <= 1;
  // The common case: just the two of you. Split the row evenly and fill it — no fixed-width
  // tiles leaving dead space on the right, no scrolling for a count that always fits. Three or
  // more still get the fixed-width scrolling strip, since an even split stops being readable.
  const duoTiles = allTiles.length === 2;

  const rootClass = fillContainer ? "flex h-full min-h-0 flex-col gap-1" : "space-y-2";
  const listClass = isRowLayout
    ? "flex min-h-0 flex-1 flex-row gap-1 overflow-x-auto overflow-y-hidden"
    : isResponsive
      ? "flex gap-1 overflow-x-auto md:flex-col md:gap-1.5 md:overflow-visible"
      : fillContainer
        ? "flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto pr-0.5"
        : "flex flex-col gap-1.5";
  const tileShellClass = isRowLayout
    ? "h-full min-w-[112px] flex-[1_0_132px]"
    : isResponsive
      ? soloTile
        ? "h-[116px] w-full shrink-0 md:h-auto"
        : duoTiles
          ? "h-[108px] min-w-0 flex-1 md:h-auto md:w-full md:flex-none"
          : "h-[100px] w-[136px] shrink-0 md:h-auto md:w-full"
      : "w-full";

  return (
    <div className={rootClass}>
      <div className={listClass}>
        {allTiles.map((tile) => (
          <div key={tile.key} className={tileShellClass}>
            <CallTile
              stream={tile.stream}
              username={tile.username}
              isLocal={tile.isLocal}
              isInCall={tile.isInCall}
              isMuted={tile.isMuted}
              isCameraOff={tile.isCameraOff}
              avatarUrl={tile.avatarUrl}
              size={compact ? "sm" : "md"}
              fill={isRowLayout}
              responsiveFill={isResponsive}
            />
          </div>
        ))}
      </div>

      {showControls && iAmOn && (
        <div className="flex items-center justify-center gap-2">
          <button
            type="button"
            onClick={pressMic}
            disabled={isJoining}
            className={`${btnBase} ${!me.isMuted ? activeBtn : offBtn}`}
            aria-label={t(!me.isMuted ? "muteMic" : "unmuteMic")}
            title={t(!me.isMuted ? "muteMic" : "unmuteMic")}
          >
            {!me.isMuted ? <LuMic size={14} /> : <LuMicOff size={14} />}
          </button>
          <button
            type="button"
            onClick={pressCamera}
            disabled={isJoining}
            className={`${btnBase} ${!me.isCameraOff ? activeBtn : offBtn}`}
            aria-label={t(!me.isCameraOff ? "turnCameraOff" : "turnCameraOn")}
            title={t(!me.isCameraOff ? "turnCameraOff" : "turnCameraOn")}
          >
            {!me.isCameraOff ? <LuVideo size={14} /> : <LuVideoOff size={14} />}
          </button>
        </div>
      )}
    </div>
  );

}

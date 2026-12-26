import { isMobile } from "react-device-detect";
import type { ReactNode } from "react";
import ProgressBar from "@/components/VideoPlayer/ProgressBar";
import PlayerControls from "@/components/VideoPlayer/PlayerControls";
import { ControlComponents } from "./Player";

interface ControlBarProps {
  showControls: boolean;
  progress: number;
  buffered: number;
  isBuffering: boolean;
  playing: boolean;
  muted: boolean;
  volume: number;
  duration: number;
  fullscreen: boolean;
  onSeekTo: (percent: number) => void;
  onSeekStart: () => void;
  onSeekEnd: (seekTime?: number, seekPercent?: number) => void;
  onPlayPause: () => void;
  onMuteToggle: () => void;
  onVolumeChange: (volume: number) => void;
  onFullscreenToggle: () => void;
  onHidingFullControls: () => void;
  formatTime: (seconds: number) => string;
  hideControls: ControlComponents[];
  onUserActivity?: () => void;
  onOpenStore?: () => void;
  /** The in-room content picker — see PlayerControls. */
  showChangeContent?: boolean;
  onChangeContent?: () => void;
  /**
   * One more control from the page that mounts the player (the room's "Save moment"). Gets where the
   * film is, in seconds, or null when the player can't know (a live stream), and if it is full screen.
   */
  extraControl?: (positionSeconds: number | null, fullscreen: boolean) => ReactNode;
}

export const ControlBar = ({
  showControls, progress, buffered, isBuffering,
  playing, muted, volume, duration, fullscreen,
  onSeekTo, onSeekStart, onSeekEnd, onPlayPause,
  onMuteToggle, onVolumeChange, onFullscreenToggle,
  formatTime, hideControls = [], onUserActivity,
  onOpenStore, onHidingFullControls,
  showChangeContent, onChangeContent, extraControl,
}: ControlBarProps) => {
  const controlsVisibility = showControls
    ? "translate-y-0 opacity-100"
    : "pointer-events-none translate-y-3 opacity-0";
  const knowsPosition = Number.isFinite(duration) && duration > 0;
  const extra = extraControl?.(knowsPosition ? Math.max(0, Math.round((progress / 100) * duration)) : null, fullscreen);

  return (
    <div
      className={`absolute inset-x-0 bottom-0 z-30 px-3 pb-2 transition-all duration-300 ease-out sm:px-4 sm:pb-9 group-data-[mini=true]/film:px-2.5 group-data-[mini=true]/film:pb-2.5 ${controlsVisibility}`}
    >
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/65 via-black/25 to-transparent sm:h-32" />

        <ProgressBar
          progress={progress}
          buffered={buffered}
          isBuffering={isBuffering}
          seekTo={onSeekTo}
          handleSeekStart={onSeekStart}
          handleSeekEnd={onSeekEnd}
          duration={duration}
          showTime={!hideControls.includes(ControlComponents.DURATION)}
          showFullscreen={!hideControls.includes(ControlComponents.FULLSCREEN)}
          showStore={!hideControls.includes(ControlComponents.STORE)}
          showProgressBar={!hideControls.includes(ControlComponents.PROGRESS)}
          onHiddingFullControls={onHidingFullControls}
          fullscreen={fullscreen}
          onFullscreenToggle={onFullscreenToggle}
          onUserActivity={onUserActivity}
          onOpenStore={onOpenStore}
          showChangeContent={showChangeContent}
          onChangeContent={onChangeContent}
          showHidingControlsBtn={!hideControls.includes(ControlComponents.HIDE_CONTROLS)}
          extra={isMobile && extra}
        />

      <PlayerControls
        playing={playing}
        muted={muted}
        volume={volume}
        progress={progress}
        duration={duration}
        fullscreen={fullscreen}
        onPlayPause={onPlayPause}
        onMuteToggle={onMuteToggle}
        onVolumeChange={onVolumeChange}
        onFullscreenToggle={onFullscreenToggle}
        onOpenStore={onOpenStore}
        showStore={!hideControls.includes(ControlComponents.STORE)}
        showChangeContent={showChangeContent}
        onChangeContent={onChangeContent}
        formatTime={formatTime}
        hideControls={hideControls}
        showHidingControlsBtn={!hideControls.includes(ControlComponents.HIDE_CONTROLS)}
        onHiddingFullControls={onHidingFullControls}
        extra={!isMobile && extra}
      />
    </div>
  );
};

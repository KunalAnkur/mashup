import type { ReactNode } from "react";
import { isMobile } from "react-device-detect";
import { ControlComponents } from "./Player";
// AFFILIATE GIFT (disabled) — FaStore was only used by the commented-out store button.
import { FaPlay, FaPause, FaVolumeMute, FaVolumeUp, FaExpandAlt, FaCompressAlt } from "react-icons/fa"
import { LuLayoutGrid } from "react-icons/lu"
import { MdPlayDisabled } from "react-icons/md";

interface PlayerControlsProps {
    playing: boolean;
    muted: boolean;
    volume: number;
    progress: number;
    duration: number;
    fullscreen: boolean;
    showStore: boolean;
    /**
     * The in-room content picker, as a player control rather than something floating over
     * the video. Optional and off unless a caller passes both, so every existing mount of
     * this player is unchanged.
     */
    showChangeContent?: boolean;
    onChangeContent?: () => void;
    onPlayPause: () => void;
    onMuteToggle: () => void;
    onVolumeChange: (volume: number) => void;
    onFullscreenToggle: () => void;
    onOpenStore?: () => void;
    onHiddingFullControls?: () => void;
    formatTime: (seconds: number) => string;
    hideControls: ControlComponents[];
    showHidingControlsBtn?: boolean
    /**
     * One more control from the page that mounts the player (the room's "Save moment"), next to
     * volume. Shown on phones too, as its own pill. Gets where the film is, in seconds, or null
     * when the player can't know (a live stream).
     */
    extraControl?: (positionSeconds: number | null) => ReactNode;
}

const CtrlBtn = ({
    onClick,
    title,
    children,
    className = "",
    active = false,
}: {
    onClick: () => void;
    title: string;
    children: ReactNode;
    className?: string;
    active?: boolean;
}) => (
    <button
        type="button"
        onClick={onClick}
        title={title}
        aria-label={title}
        className={`flex h-7 w-7 items-center justify-center rounded-xl text-white/90 transition-all duration-150 active:scale-95 sm:h-8 sm:w-8 ${className}`}
    >
        {children}
    </button>
);

const PlayerControls = ({
    playing,
    muted,
    volume,
    progress,
    duration,
    fullscreen,
    // AFFILIATE GIFT (disabled) — unused while the store button is commented out. The prop
    // stays on PlayerControlsProps so ControlBar can keep passing it.
    // showStore = true,
    onPlayPause,
    onMuteToggle,
    onVolumeChange,
    onFullscreenToggle,
    formatTime,
    hideControls,
    onHiddingFullControls,
    showHidingControlsBtn = true,
    showChangeContent = false,
    onChangeContent,
    extraControl,
    // AFFILIATE GIFT (disabled)
    // onOpenStore
}: PlayerControlsProps) => {
    const currentTime = formatTime((progress / 100) * duration || 0);
    const knowsPosition = Number.isFinite(duration) && duration > 0;
    const extra = extraControl?.(knowsPosition ? Math.max(0, Math.round((progress / 100) * duration)) : null);
    const totalTime = formatTime(duration || 0);

    const showPlay = !isMobile && !hideControls.includes(ControlComponents.PLAY);
    const showDuration = !isMobile && !hideControls.includes(ControlComponents.DURATION);
    const showVolume = !isMobile && !hideControls.includes(ControlComponents.VOLUME);
    const showFullscreen = !isMobile && !hideControls.includes(ControlComponents.FULLSCREEN);
    // Desktop only, like every other control in this pill: on mobile, ProgressBar's row above
    // the seek bar already carries change-content and hide-controls, and letting them through
    // here put a second copy of both in a pill under the seek bar.
    // Counted in hasRightPill so the pill still appears for a player that has nothing else in
    // it — an audio-only or chromeless mount would otherwise drop this control silently.
    const canChangeContent = !isMobile && showChangeContent && !!onChangeContent;
    const showHideControls = !isMobile && showHidingControlsBtn;
    const hasRightPill = showVolume || showFullscreen || canChangeContent;
    return (
        <div className=" flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
                {showPlay && (
                    <div className="rounded-2xl bg-black/30 px-1 py-1 backdrop-blur-lg shadow-[0_8px_22px_rgba(0,0,0,0.35)]">
                        <CtrlBtn onClick={onPlayPause} title={playing ? "Pause" : "Play"} active={playing}>
                            {playing ? <FaPause size={15} /> : <FaPlay size={15} />}
                        </CtrlBtn>
                    </div>
                )}

                {showDuration && (
                    <div className="rounded-2xl bg-black/30 px-3 py-[10.25px] text-[13px] font-medium text-white/90 backdrop-blur-md shadow-[0_8px_22px_rgba(0,0,0,0.25)]">
                        <span className="tabular-nums">{currentTime}</span>
                        <span className="mx-1 text-white/50 group-data-[mini=true]/film:hidden">/</span>
                        <span className="tabular-nums text-white/75 group-data-[mini=true]/film:hidden">{totalTime}</span>
                    </div>
                )}
            </div>
            {/* AFFILIATE GIFT (disabled) — the store button that opened ProductBottomSheet.
                The showStore prop and ControlComponents.STORE are left wired up so this is a
                one-line restore. */}
            {/* {!isMobile && showStore && <button onClick={() => onOpenStore?.()} className="z-50 cursor-pointer gap-2  absolute left-1/2 -translate-x-1/2 rounded-2xl bg-black/30 h-[40px] w-[40px] flex justify-center items-center font-medium text-white/90 backdrop-blur-md shadow-[0_8px_22px_rgba(0,0,0,0.25)]">
                <FaStore />
            </button>} */}
            {(hasRightPill || extra) && (
                <div className="ms-auto flex items-center gap-2">
                {/* `mini` = the film is small because the faces are big (Swap): only what fits stays. */}
                {extra && <div className="contents group-data-[mini=true]/film:hidden">{extra}</div>}
                {hasRightPill && (
                <div className="flex items-center gap-2 rounded-2xl bg-black/30 px-2 py-1 backdrop-blur-lg shadow-[0_8px_22px_rgba(0,0,0,0.35)]">
                    {showVolume && (
                        <div className="group/vol flex items-center hover:pl-2 gap-2">
                            <div className="relative hidden h-4 w-0 cursor-pointer items-center overflow-hidden transition-[width] duration-200 ease-in-out group-hover/vol:w-16 md:flex">
                                {/* Track background */}
                                <div className="absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2 rounded-full bg-white/35">
                                    {/* Fill */}
                                    <div
                                        className="absolute inset-y-0 left-0 rounded-full bg-white"
                                        style={{ width: `${muted ? 0 : volume * 100}%` }}
                                    >
                                        {/* Thumb dot */}
                                        <div className="absolute right-0 top-1/2 h-2 w-2 -translate-y-1/2 translate-x-1/2 rounded-full bg-white" />
                                    </div>
                                </div>
                                {/* Full-height input for easy grabbing */}
                                <input
                                    type="range"
                                    min="0"
                                    max="1"
                                    step="0.01"
                                    value={muted ? 0 : volume}
                                    onChange={(event) => onVolumeChange(parseFloat(event.target.value))}
                                    className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                                    aria-label="Volume"
                                />
                            </div>
                            <CtrlBtn onClick={onMuteToggle} title={muted ? "Unmute" : "Mute"}>
                                {muted ? <FaVolumeMute size={18} /> : <FaVolumeUp size={18} />}
                            </CtrlBtn>
                        </div>
                    )}

                    {showHideControls && <CtrlBtn onClick={() => onHiddingFullControls?.()} title={"Hide controls"} className="group-data-[mini=true]/film:hidden">
                        <MdPlayDisabled size={24} />
                    </CtrlBtn>}

                    {canChangeContent && (
                        <CtrlBtn onClick={() => onChangeContent?.()} title="Change content" className="group-data-[mini=true]/film:hidden">
                            <LuLayoutGrid size={17} />
                        </CtrlBtn>
                    )}

                    {showFullscreen && (
                        <CtrlBtn onClick={onFullscreenToggle} title={fullscreen ? "Exit fullscreen" : "Fullscreen"}>
                            {fullscreen ? <FaCompressAlt size={18} /> : <FaExpandAlt size={18} />}
                        </CtrlBtn>
                    )}
                </div>
                )}
                </div>
            )}
        </div>
    );
};

export default PlayerControls;
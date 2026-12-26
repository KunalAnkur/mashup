import React, { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { isMobile } from "react-device-detect";
import { useTranslations } from "@/i18n/I18nProvider";
import { formatVideoTime } from "@/utils/timeFormatter";
import { CgArrowsExpandLeft, CgCompressLeft } from "react-icons/cg";
import { LuLayoutGrid } from "react-icons/lu";
// AFFILIATE GIFT (disabled)
// import { FaStore } from "react-icons/fa";
import { MdPlayDisabled } from "react-icons/md";
interface ProgressBarProps {
    progress: number;
    buffered: number;
    isBuffering: boolean;
    seekTo: (percent: number) => void;
    handleSeekStart: () => void;
    handleSeekEnd: (seekTime?: number, seekPercent?: number) => void;
    duration: number;
    showStore: boolean;
    /** See PlayerControls — the in-room content picker, as a player control. */
    showChangeContent?: boolean;
    onChangeContent?: () => void;
    showTime?: boolean;
    showHidingControlsBtn?: boolean;
    showFullscreen?: boolean;
    showProgressBar?: boolean;
    fullscreen?: boolean;
    onOpenStore?: () => void;
    onFullscreenToggle?: () => void;
    onUserActivity?: () => void;
    onHiddingFullControls?: () => void;
    /** One more control in the row above the seek bar, phones only. */
    extra?: ReactNode;
}

const ProgressBar: React.FC<ProgressBarProps> = ({
    progress,
    buffered,
    isBuffering,
    seekTo,
    handleSeekStart,
    handleSeekEnd,
    duration,
    showTime = false,
    showFullscreen = false,
    // AFFILIATE GIFT (disabled) — unused while the store button is commented out. The prop
    // stays on ProgressBarProps so ControlBar can keep passing it.
    // showStore = false,
    showChangeContent = false,
    onChangeContent,
    showHidingControlsBtn = true,
    showProgressBar = true,
    fullscreen = false,
    onFullscreenToggle,
    onUserActivity,
    // AFFILIATE GIFT (disabled)
    // onOpenStore,
    onHiddingFullControls,
    extra
}) => {
    const tRoom = useTranslations("room");
    const progressBarRef = useRef<HTMLDivElement | null>(null);
    const [isDragging, setIsDragging] = useState(false);
    const [dragPercent, setDragPercent] = useState<number | null>(null);
    const [hoverPosition, setHoverPosition] = useState<number | null>(null);
    const [hoverPercent, setHoverPercent] = useState(0);

    const getPercentFromClientX = useCallback((clientX: number) => {
        if (!progressBarRef.current) return 0;

        const rect = progressBarRef.current.getBoundingClientRect();
        if (rect.width <= 0) return 0;

        const x = Math.min(Math.max(clientX - rect.left, 0), rect.width);
        return (x / rect.width) * 100;
    }, []);

    const updateHover = useCallback((clientX: number) => {
        if (!progressBarRef.current) return;

        const rect = progressBarRef.current.getBoundingClientRect();
        if (rect.width <= 0) return;

        const x = Math.min(Math.max(clientX - rect.left, 0), rect.width);
        const tooltipX = Math.min(Math.max(x, 14), rect.width - 14);

        setHoverPosition(tooltipX);
        setHoverPercent((x / rect.width) * 100);
    }, []);

    const startDrag = useCallback((clientX: number) => {
        setIsDragging(true);
        handleSeekStart();
        onUserActivity?.();
        setDragPercent(getPercentFromClientX(clientX));
        updateHover(clientX);
    }, [getPercentFromClientX, handleSeekStart, onUserActivity, updateHover]);

    const stopDrag = useCallback(() => {
        if (!isDragging) return;
        const finalPercent = dragPercent;
        if (finalPercent !== null) {
            seekTo(finalPercent);
        }
        const finalSeekTime = finalPercent !== null ? duration * (finalPercent / 100) : undefined;
        handleSeekEnd(finalSeekTime, finalPercent ?? undefined);
        setIsDragging(false);
        setHoverPosition(null);
        if (dragPercent !== null) {
            setDragPercent(null);
        }
    }, [dragPercent, duration, handleSeekEnd, isDragging, seekTo]);

    const onDrag = useCallback((event: PointerEvent) => {
        if (!isDragging) return;
        onUserActivity?.();
        setDragPercent(getPercentFromClientX(event.clientX));
        updateHover(event.clientX);
    }, [getPercentFromClientX, isDragging, onUserActivity, updateHover]);

    const onMouseDrag = useCallback((event: MouseEvent) => {
        if (!isDragging) return;
        onUserActivity?.();
        setDragPercent(getPercentFromClientX(event.clientX));
        updateHover(event.clientX);
    }, [getPercentFromClientX, isDragging, onUserActivity, updateHover]);

    const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
        if (event.pointerType === "mouse" && event.button !== 0) return;
        event.preventDefault();
        event.currentTarget.setPointerCapture?.(event.pointerId);
        startDrag(event.clientX);
    };

    const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
        updateHover(event.clientX);
    };

    useEffect(() => {
        if (isDragging) {
            window.addEventListener("pointermove", onDrag);
            window.addEventListener("pointerup", stopDrag);
            window.addEventListener("pointercancel", stopDrag);
            window.addEventListener("mousemove", onMouseDrag);
            window.addEventListener("mouseup", stopDrag);
        }

        return () => {
            window.removeEventListener("pointermove", onDrag);
            window.removeEventListener("pointerup", stopDrag);
            window.removeEventListener("pointercancel", stopDrag);
            window.removeEventListener("mousemove", onMouseDrag);
            window.removeEventListener("mouseup", stopDrag);
        };
    }, [isDragging, onDrag, onMouseDrag, stopDrag]);

    const handleVisibility = isMobile
        ? "opacity-100"
        : "opacity-0 group-hover/progress:opacity-100";
    const displayProgress = isDragging && dragPercent !== null ? dragPercent : progress;

    // This row is the only home change-content has on mobile (PlayerControls' pill is
    // desktop-only), so it has to appear for it even on a player showing no time or fullscreen.
    const canChangeContent = showChangeContent && !!onChangeContent;
    const showTopRow = isMobile && (showTime || showFullscreen || canChangeContent);
    const currentTime = formatVideoTime((displayProgress / 100) * duration || 0);
    const totalTime = formatVideoTime(duration || 0);
    const topRowJustify = showTime || showFullscreen
        ? "justify-between"
        : showFullscreen
            ? "justify-end"
            : "justify-start";

    const handleFullscreenClick = (event: React.MouseEvent<HTMLButtonElement>) => {
        event.preventDefault();
        event.stopPropagation();
        onFullscreenToggle?.();
    };

    const handleFullscreenPointerDown = (event: React.PointerEvent<HTMLButtonElement>) => {
        event.preventDefault();
        event.stopPropagation();
    };

    return (
        <div className="flex flex-col gap-1 ">
            {showTopRow && (
                <div className={`flex items-center ${topRowJustify}`}>
                    {showTime ? (
                        <div className="rounded-xl bg-black/45 px-2.5 text-[12px] flex items-center h-[30px] font-medium text-white/90 backdrop-blur-sm">
                            <span className="tabular-nums">{currentTime}</span>
                            <span className="mx-1 text-white/50">/</span>
                            <span className="tabular-nums text-white/70">{totalTime}</span>
                        </div>
                    ): 
                        <div className="rounded-xl bg-black/45 px-2.5 h-[30px] flex items-center text-[12px] font-medium text-white/90 backdrop-blur-sm">
                        <span className="tabular-nums text-white/70">{tRoom("player.live")}</span>
                    </div>}
                    {/* AFFILIATE GIFT (disabled) — the store button that opened ProductBottomSheet. */}
                    {/* {showStore && <button onClick={() => onOpenStore?.()} className="z-50 cursor-pointer flex gap-2 items-center absolute left-1/2 -translate-x-1/2  rounded-full bg-black/30 p-2 text-[12px] font-medium text-white/90 backdrop-blur-sm">
                        <FaStore />
                    </button>} */}
                    <div className="flex gap-2 items-center">
                        {extra}
                        {canChangeContent && (
                            <button
                                type="button"
                                onClick={onChangeContent}
                                title={tRoom("addContentLabel")}
                                aria-label={tRoom("addContentLabel")}
                                className="flex h-8 w-8 items-center justify-center rounded-full bg-black/45 text-white/90 backdrop-blur-sm transition-transform active:scale-95"
                            >
                                <LuLayoutGrid size={13} />
                            </button>
                        )}
                        {showHidingControlsBtn && isMobile && <button
                        type="button"
                        onClick={onHiddingFullControls}
                        onPointerDown={handleFullscreenPointerDown}
                        title={tRoom("player.hideControls")}
                        aria-label={tRoom("player.hideControls")}
                        className="flex h-8 w-8 items-center justify-center rounded-full bg-black/45 text-white/90 backdrop-blur-sm transition-transform active:scale-95"
                    >
                        <MdPlayDisabled />
                    </button>}
                    {showFullscreen && (
                        <button
                            type="button"
                            onClick={handleFullscreenClick}
                            onPointerDown={handleFullscreenPointerDown}
                            title={tRoom(fullscreen ? "player.exitFullscreen" : "player.fullscreen")}
                            aria-label={tRoom(fullscreen ? "player.exitFullscreen" : "player.fullscreen")}
                            className="flex h-8 w-8 items-center justify-center rounded-full bg-black/45 text-white/90 backdrop-blur-sm transition-transform active:scale-95"
                        >
                                {fullscreen ? (
                                    <CgCompressLeft size={13} />
                                ) : (
                                    <CgArrowsExpandLeft size={13} />
                                )}
                        </button>
                    )}
                    </div>
                </div>
            )}

            {showProgressBar && <div
                ref={progressBarRef}
                className="group/progress relative h-6 cursor-pointer select-none touch-none sm:h-10"
                onPointerMove={handlePointerMove}
                onPointerLeave={() => !isDragging && setHoverPosition(null)}
                onPointerDown={handlePointerDown}
                onPointerUp={stopDrag}
                onPointerCancel={stopDrag}
            >
                {!isMobile && hoverPosition !== null && (
                    <div
                        className="pointer-events-none absolute bottom-full mb-2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-black/70 px-2 py-1 text-[11px] font-medium text-white/90 backdrop-blur-md"
                        style={{ left: hoverPosition }}
                    >
                        {formatVideoTime((hoverPercent / 100) * duration)}
                    </div>
                )}

                <div className="absolute left-0 right-0 top-1/2 h-[2px] -translate-y-1/2 rounded-full bg-white/35 transition-all duration-150 group-hover/progress:h-[3px]">
                    <div
                        className="absolute inset-y-0 left-0 rounded-full bg-white/45"
                        style={{ width: `${buffered}%` }}
                    />

                    {isBuffering && (
                        <div className="absolute inset-0 overflow-hidden rounded-full">
                            <div className="h-full w-[180%] animate-[shimmer_1.2s_linear_infinite] bg-[linear-gradient(105deg,transparent_20%,rgba(255,255,255,0.3)_48%,transparent_72%)]" />
                        </div>
                    )}

                    <div
                        className="absolute inset-y-0 left-0 rounded-full"
                        style={{
                            width: `${displayProgress}%`,
                            background: "linear-gradient(to right, #7c3aed, #ec4899)",
                        }}
                    >
                        <div
                            className={`absolute right-0 top-1/2 h-4 w-[2.5px] -translate-y-1/2 translate-x-1/2 rounded-full bg-white shadow-[0_0_8px_rgba(236,72,153,0.85)] transition-opacity duration-150 ${handleVisibility}`}
                        />
                    </div>
                </div>
            </div>}
        </div>
    );
};

export default ProgressBar;

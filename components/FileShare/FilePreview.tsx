"use client";

import { useEffect, useRef, useState } from "react";
import { LuClock, LuMusic, LuPlay } from "react-icons/lu";
import { useLocale, useTranslations } from "@/i18n/I18nProvider";
import { filmName } from "@/utils/filePlaylist";
import type { ExtendedFile } from "@/utils/filePersistence";
import { appStreamScreenArtSurfaceClass, appStreamScreenCheckClass } from "@/components/UI/classTokens";

/** "1 hr 42 min", or seconds for something under a minute. */
const formatLength = (seconds: number, locale: string) => {
  const unit = (value: number, name: "hour" | "minute" | "second") =>
    new Intl.NumberFormat(locale, { style: "unit", unit: name, unitDisplay: "short" }).format(value);
  if (seconds < 60) return unit(Math.max(1, Math.round(seconds)), "second");
  const minutes = Math.round(seconds / 60);
  const hours = Math.floor(minutes / 60);
  return [hours > 0 && unit(hours, "hour"), minutes % 60 > 0 && unit(minutes % 60, "minute")].filter(Boolean).join(" ");
};

interface FilePreviewProps {
  film: ExtendedFile;
  /** The browser cannot play this file: no picture, or it does not open at all. */
  onBroken: () => void;
  onPlayingChange: (playing: boolean) => void;
}

/** The chosen film, playable here before the room opens. Remount it per film (key). */
export const FilePreview = ({ film, onBroken, onPlayingChange }: FilePreviewProps) => {
  const tStream = useTranslations("stream");
  const locale = useLocale();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [length, setLength] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const url = URL.createObjectURL(film.file);
    video.src = url;
    return () => {
      video.removeAttribute("src");
      video.load();
      URL.revokeObjectURL(url);
    };
  }, [film.file]);

  const changePlaying = (next: boolean) => {
    setPlaying(next);
    onPlayingChange(next);
  };

  const handleMetadata = () => {
    const video = videoRef.current;
    if (!video) return;
    if (!film.onlyAudio && video.videoWidth === 0) {
      // The sound opens but the picture does not (often H.265): guests would see nothing.
      onBroken();
      return;
    }
    if (Number.isFinite(video.duration)) setLength(video.duration);
    // The very first frame of a film is usually black.
    if (!film.onlyAudio) video.currentTime = Math.min(1, video.duration * 0.1 || 0);
  };

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) video.play().catch(() => changePlaying(false));
    else video.pause();
  };

  return (
    <>
      {film.onlyAudio && (
        <div className={`absolute inset-0 flex justify-center pt-[12%] text-pink-200 ${appStreamScreenArtSurfaceClass}`}>
          <LuMusic className="text-5xl sm:text-6xl" />
        </div>
      )}
      <video
        ref={videoRef}
        playsInline
        preload="metadata"
        className={film.onlyAudio ? "hidden" : "h-full w-full object-contain"}
        onLoadedMetadata={handleMetadata}
        onError={(e) => {
          // Clearing the source on unmount also fires "error", without a source to blame.
          if (e.currentTarget.getAttribute("src")) onBroken();
        }}
        onPlay={() => changePlaying(true)}
        onPause={() => changePlaying(false)}
      />
      <button
        type="button"
        onClick={togglePlay}
        aria-label={playing ? tStream("filePause") : tStream("filePlay")}
        className="group absolute inset-0 flex items-center justify-center"
      >
        {!playing && (
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[rgba(12,10,15,0.7)] text-white transition-transform duration-200 group-hover:scale-105 sm:h-[88px] sm:w-[88px]">
            <LuPlay className="ml-1 fill-current text-3xl sm:text-4xl" />
          </span>
        )}
      </button>
      {!playing && (
        <div className="pointer-events-none absolute inset-x-3 top-3 flex gap-2 sm:inset-x-5 sm:top-5">
          <span className={`${appStreamScreenCheckClass} min-w-0`}>
            <span dir="auto" className="truncate">
              {filmName(film.file.name)}
            </span>
          </span>
          {length !== null && (
            <span className={`${appStreamScreenCheckClass} shrink-0`}>
              <LuClock />
              {formatLength(length, locale)}
            </span>
          )}
        </div>
      )}
    </>
  );
};

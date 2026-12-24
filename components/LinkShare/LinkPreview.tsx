"use client";

import { useState } from "react";
import ReactPlayer from "react-player";
import { LuPlay } from "react-icons/lu";
import { useTranslations } from "@/i18n/I18nProvider";
import { urlName } from "@/types/ModalTypes/urlUtils";
import { appStreamScreenArtSurfaceClass, appStreamScreenCheckClass } from "@/components/UI/classTokens";
import { SiteIcon, siteName } from "./LinkShareArt";
import type { SharedLink } from "./useSharedLinks";

interface LinkPreviewProps {
  link: SharedLink;
  /** The site refuses to play it here, or the file does not open. */
  onBroken: () => void;
}

/** The chosen video: its picture, and the real player after a tap. Remount it per link (key). */
export const LinkPreview = ({ link, onBroken }: LinkPreviewProps) => {
  const tStream = useTranslations("stream");
  const [playing, setPlaying] = useState(false);
  const [pictureFailed, setPictureFailed] = useState(false);
  const thumbnail = pictureFailed ? null : link.metadata?.thumbnail;

  if (playing) {
    return (
      <ReactPlayer
        url={link.url}
        playing
        controls
        width="100%"
        height="100%"
        className="absolute inset-0"
        onError={(error) => {
          // The browser only wants one more tap, on the player itself.
          if (error?.name === "NotAllowedError" || error?.name === "AbortError") return;
          onBroken();
        }}
      />
    );
  }

  return (
    <>
      <div className={`absolute inset-0 ${appStreamScreenArtSurfaceClass}`}>
        {thumbnail && (
          // Any site's own picture: next/image only loads sites from a fixed list.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={thumbnail} alt="" onError={() => setPictureFailed(true)} className="h-full w-full object-cover" />
        )}
      </div>
      <button
        type="button"
        onClick={() => setPlaying(true)}
        aria-label={tStream("filePlay")}
        className="group absolute inset-0 flex items-center justify-center"
      >
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[rgba(12,10,15,0.7)] text-white transition-transform duration-200 group-hover:scale-105 sm:h-[88px] sm:w-[88px]">
          <LuPlay className="ms-1 fill-current text-3xl sm:text-4xl" />
        </span>
      </button>
      <div className="pointer-events-none absolute inset-x-3 top-3 flex gap-2 sm:inset-x-5 sm:top-5">
        <span className={`${appStreamScreenCheckClass} min-w-0`}>
          <span dir="auto" className="truncate">
            {link.metadata?.title || urlName(link.url)}
          </span>
        </span>
        <span className={`${appStreamScreenCheckClass} max-w-[45%] shrink-0`}>
          <SiteIcon platformId={link.platformId} />
          <span dir="ltr" className="truncate">
            {siteName(link.platformId, link.url)}
          </span>
        </span>
      </div>
    </>
  );
};

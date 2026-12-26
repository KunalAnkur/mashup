"use client";

import { useEffect, useRef, type RefObject } from "react";
import { useSelector } from "react-redux";
import { getCatalogEntry } from "@movmash/arcade-client";
import type { RootState } from "@/lib/store";
import { coverOf } from "@/components/Games/cover";
import { useI18n } from "@/i18n/I18nProvider";
import { useIsDesktopRoom } from "./useIsDesktopRoom";

/** One picture melts into the next for this long, and then the next one is taken. */
const FADE_MS = 1400;

const washClass = "absolute inset-0 h-full w-full [filter:saturate(1.2)]";

/**
 * The film's own colours behind the whole room (computers, and a game on a phone).
 *
 * Every FADE_MS the playing <video> is drawn very small on the hidden one of two canvases, which
 * then fades in (or out) over the other. The browser does the fading, so the colours never jump,
 * not even at a cut, and it costs next to nothing. A slow drift keeps them flowing in between.
 * Nothing is read back from a canvas, which is why a film from another site works too. A YouTube
 * or Vimeo player cannot be drawn: there the cover picture gives the colours. A game uses its
 * cover. With nothing on, the page is as dark as the rest of the site.
 */
export default function RoomBackdrop({ stageRef, active }: { stageRef: RefObject<HTMLElement | null>; active: boolean }) {
  const lowerRef = useRef<HTMLCanvasElement>(null);
  const upperRef = useRef<HTMLCanvasElement>(null);
  // Kept between films, so a new film melts in as well: null = nothing drawn yet.
  const upperShownRef = useRef<boolean | null>(null);
  const fadeStartRef = useRef(0);
  const desktop = useIsDesktopRoom();
  const { locale } = useI18n();
  const content = useSelector((state: RootState) => state.room.playlist.find((item) => item.selected) ?? null);

  // A phone's film fills its width and leaves nothing to colour; a game leaves plenty.
  const shown = desktop || content?.type === "activity";

  let cover: string | null = null;
  if (content?.type === "activity") {
    const entry = getCatalogEntry(content.link, { locale });
    cover = entry ? (coverOf(entry.presentation)?.src ?? null) : null;
  } else if (content?.source === "url") {
    cover = content.metadata?.thumbnail ?? null;
  }

  useEffect(() => {
    const lower = lowerRef.current;
    const upper = upperRef.current;
    if (!lower || !upper || !shown || !active) return;

    const small = document.createElement("canvas");
    small.width = 16;
    small.height = 9;
    const smallContext = small.getContext("2d");
    if (!smallContext) return;

    let image: HTMLImageElement | null = null;
    if (cover) {
      image = new Image();
      image.src = cover;
    }

    const draw = () => {
      // Never draw on a canvas that is still fading: that would be a jump.
      if (document.hidden || performance.now() - fadeStartRef.current < FADE_MS) return;
      const video = stageRef.current?.querySelector("video");
      const source =
        video && video.readyState >= 2 && video.videoWidth > 0
          ? video
          : image?.complete && image.naturalWidth > 0
            ? image
            : null;
      if (!source) return;
      try {
        smallContext.imageSmoothingQuality = "high";
        smallContext.drawImage(source, 0, 0, small.width, small.height);
        const paint = (canvas: HTMLCanvasElement) => {
          const context = canvas.getContext("2d");
          if (!context) return;
          context.imageSmoothingQuality = "high";
          context.drawImage(small, 0, 0, canvas.width, canvas.height);
        };
        if (upperShownRef.current === null) {
          paint(lower);
          upperShownRef.current = false;
          return;
        }
        paint(upperShownRef.current ? lower : upper);
        upperShownRef.current = !upperShownRef.current;
        fadeStartRef.current = performance.now();
        upper.style.opacity = upperShownRef.current ? "1" : "0";
      } catch {
        // A frame that cannot be drawn: keep the colours we have.
      }
    };
    if (image) image.onload = draw;
    draw();
    const timer = setInterval(draw, FADE_MS + 40);
    return () => {
      clearInterval(timer);
      if (image) image.onload = null;
    };
  }, [stageRef, cover, shown, active, content?.id]);

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden bg-primaryDark [:fullscreen_&]:hidden ${shown ? "" : "hidden"}`}
    >
      <div className={`absolute -inset-[12%] transition-opacity duration-700 motion-safe:animate-[roomDrift_26s_ease-in-out_infinite_alternate] ${active ? "opacity-100" : "opacity-0"}`}>
        <canvas ref={lowerRef} width={64} height={36} className={washClass} />
        <canvas
          ref={upperRef}
          width={64}
          height={36}
          className={`${washClass} transition-opacity ease-linear`}
          style={{ opacity: 0, transitionDuration: `${FADE_MS}ms` }}
        />
      </div>
      <div
        className={`absolute inset-0 bg-[linear-gradient(90deg,rgba(9,9,12,0.5),rgba(9,9,12,0.58)_60%,rgba(9,9,12,0.7))] transition-opacity duration-700 ${active ? "opacity-100" : "opacity-0"}`}
      />
    </div>
  );
}

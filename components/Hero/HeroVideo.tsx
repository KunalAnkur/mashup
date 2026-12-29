"use client";

import { useEffect, useRef, useState } from "react";

import { heroArtClass } from "@/components/UI/classTokens";

/** Nobody waits longer than this for the next slide, however long the clip is. */
const LONGEST_MS = 20_000;

/** `navigator.connection` exists in Chromium only; without it the clip is allowed. */
interface Connection {
  saveData?: boolean;
  effectiveType?: string;
}

/** The clip is a few megabytes of decoration: not on a slow line, nor for who asked for less. */
function clipIsWelcome(): boolean {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  const line = (navigator as Navigator & { connection?: Connection }).connection;
  return !line?.saveData && (!line?.effectiveType || line.effectiveType === "4g");
}

interface HeroVideoProps {
  id: string;
  src: string;
  /** Its slide is the one in front. */
  active: boolean;
  /** Called when the clip really plays, with how long it runs. */
  onPlaying: (id: string, ms: number) => void;
}

/**
 * A silent clip over a slide's picture.
 *
 * Nothing is downloaded until the slide is in front and the page has finished loading, and the
 * picture stays underneath: it is what people see before the clip starts, and all they see when
 * it never does (iPhone in low power mode, a broken file, a slow line).
 */
export function HeroVideo({ id, src, active, onPlaying }: HeroVideoProps) {
  const ref = useRef<HTMLVideoElement>(null);
  const [wanted, setWanted] = useState(false);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    if (!active || wanted || !clipIsWelcome()) return;
    const want = () => setWanted(true);
    if (document.readyState === "complete") {
      want();
      return;
    }
    window.addEventListener("load", want, { once: true });
    return () => window.removeEventListener("load", want);
  }, [active, wanted]);

  useEffect(() => {
    const video = ref.current;
    if (!video || !wanted) return;
    if (!active) {
      video.pause();
      return;
    }
    // React does not write `muted` into the page, and phones only start a clip that is.
    video.muted = true;
    video.play().catch(() => {
      // Refused (low power mode): the picture stays.
    });
  }, [active, wanted]);

  if (!wanted) return null;

  return (
    <video
      ref={ref}
      src={src}
      muted
      loop
      playsInline
      disablePictureInPicture
      disableRemotePlayback
      preload="auto"
      aria-hidden="true"
      tabIndex={-1}
      onPlaying={(event) => {
        setShown(true);
        const ms = event.currentTarget.duration * 1000;
        if (Number.isFinite(ms) && ms > 0) onPlaying(id, Math.min(ms, LONGEST_MS));
      }}
      onError={() => setShown(false)}
      className={`${heroArtClass} object-cover transition-opacity duration-700 ${shown ? "opacity-100" : "opacity-0"}`}
    />
  );
}

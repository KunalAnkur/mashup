"use client";

import type { ReactNode } from "react";
import { roomArt } from "@/constants/assets";
import {
  roomEmptyAccentClass,
  roomEmptyArtClass,
  roomEmptyBodyClass,
  roomEmptyClass,
  roomEmptyTitleClass,
} from "@/components/UI/classTokens";
import { useIsDesktopRoom } from "./useIsDesktopRoom";

/** One quiet screen for every "nothing is playing" moment. The picture is for computers: a phone has no room for it. */
export function RoomEmptyScreen({
  art,
  title,
  accent,
  body,
  children,
}: {
  art: keyof typeof roomArt;
  title?: string;
  /** The coloured end of the title: "Your playlist is" + "empty." */
  accent?: string;
  body?: ReactNode;
  children?: ReactNode;
}) {
  const desktop = useIsDesktopRoom();
  return (
    <div className={roomEmptyClass}>
      {/* `my-auto` instead of centring, so a tall screen in a short window can still be scrolled to its top. */}
      <div className="my-auto flex w-full flex-col items-center py-2">
        {desktop && (
          // eslint-disable-next-line @next/next/no-img-element -- small, already sized, see-through webp
          <img src={roomArt[art]} alt="" width={720} height={600} className={roomEmptyArtClass} />
        )}
        {title && (
          <h1 className={roomEmptyTitleClass}>
            {title} {accent && <span className={roomEmptyAccentClass}>{accent}</span>}
          </h1>
        )}
        {body && <p className={roomEmptyBodyClass}>{body}</p>}
        {children}
      </div>
    </div>
  );
}

/** Small moving bars under "Setting up" and "Starts shortly". */
export const RoomEmptyWave = () => (
  <div className="mt-6 flex h-7 max-md:mt-4 items-center gap-1.5" aria-hidden="true">
    {[12, 22, 28, 18, 10].map((height, index) => (
      <span
        key={index}
        className="w-1 rounded-full bg-gradient-to-b from-rose-400 to-fuchsia-400 motion-safe:animate-pulse"
        style={{ height, animationDelay: `${index * 0.15}s` }}
      />
    ))}
  </div>
);

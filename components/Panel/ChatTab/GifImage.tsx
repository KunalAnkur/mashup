"use client";

import { useState } from "react";
import type { ChatGif } from "@/types/chatTypes";

/** A GIF in a message, at most `max` px wide and high. Its space is there before the picture is. */
export const GifImage = ({ gif, max = 200 }: { gif: ChatGif; max?: number }) => {
  const [failed, setFailed] = useState(false);
  const width = Math.round(gif.width * Math.min(max / gif.width, max / gif.height));

  return (
    <picture
      className="block max-w-full overflow-hidden rounded-2xl bg-white/[0.07]"
      style={{ width, aspectRatio: `${gif.width} / ${gif.height}` }}
    >
      {failed ? (
        <span className="flex h-full w-full items-center justify-center text-sm font-semibold text-white/60">GIF</span>
      ) : (
        <>
          <source media="(prefers-reduced-motion: reduce)" srcSet={gif.still} />
          {/* Straight from KLIPY: their rules do not allow a copy, which next/image would make. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={gif.url}
            alt={gif.title || "GIF"}
            width={gif.width}
            height={gif.height}
            loading="lazy"
            decoding="async"
            draggable={false}
            onError={() => setFailed(true)}
            className="h-full w-full object-cover"
          />
        </>
      )}
    </picture>
  );
};

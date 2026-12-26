"use client";

import { useEffect, useRef } from "react";
import { createVoiceMeter } from "./voiceLevel";

/**
 * A live sound wave: it rises from the middle when one of these people talks and rests as a line
 * of dots when nobody does. Moved outside React, so a voice never re-renders the room.
 */
export default function VoiceWave({
  streams,
  bars,
  className = "",
}: {
  streams: MediaStream[];
  bars: number;
  className?: string;
}) {
  const rowRef = useRef<HTMLSpanElement>(null);
  const key = streams.map((stream) => stream.id).join(" ");
  const streamsRef = useRef(streams);
  useEffect(() => {
    streamsRef.current = streams;
  });

  useEffect(() => {
    const row = rowRef.current;
    if (!row) return;
    const meters = streamsRef.current.map(createVoiceMeter);
    const half = Math.ceil(bars / 2);
    // The newest loudness is in the middle and travels outwards.
    const history = new Array<number>(half + 1).fill(0);
    let level = 0;
    let last = 0;
    let frame = 0;

    const draw = (now: number) => {
      frame = requestAnimationFrame(draw);
      if (now - last < 45) return;
      last = now;
      const loud = Math.max(0, ...meters.map((meter) => meter.read()));
      level = loud > level ? loud : level * 0.78;
      history.unshift(level);
      history.length = half + 1;
      Array.from(row.children).forEach((bar, index) => {
        const away = Math.abs(index - (bars - 1) / 2);
        const heard = history[Math.min(half, Math.round(away))] * (1 - (away / half) * 0.45);
        // Neighbours differ a little, so it looks like a voice and not like a hill.
        const shape = 0.62 + 0.38 * Math.abs(Math.sin(index * 2.3 + now / 210));
        (bar as HTMLElement).style.transform = `scaleY(${Math.max(0.13, heard * shape).toFixed(3)})`;
      });
    };
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      meters.forEach((meter) => meter.stop());
    };
  }, [key, bars]);

  return (
    <span ref={rowRef} aria-hidden="true" className={`flex items-center justify-between ${className}`}>
      {Array.from({ length: bars }, (_, index) => (
        <span key={index} className="h-full w-[3px] shrink-0 origin-center rounded-full bg-current [transform:scaleY(0.13)]" />
      ))}
    </span>
  );
}

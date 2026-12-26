"use client";

import { useSyncExternalStore } from "react";

import { ROOM_WIDE_QUERY as QUERY } from "@/constants/roomLayout";

const subscribe = (onChange: () => void) => {
  const query = window.matchMedia(QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};

/** The same answer outside React, for something that happens once. */
export const isDesktopRoom = () => window.matchMedia(QUERY).matches;

/**
 * True where the room is the wide layout, the same as Tailwind's `room:` (false on the server).
 *
 * For what CSS cannot do: a call tile's <video> plays the other person's sound, so it may be
 * mounted in one place only. Two hidden-by-CSS copies would play it twice.
 */
export function useIsDesktopRoom(): boolean {
  return useSyncExternalStore(subscribe, () => window.matchMedia(QUERY).matches, () => false);
}

"use client";

import { useEffect, useState, useSyncExternalStore, type RefObject } from "react";
import { isMobile } from "react-device-detect";

const SIDEWAYS = "(orientation: landscape) and (max-height: 480px)";
const subscribe = (onChange: () => void) => {
  const query = window.matchMedia(SIDEWAYS);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};

/** A phone held sideways. The biggest ones are wide enough for the computer layout, but never tall enough. */
export function useSidewaysPhone(): boolean {
  const sideways = useSyncExternalStore(subscribe, () => window.matchMedia(SIDEWAYS).matches, () => false);
  return isMobile && sideways;
}

/** A browser bar that slides away changes the height too, but never by this much. */
const KEYBOARD_MIN_PX = 140;

/**
 * The part of the screen above the keyboard while someone types in the room on a phone, or null.
 *
 * Phone browsers do not shrink the page for the keyboard, they push all of it up, and the film with it.
 * The room takes exactly this space instead, so the film stays in sight over the message box.
 */
export function useSpaceOverKeyboard(rootRef: RefObject<HTMLElement | null>): { top: number; height: number } | null {
  const [space, setSpace] = useState<{ top: number; height: number } | null>(null);
  useEffect(() => {
    const view = window.visualViewport;
    if (!isMobile || !view) return;
    const measure = () => {
      const field = document.activeElement;
      const typing = !!field && !!rootRef.current?.contains(field) && field.matches("input, textarea");
      const open = typing && view.scale < 1.05 && document.documentElement.clientHeight - view.height > KEYBOARD_MIN_PX;
      const next = open ? { top: Math.round(view.offsetTop), height: Math.round(view.height) } : null;
      setSpace((now) => (now?.top === next?.top && now?.height === next?.height ? now : next));
    };
    view.addEventListener("resize", measure);
    view.addEventListener("scroll", measure);
    return () => {
      view.removeEventListener("resize", measure);
      view.removeEventListener("scroll", measure);
    };
  }, [rootRef]);
  return space;
}

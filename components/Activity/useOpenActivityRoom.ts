"use client";

import { useCallback } from "react";
import { useDispatch } from "react-redux";
import { useRouter } from "next/navigation";
import { getCatalogEntry } from "@movmash/arcade-client";

import { store } from "@/lib/store";
import { useI18n } from "@/i18n/I18nProvider";
import { setPlaylist, setRefers } from "@/lib/store/slices/roomSlice";
import type { Playlist } from "@/types/storeTypes";

/**
 * Opens a room with a game on the main surface.
 *
 * Reuses the room-creation flow `/sync` and `/stream` already use rather than adding a
 * second path: dispatch a playlist, set `refer`, and let `AuthGuard` create the room
 * and navigate. That gets the sign-in redirect, the guest-host prompt, and persistence
 * for free — and means an activity room is a normal room in every respect.
 *
 * The playlist holds one synthetic entry because `createRoomWithRefer` refuses an empty
 * one. Its `link` carries the game id, which is the only place the platform records
 * which game a room was opened for; nothing on the server reads it as anything but an
 * opaque string.
 */
export function useOpenActivityRoom() {
  const dispatch = useDispatch();
  const router = useRouter();
  const { locale } = useI18n();

  return useCallback(
    (gameId: string) => {
      // The game's name rides along like the room's own game picker sends it: Our space shows
      // "Maya is playing · Ludo" from it, and a night of it is saved under that name.
      const title = getCatalogEntry(gameId, { locale })?.title;
      const entry: Playlist = {
        id: crypto.randomUUID(),
        type: "activity",
        source: "game",
        link: gameId,
        selected: true,
        onlyAudio: false,
        metadata: title ? { title } : {},
      };

      dispatch(setPlaylist([entry]));
      dispatch(setRefers({ refer: true }));

      // From the store, not from a render: this may run right after somebody signed in.
      if (!store.getState().auth.isAuthenticated) {
        router.push("/login");
      }
      // Authenticated: AuthGuard creates the room and navigates.
    },
    [dispatch, router, locale],
  );
}

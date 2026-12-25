"use client";

import { LuLayoutGrid, LuPlay, LuRotateCcw } from "react-icons/lu";
import { useDispatch, useSelector } from "react-redux";
import type { RootState } from "@/lib/store";
import { setContentModal } from "@/lib/store/slices/roomSlice";
import { usePlaylistActions } from "@/hooks/usePlaylistActions";
import { useTranslations } from "@/i18n/I18nProvider";
import { contentName } from "@/utils/filePlaylist";
import {
  roomEmptyButtonRowClass,
  roomEmptyOverFilmClass,
  roomEmptyPrimaryButtonClass,
  roomEmptySecondaryButtonClass,
} from "@/components/UI/classTokens";
import { RoomEmptyScreen } from "./RoomEmptyScreen";
import { useIsDesktopRoom } from "./useIsDesktopRoom";

// A film change always loads paused, and in file rooms it brings a new Player, so "Play next" and
// "Play now" (RoomContentModal) leave their wish here. It lapses, so a film that never loads cannot start a later one.
const PLAY_NEXT_MS = 20000;
let playNextUntil = 0;

export function wantPlayNext() {
  playNextUntil = Date.now() + PLAY_NEXT_MS;
}

/** True once, for the first film that is ready after "Play next". */
export function takePlayNext() {
  const wanted = Date.now() < playNextUntil;
  playNextUntil = 0;
  return wanted;
}

/** "One more?" for the host on a computer. Under the player's controls, so those keep working. */
function FilmEndScreen({ onAgain }: { onAgain: () => void }) {
  const t = useTranslations("room.goodbye");
  const dispatch = useDispatch();
  const playlist = useSelector((state: RootState) => state.room.playlist);
  const { selectContent } = usePlaylistActions();
  const next = playlist[playlist.findIndex((item) => item.selected) + 1];
  const nextName = next && contentName(next);

  return (
    <div className={`${roomEmptyOverFilmClass} z-20`}>
      <RoomEmptyScreen
        art="tickets"
        title={t("endTitle")}
        accent={t("endAccent")}
        body={nextName ? <span className="line-clamp-2 [overflow-wrap:anywhere]">{t("endNext", { name: nextName })}</span> : t("endBody")}
      >
        <div className={roomEmptyButtonRowClass}>
          {next && (
            <button type="button" onClick={() => {
                wantPlayNext();
                selectContent(next.id);
              }} className={roomEmptyPrimaryButtonClass}>
              <LuPlay size={18} className="fill-current" aria-hidden="true" />
              {t("playNext")}
            </button>
          )}
          <button type="button" onClick={onAgain} className={next ? roomEmptySecondaryButtonClass : roomEmptyPrimaryButtonClass}>
            <LuRotateCcw size={18} aria-hidden="true" />
            {t("again")}
          </button>
          <button type="button" onClick={() => dispatch(setContentModal({ open: true }))} className={roomEmptySecondaryButtonClass}>
            <LuLayoutGrid size={18} aria-hidden="true" />
            {t("change")}
          </button>
        </div>
      </RoomEmptyScreen>
    </div>
  );
}

/** For Player's `endScreen`: undefined for guests and phones, where the end stays as it was. */
export function useFilmEndScreen(isHost: boolean) {
  const desktop = useIsDesktopRoom();
  return desktop && isHost ? (again: () => void) => <FilmEndScreen onAgain={again} /> : undefined;
}

"use client";

import { useEffect, useRef, useState } from "react";
import { LuUndo2 } from "react-icons/lu";
import { useSelector } from "react-redux";
import type { RootState } from "@/lib/store";
import { usePlaylistActions } from "@/hooks/usePlaylistActions";
import { useTranslations } from "@/i18n/I18nProvider";
import type { Playlist } from "@/types/storeTypes";
import { contentName } from "@/utils/filePlaylist";
import { filmNoteButtonClass, filmNoteClass, filmNoteWrapClass } from "@/components/UI/classTokens";
import { filmPlace, wantFilm, type FilmPlace } from "./filmMoments";

const UNDO_MS = 10000;
const isFilm = (item?: Playlist) => item?.source === "file" || item?.source === "url";

/**
 * A wrong tap in the middle of a film: one button goes back, to the same minute. For the host, after
 * a change from one film to another. A film that had ended has no place left, so nothing to undo.
 */
export default function FilmUndoNote({ isHost, hidden }: { isHost: boolean; hidden: boolean }) {
  const t = useTranslations("room.goodbye");
  const playlist = useSelector((state: RootState) => state.room.playlist);
  const { selectContent } = usePlaylistActions();
  const current = playlist.find((item) => item.selected);
  const [undo, setUndo] = useState<{ item: Playlist; place: FilmPlace } | null>(null);
  const lastRef = useRef(current);
  const goingBackRef = useRef(false);

  useEffect(() => {
    const last = lastRef.current;
    lastRef.current = current;
    if (!isHost || !last || last.id === current?.id) return;
    const wentBack = goingBackRef.current;
    goingBackRef.current = false;
    const place = filmPlace(last.id);
    const canUndo = !wentBack && place && isFilm(last) && isFilm(current) && playlist.some((item) => item.id === last.id);
    setUndo(canUndo ? { item: last, place } : null);
  }, [current, isHost, playlist]);

  useEffect(() => {
    if (!undo) return;
    const timer = setTimeout(() => setUndo(null), UNDO_MS);
    return () => clearTimeout(timer);
  }, [undo]);

  if (!undo || !current || hidden || !playlist.some((item) => item.id === undo.item.id)) return null;

  const goBack = () => {
    goingBackRef.current = true;
    wantFilm({ play: undo.place.playing, at: undo.place.seconds });
    selectContent(undo.item.id);
  };

  return (
    <div className={filmNoteWrapClass} role="status">
      <div className={`${filmNoteClass} ps-5`}>
        <b className="min-w-0 truncate font-bold">{t("nowOn", { name: contentName(current) })}</b>
        <button type="button" onClick={goBack} className={filmNoteButtonClass}>
          <LuUndo2 size={16} className="shrink-0 rtl:-scale-x-100" aria-hidden="true" />
          <span className="truncate">{t("backTo", { name: contentName(undo.item) })}</span>
        </button>
      </div>
    </div>
  );
}

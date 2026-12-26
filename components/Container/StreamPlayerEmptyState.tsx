"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Playlist } from "@/types/storeTypes";
import { ContentSelection } from "@/components/Panel/PlaylistTab/ContentSelection";
import { usePlaylistActions } from "@/hooks/usePlaylistActions";
import { useFileContext } from "@/context/FileContext";
import { useDispatch } from "react-redux";
import { setPlayerActive } from "@/lib/store/slices/roomSlice";
import { LuFolderPlus, LuPlay, LuPlus } from "react-icons/lu";
import { useRoomContext } from "@/context/RoomContext";
import { useTranslations } from "@/i18n/I18nProvider";
import { RoomEmptyScreen, RoomEmptyWave } from "@/components/Room/RoomEmptyScreen";
import { useIsDesktopRoom } from "@/components/Room/useIsDesktopRoom";
import { BrowserAsking, useReopenFile } from "@/components/FileShare/FileReopenCard";
import type { LockedFile } from "@/utils/filePersistence";
import { filePlaylistItem, filmName } from "@/utils/filePlaylist";
import { roomEmptyButtonRowClass, roomEmptyPrimaryButtonClass, roomEmptySecondaryButtonClass } from "@/components/UI/classTokens";

// ─── Types ────────────────────────────────────────────────────────────────────

type StreamPlayerEmptyStateProps = {
    isHost: boolean;
    hostLeft: boolean;
    playlist?: Playlist[];
    isInitialized: boolean;
};

/**
 *? ─── Main Component ───────────────────────────────────────────────────────────
 ** Render decision tree:
 ** 0. host's film needs a click    → <ReopenScreen /> (after a refresh)
 ** 1. isLoading === true           → "Opening your room"
 ** 2. hostLeft && !isHost          → "That was incredible."
 ** 3. isHost && playlist.length=0  → "Your playlist is empty."
 ** 4. isHost && playlist.length>0  → "Setting up your stream."
 ** 5. !isHost (viewer waiting)     → "Waiting for the host."
 *? ─────────────────────────────────────────────────────────────────────────────
 */
const StreamPlayerEmptyState = ({
    isHost,
    hostLeft,
    isInitialized,
    playlist = [],
}: StreamPlayerEmptyStateProps) => {
    const t = useTranslations("room.empty");
    const desktop = useIsDesktopRoom();
    const { participants } = useRoomContext();
    // Kept after the host has gone, so the goodbye can still say who left.
    const host = participants.find((person) => person.host);
    const currentHostName = (host?.name || host?.username || "").split(" ")[0];
    const [hostName, setHostName] = useState(currentHostName);
    if (currentHostName && currentHostName !== hostName) setHostName(currentHostName);
    const [isLoading, setIsLoading] = useState(true);

    const isHostWithoutPlaylist = isHost && playlist.length === 0;
    const { addPlaylistContent, handleScreenShareStopped, replaceContent } = usePlaylistActions();
    const { lockedFiles, requestFilePicker, files, setFiles, removeFile } = useFileContext();
    const selectedItem = playlist.find((item) => item.selected);
    const lockedFilm = isHost && selectedItem?.source === "file" ? lockedFiles.find((f) => f.id === selectedItem.id) : undefined;
    const dispatch = useDispatch();
    useEffect(() => {
        dispatch(setPlayerActive(false));
        return () => {
            dispatch(setPlayerActive(true))
        }
    }, [dispatch, setPlayerActive])
    useEffect(() => {
        if (isHostWithoutPlaylist || (hostLeft && !isHost)) {
            setIsLoading(false);
            return;
        }
        const loaderTimer = setTimeout(() => setIsLoading(false), 2200);
        return () => {
            clearTimeout(loaderTimer);
        };
    }, [hostLeft, isHost, isHostWithoutPlaylist]);

    if (lockedFilm) {
        const chooseAnother = async () => {
            const [picked] = await requestFilePicker(true).catch(() => []);
            if (!picked) return;
            await removeFile(lockedFilm.id);
            await setFiles([...files.map((f) => ({ ...f, selected: false })), { ...picked, selected: true }]);
            replaceContent(
                lockedFilm.id,
                filePlaylistItem(
                    { id: picked.id, name: picked.file.name, onlyAudio: picked.onlyAudio },
                    { selected: true }
                )
            );
        };
        return <ReopenScreen key={lockedFilm.id} film={lockedFilm} onChooseAnother={chooseAnother} />;
    }

    const leftBody = hostName ? t("leftBy", { name: hostName }) : t("left");
    const waitBody = isInitialized ? t("readyBody") : hostName ? t("waitFor", { name: hostName }) : t("waitBody");

    if (isLoading) {
        return (
            <RoomEmptyScreen art="reel">
                <div className="h-1 w-[180px] overflow-hidden rounded-full bg-white/10" aria-hidden="true">
                    <div className="h-full w-full origin-left animate-[roomOpening_2.2s_ease-out_forwards] rounded-full bg-secondary rtl:origin-right" />
                </div>
                <p className="mt-4 text-[17px] text-dashTextDim max-md:text-sm" role="status">{t("opening")}</p>
            </RoomEmptyScreen>
        );
    }
    if (hostLeft && !isHost) {
        return (
            <RoomEmptyScreen art="popcorn" title={t("leftTitle")} accent={t("leftAccent")} body={`${leftBody} ${t("leftHint")}`}>
                <Link href="/" className={`${roomEmptyPrimaryButtonClass} mt-6 max-md:mt-4`}>
                    <LuPlus size={19} aria-hidden="true" />
                    {t("newRoom")}
                </Link>
            </RoomEmptyScreen>
        );
    }
    if (isHostWithoutPlaylist) {
        return (
            <RoomEmptyScreen art="seats" title={t("emptyTitle")} accent={t("emptyAccent")} body={t(desktop ? "emptyBody" : "emptyBodyPhone")}>
                <div className="mt-6 w-full max-w-[642px] max-md:mt-4 max-md:max-w-[340px]">
                    <ContentSelection variant="hero" onAddContent={addPlaylistContent} onScreenShareStopped={handleScreenShareStopped} />
                </div>
            </RoomEmptyScreen>
        );
    }
    if (isHost) {
        return (
            <RoomEmptyScreen art="projector" title={t("prepTitle")} accent={t("prepAccent")} body={t("prepBody")}>
                <RoomEmptyWave />
            </RoomEmptyScreen>
        );
    }
    return (
        <RoomEmptyScreen art="curtain" title={t("waitTitle")} accent={t("waitAccent")} body={waitBody}>
            {isInitialized && <RoomEmptyWave />}
        </RoomEmptyScreen>
    );
};

/** After a refresh, when the browser wants a click before it opens the film again. */
const ReopenScreen = ({ film, onChooseAnother }: { film: LockedFile; onChooseAnother: () => void }) => {
    const t = useTranslations("room.empty");
    const tStream = useTranslations("stream");
    const { reopen, isAsking } = useReopenFile();
    return (
        <RoomEmptyScreen
            art="reel"
            title={t("backTitle")}
            accent={t("backAccent")}
            body={<bdi className="line-clamp-2 break-words">{filmName(film.name)}</bdi>}
        >
            {isAsking && <BrowserAsking />}
            <div className={roomEmptyButtonRowClass}>
                <button type="button" onClick={() => reopen(film.id)} disabled={isAsking} className={roomEmptyPrimaryButtonClass}>
                    <LuPlay size={18} className="fill-current" aria-hidden="true" />
                    {tStream("fileOpenAgain")}
                </button>
                <button type="button" onClick={onChooseAnother} disabled={isAsking} className={roomEmptySecondaryButtonClass}>
                    <LuFolderPlus size={18} aria-hidden="true" />
                    {tStream("fileChooseAnother")}
                </button>
            </div>
        </RoomEmptyScreen>
    );
};

export default StreamPlayerEmptyState;

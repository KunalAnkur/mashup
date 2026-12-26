"use client";

import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import type { CatalogEntry } from "@movmash/arcade-client";
import { FaYoutube } from "react-icons/fa";
import { LuFolderOpen, LuGamepad2, LuLink, LuMonitor, LuX } from "react-icons/lu";

import Modal from "@/components/UI/Modal";
import { YouTubeBrowser } from "@/components/YouTube/YouTubeBrowser";
import { useFilmPicker } from "@/components/FileShare/useFilmPicker";
import { useSharedLinks } from "@/components/LinkShare/useSharedLinks";
import { useFileContext } from "@/context/FileContext";
import { useMediaStreamContext } from "@/context/MediaStreamContext";
import { useScreenShareQualityControl, useScreenShareSupport } from "@/hooks";
import { useDragAndDrop } from "@/hooks/ModalHooks/useDragAndDrop";
import type { usePlaylistActions } from "@/hooks/usePlaylistActions";
import { useTranslations } from "@/i18n/I18nProvider";
import { RootState } from "@/lib/store";
import type { YouTubeVideoCard } from "@/lib/store/api/youtubeApi";
import { setUpgradeSubscriptionModal } from "@/lib/store/slices/roomSlice";
import type { Playlist, RoomContentSection } from "@/types/storeTypes";
import { helper } from "@/utils";
import { removeFileHandle, type ExtendedFile } from "@/utils/filePersistence";
import { filePlaylistItem } from "@/utils/filePlaylist";
import { showError } from "@/utils/toast";
import {
  roomContentCloseClass,
  roomContentNavButtonClass,
  roomContentNavClass,
  roomContentOverlayClass,
  roomContentPanelClass,
} from "@/components/UI/classTokens";
import { wantFilm } from "./filmMoments";
import { FileSection } from "./content/FileSection";
import { GameSection } from "./content/GameSection";
import { LinkSection } from "./content/LinkSection";
import { ScreenSection } from "./content/ScreenSection";

interface RoomContentModalProps {
  open: boolean;
  onClose: () => void;
  onAddContent: ReturnType<typeof usePlaylistActions>["addPlaylistContent"];
}

/**
 * Everything the room can play, without leaving what is already playing. Each section looks and
 * works like its page (/youtube, /sync, /stream, /stream/screen, /games). On a phone it is a sheet
 * that opens right under the film.
 *
 * Every section hands its result to the same `onAddContent`, so a video added here is a video added
 * anywhere else, and guests receive it by the same broadcast.
 */
export function RoomContentModal({ open, onClose, onAddContent }: RoomContentModalProps) {
  const t = useTranslations("room");
  return (
    <Modal
      open={open}
      onClose={onClose}
      ariaLabel={t("addContentLabel")}
      overlayClassName={roomContentOverlayClass}
      panelClassName={roomContentPanelClass}
    >
      <ContentWindow onClose={onClose} onAddContent={onAddContent} />
    </Modal>
  );
}

/** Lives as long as the window is open: what was not used is let go when it closes. */
function ContentWindow({ onClose, onAddContent }: Omit<RoomContentModalProps, "open">) {
  const t = useTranslations("room");
  const tContent = useTranslations("room.content");
  const tCommon = useTranslations("common");
  const tStream = useTranslations("stream");
  const tToast = useTranslations("toast");
  const dispatch = useDispatch();
  const { host, roomId, playlist } = useSelector((state: RootState) => state.room);
  const openOn = useSelector((state: RootState) => state.room.settings.contentSection);
  const user = useSelector((state: RootState) => state.auth.user);
  const canScreenShare = !!useScreenShareSupport();
  const hasContent = playlist.length > 0;

  const [section, setSection] = useState<RoomContentSection>(openOn ?? "youtube");
  const [queue, setQueue] = useState<YouTubeVideoCard[]>([]);
  const shared = useSharedLinks(false);

  const add = (content: Playlist[], source: Playlist["source"], playNow = false) => {
    if (playNow) wantFilm({ play: true });
    if (content.length > 0) onAddContent(content, source, playNow);
    onClose();
  };

  // ── Films ──
  // They sit with the room's other files while they are looked at (that is what draws their small
  // pictures), and are forgotten again if the window closes without using them.
  const { files, setFiles, getThumbnail } = useFileContext();
  const { pickFiles, takeDropped, isPicking, input } = useFilmPicker();
  const [filmIds, setFilmIds] = useState<string[]>([]);
  const [filmId, setFilmId] = useState<string | null>(null);
  const films = filmIds.flatMap((id) => files.find((f) => f.id === id) ?? []);

  const forgetFilms = (ids: string[]) => {
    if (ids.length === 0) return;
    ids.forEach((id) => void removeFileHandle(id));
    void setFiles(files.filter((f) => !ids.includes(f.id)));
  };
  const latest = useRef({ files, setFiles, forgetFilms, filmIds });
  latest.current = { files, setFiles, forgetFilms, filmIds };
  const isOpenRef = useRef(false);

  const takeFilms = (picked: ExtendedFile[], replacing?: string) => {
    if (picked.length === 0) return;
    if (!isOpenRef.current) {
      picked.forEach((f) => void removeFileHandle(f.id));
      return;
    }
    setSection("file");
    if (replacing) void removeFileHandle(replacing);
    void latest.current.setFiles([...latest.current.files.filter((f) => f.id !== replacing), ...picked]);
    setFilmIds((ids) => [...ids.filter((id) => id !== replacing), ...picked.map((f) => f.id)]);
    setFilmId((current) => (current && current !== replacing ? current : picked[0].id));
  };

  const removeFilm = (id: string) => {
    forgetFilms([id]);
    setFilmIds((ids) => ids.filter((other) => other !== id));
  };

  const commitFilms = (chosen: ExtendedFile[], selectedId: string, playNow: boolean) => {
    // From here on they belong to the playlist.
    const chosenIds = chosen.map((f) => f.id);
    forgetFilms(filmIds.filter((id) => !chosenIds.includes(id)));
    latest.current.filmIds = [];
    setFilmIds([]);
    add(
      chosen.map((f) =>
        filePlaylistItem(
          { id: f.id, name: f.file.name, onlyAudio: f.onlyAudio },
          { selected: playNow && f.id === selectedId, thumbnail: getThumbnail(f.file) }
        )
      ),
      "file",
      playNow
    );
  };

  const { isDragging, dragHandlers } = useDragAndDrop((dataTransfer) => takeDropped(dataTransfer, takeFilms));

  // ── Screen ──
  // Captured here first, so the host sees what the others will get. What is already being shared
  // goes on until "Start watching".
  const { stream: liveStream, setStream, setScreenType } = useMediaStreamContext();
  const [capture, setCapture] = useState<{ stream: MediaStream; screenType: string | null } | null>(null);
  const [isChoosing, setIsChoosing] = useState(false);
  const [soundSkipped, setSoundSkipped] = useState(false);
  const { quality } = useScreenShareQualityControl(capture?.stream ?? null);
  const captureRef = useRef<MediaStream | null>(null);
  captureRef.current = capture?.stream ?? null;

  const shareScreen = async () => {
    if (!canScreenShare) return;
    setIsChoosing(true);
    try {
      const { mediaStream, screenType } = await helper.captureTabStream({ audioOnly: false, preferredDisplaySurface: "tab", quality });
      // Dismissed: whatever was picked before stays.
      if (!mediaStream) return;
      if (!isOpenRef.current) {
        mediaStream.getTracks().forEach((track) => track.stop());
        return;
      }
      captureRef.current?.getTracks().forEach((track) => track.stop());
      setSoundSkipped(false);
      setCapture({ stream: mediaStream, screenType });
    } catch (error) {
      const name = error instanceof Error ? error.name : undefined;
      if (name === "NotAllowedError" || name === "AbortError") return;
      console.error("Screen sharing error:", error);
      showError(tToast("screenSharingFailed"), tToast("checkPermissions"));
    } finally {
      setIsChoosing(false);
    }
  };

  // The browser's own "Stop sharing", while it is still only a preview.
  useEffect(() => {
    if (!capture) return;
    const tracks = capture.stream.getTracks();
    const onEnded = () => setCapture(null);
    tracks.forEach((track) => track.addEventListener("ended", onEnded));
    return () => tracks.forEach((track) => track.removeEventListener("ended", onEnded));
  }, [capture]);

  const startScreen = () => {
    if (!capture) return;
    const { stream, screenType } = capture;
    captureRef.current = null;
    setCapture(null);
    setStream(stream);
    setScreenType(screenType);
    // Replaced only now: the capture it takes over from has nothing else to stop it.
    if (liveStream && liveStream !== stream) liveStream.getTracks().forEach((track) => track.stop());
    const session = tStream("liveScreenSharingSession");
    add(
      [
        {
          id: stream.id,
          type: "stream",
          source: "screen",
          link: tStream("screenShare"),
          selected: true,
          onlyAudio: false,
          metadata: {
            title: tStream("screenShare"),
            description: screenType ? `${screenType}-${session}` : session,
            thumbnail: undefined,
            author: user?.name || user?.username || tCommon("you"),
          },
        },
      ],
      "screen"
    );
  };

  useEffect(() => {
    isOpenRef.current = true;
    return () => {
      isOpenRef.current = false;
      captureRef.current?.getTracks().forEach((track) => track.stop());
      latest.current.forgetFilms(latest.current.filmIds);
    };
  }, []);

  // ── YouTube and games ──
  const addVideos = (videos: YouTubeVideoCard[]) =>
    // The cards carry the title, picture and channel already: nothing to look up. None is selected,
    // because adding must not take the room off what it is watching.
    add(
      videos.map((video) => ({
        id: crypto.randomUUID(),
        type: "sync",
        source: "url",
        link: video.url,
        selected: false,
        onlyAudio: false,
        metadata: { title: video.title, thumbnail: video.thumbnail, author: video.channelTitle },
      })),
      "url"
    );

  const pickGame = (entry: CatalogEntry) => {
    if (!host || !roomId) return;
    if (entry.requiresUpgrade) {
      // The room's own plans window: /pricing would take the host away from the guests.
      onClose();
      dispatch(setUpgradeSubscriptionModal({ open: true, context: "games" }));
      return;
    }
    add(
      [
        {
          id: crypto.randomUUID(),
          type: "activity",
          source: "game",
          link: entry.gameId,
          selected: true,
          onlyAudio: false,
          metadata: { title: entry.title },
        },
      ],
      "game"
    );
  };

  const nav = [
    { key: "youtube" as const, icon: FaYoutube, label: "YouTube", short: "YouTube" },
    { key: "link" as const, icon: LuLink, label: tContent("link"), short: tContent("linkShort") },
    { key: "file" as const, icon: LuFolderOpen, label: tContent("file"), short: tContent("fileShort") },
    ...(canScreenShare
      ? [{ key: "screen" as const, icon: LuMonitor, label: tContent("screen"), short: tContent("screenShort") }]
      : []),
    { key: "game" as const, icon: LuGamepad2, label: tContent("game"), short: tContent("gameShort") },
  ];
  // A film held over the window shows where it will land, whichever section is open.
  const shown = isDragging ? "file" : section;

  return (
    <div className="flex min-h-0 w-full flex-1 flex-col lg:flex-row" {...dragHandlers}>
      {input}
      <div className={roomContentNavClass}>
        <h1 className="flex h-11 items-center truncate pe-14 ps-1 text-[19px] font-bold text-dashText [@media(max-height:480px)]:max-lg:sr-only lg:mb-2 lg:h-10 lg:pe-2 lg:ps-4">
          {t("addContentLabel")}
        </h1>
        <nav aria-label={t("addContentLabel")} className="flex gap-1 lg:flex-col lg:gap-1.5">
          {nav.map(({ key, icon: Icon, label, short }) => {
            const active = key === shown;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setSection(key)}
                aria-current={active ? "page" : undefined}
                className={`${roomContentNavButtonClass} ${
                  active ? "bg-[rgba(236,72,153,0.2)] text-white" : "text-dashTextDim hover:bg-white/[0.05] hover:text-dashText"
                }`}
              >
                <Icon aria-hidden className={`shrink-0 text-xl ${active ? "text-pink-400" : ""}`} />
                <span className="max-w-full truncate lg:hidden">{short}</span>
                <span className="hidden truncate lg:inline">{label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <button type="button" onClick={onClose} aria-label={tCommon("close")} className={roomContentCloseClass}>
        <LuX />
      </button>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        {shown === "youtube" && (
          <YouTubeBrowser
            queue={queue}
            onQueueChange={setQueue}
            confirmLabel={hasContent ? tContent("addToPlaylist") : tContent("playNow")}
            onConfirm={addVideos}
          />
        )}
        {shown === "link" && (
          <LinkSection
            shared={shared}
            hasContent={hasContent}
            onUseFile={() => setSection("file")}
            onCommit={(content, playNow) => add(content, "url", playNow)}
          />
        )}
        {shown === "file" && (
          <FileSection
            films={films}
            selectedId={filmId}
            onSelect={setFilmId}
            onRemove={removeFilm}
            onPick={(replace) => pickFiles((picked) => takeFilms(picked, replace ? (filmId ?? undefined) : undefined))}
            isPicking={isPicking}
            isDragging={isDragging}
            hasContent={hasContent}
            onShareInstead={canScreenShare ? () => setSection("screen") : undefined}
            onCommit={commitFilms}
          />
        )}
        {shown === "screen" && (
          <ScreenSection
            stream={capture?.stream ?? null}
            isChoosing={isChoosing}
            onShare={shareScreen}
            soundSkipped={soundSkipped}
            onSkipSound={() => setSoundSkipped(true)}
            onStart={startScreen}
          />
        )}
        {shown === "game" && <GameSection onPick={pickGame} />}
      </div>
    </div>
  );
}

export default RoomContentModal;

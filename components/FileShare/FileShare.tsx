"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useDispatch, useSelector } from "react-redux";
import { isMobile } from "react-device-detect";
import { ImSpinner2 } from "react-icons/im";
import { LuFile, LuFileUp, LuMonitor, LuMusic, LuRefreshCw, LuX } from "react-icons/lu";
import { Input } from "@/components/UI";
import { PictureGuide } from "@/components/UI/PictureGuide";
import { ReadyStage, ReadyTile } from "@/components/UI/ReadyStage";
import { useFileContext } from "@/context/FileContext";
import { useScreenShareSupport } from "@/hooks";
import { useDragAndDrop } from "@/hooks/ModalHooks/useDragAndDrop";
import { useTranslations } from "@/i18n/I18nProvider";
import { RootState } from "@/lib/store";
import { setPlaylist, setRefers } from "@/lib/store/slices/roomSlice";
import { ACCEPTED_FILE_TYPES } from "@/types/ModalTypes/acceptedFileTypes";
import type { ExtendedFile, FileSystemFileHandle } from "@/utils/filePersistence";
import { filePlaylistItem, filmName, isMediaFile, toExtendedFile } from "@/utils/filePlaylist";
import { showError } from "@/utils/toast";
import {
  appStreamScreenArtSurfaceClass,
  appStreamScreenPrimaryButtonClass,
} from "@/components/UI/classTokens";
import { BrowserButtonArt, DropHere, PickArt, StaysHereArt, TwoHomesArt } from "./FileShareArt";
import { BrowserAsking, FileReopenCard, useReopenFile } from "./FileReopenCard";
import { FilePreview } from "./FilePreview";

/** Chromium only: a dropped file that can be opened again after a refresh. */
type HandleItem = DataTransferItem & {
  getAsFileSystemHandle?: () => Promise<{ kind: "file" | "directory" } | null>;
};

export const FileShare = () => {
  const router = useRouter();
  const dispatch = useDispatch();
  const isAuthenticated = useSelector((state: RootState) => state.auth.isAuthenticated);
  const {
    files,
    lockedFiles,
    setFiles,
    removeFile,
    forgetLockedFiles,
    getThumbnail,
    isPersistenceSupported,
    requestFilePicker,
    rememberHandles,
  } = useFileContext();
  const canScreenShare = useScreenShareSupport();
  const { reopen, isAsking } = useReopenFile();
  const tStream = useTranslations("stream");
  const tToast = useTranslations("toast");

  const inputRef = useRef<HTMLInputElement>(null);
  /** What to do with the files the plain file input comes back with. */
  const onInputPickRef = useRef<(picked: ExtendedFile[]) => void>(() => {});
  const [isPicking, setIsPicking] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [brokenIds, setBrokenIds] = useState<string[]>([]);
  const [lockedId, setLockedId] = useState<string | null>(null);
  // Someone whose film came back already knows how that works.
  const [cameBack] = useState(files.length + lockedFiles.length > 0);

  const selected = files.find((f) => f.selected) ?? files[0] ?? null;
  const isBroken = !!selected && brokenIds.includes(selected.id);
  const lockedFilm = lockedFiles.find((f) => f.id === lockedId) ?? lockedFiles[0] ?? null;

  const select = (id: string, list = files) => setFiles(list.map((f) => ({ ...f, selected: f.id === id })));

  /** Added next to what is there. The film on screen stays, unless it cannot play. */
  const addFiles = (picked: ExtendedFile[]) => {
    if (picked.length === 0) return;
    select(selected && !isBroken ? selected.id : picked[0].id, [...files, ...picked]);
  };

  /** Instead of a film that cannot play, or that the browser no longer opens. */
  const replaceFilm = async (picked: ExtendedFile[]) => {
    if (picked.length === 0) return;
    if (selected) {
      await removeFile(selected.id);
      select(picked[0].id, [...files.filter((f) => f.id !== selected.id), ...picked]);
    } else {
      await forgetLockedFiles();
      select(picked[0].id, picked);
    }
  };

  const pickFiles = async (onPicked: (picked: ExtendedFile[]) => void) => {
    onInputPickRef.current = onPicked;
    if (!isPersistenceSupported) {
      inputRef.current?.click();
      return;
    }
    setIsPicking(true);
    try {
      onPicked(await requestFilePicker(true));
    } catch (error) {
      console.error("Error selecting files:", error);
      showError(tToast("failedToSelectFiles"), tToast("checkPermissions"));
    } finally {
      setIsPicking(false);
    }
  };

  const acceptMedia = (list: File[]) => {
    const media = list.filter(isMediaFile);
    if (media.length === 0 && list.length > 0) {
      showError(tStream("fileWrongKindTitle"), tStream("fileWrongKindHint"));
    }
    return media;
  };

  const handleDrop = async (dataTransfer: DataTransfer) => {
    // Both lists are emptied as soon as the drop event ends: read them before any await.
    const dropped = Array.from(dataTransfer.files);
    const items = Array.from(dataTransfer.items).filter((item) => item.kind === "file") as HandleItem[];
    const asking = isPersistenceSupported
      ? items.map((item) => item.getAsFileSystemHandle?.().catch(() => null) ?? Promise.resolve(null))
      : [];
    const handles = (await Promise.all(asking)).filter((h) => h?.kind === "file") as unknown as FileSystemFileHandle[];

    if (handles.length === 0) {
      addFiles(acceptMedia(dropped).map(toExtendedFile));
      return;
    }
    const names = new Set(acceptMedia(dropped).map((f) => f.name));
    addFiles(await rememberHandles(handles.filter((h) => names.has(h.name))));
  };

  const { isDragging, dragHandlers } = useDragAndDrop(handleDrop);

  const handleStart = () => {
    if (isStarting || !selected || isBroken) return;
    setIsStarting(true);
    dispatch(setRefers({ refer: true }));
    dispatch(
      setPlaylist([
        ...files
          .filter((f) => !brokenIds.includes(f.id))
          .map((f) =>
            filePlaylistItem(
              { id: f.id, name: f.file.name, onlyAudio: f.onlyAudio },
              { selected: f.id === selected.id, thumbnail: getThumbnail(f.file) }
            )
          ),
        ...lockedFiles.map((f) => filePlaylistItem(f, { selected: false })),
      ])
    );
    // Signed in: AuthGuard sees the playlist and opens the room.
    if (!isAuthenticated) router.push("/login");
    setTimeout(() => setIsStarting(false), 1000);
  };

  const showStart = !selected && !lockedFilm;

  return (
    <div className="flex min-h-full w-full flex-col" {...dragHandlers}>
      {isAsking && <BrowserAsking />}
      <Input
        variant="raw"
        ref={inputRef}
        type="file"
        accept={ACCEPTED_FILE_TYPES}
        multiple
        className="hidden"
        onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
          const picked = Array.from(e.target.files ?? []);
          e.target.value = "";
          onInputPickRef.current(acceptMedia(picked).map(toExtendedFile));
        }}
      />

      {showStart ? (
        <div className="mx-auto flex w-full flex-1 flex-col items-center justify-center py-2 lg:px-4">
          <PictureGuide
            title={tStream("fileGuideTitle")}
            steps={[
              { label: tStream("choosePick"), picture: <PickArt onPhone={isMobile} /> },
              { label: tStream("fileStepNoUpload"), picture: <StaysHereArt onPhone={isMobile} /> },
              { label: tStream("guideStepWatch"), picture: <TwoHomesArt /> },
            ]}
            action={{
              label: tStream("fileChoose"),
              icon: isPicking ? <ImSpinner2 className="animate-spin text-xl" /> : <LuFileUp className="text-xl" />,
              onClick: () => pickFiles(addFiles),
              busy: isPicking,
            }}
            hint={isMobile ? undefined : tStream("fileDropHint")}
            overlay={isDragging ? <DropHere /> : undefined}
          />
        </div>
      ) : (
        <ReadyStage
          title={
            !selected
              ? tStream("fileBackHeading")
              : isBroken
                ? tStream("almostReady")
                : selected.onlyAudio
                  ? tStream("readyTitleSound")
                  : tStream("readyTitle")
          }
          tip={
            selected && !isBroken && !isPlaying && !isDragging && !cameBack ? (
              <KeepFilmTip canKeep={isPersistenceSupported} />
            ) : undefined
          }
          tiles={
            <>
              {files.map((f) => (
                <ReadyTile
                  key={f.id}
                  name={filmName(f.file.name)}
                  thumbnail={getThumbnail(f.file)}
                  icon={f.onlyAudio ? <LuMusic /> : <LuFile />}
                  active={f.id === selected?.id}
                  onSelect={() => select(f.id)}
                  onRemove={() => removeFile(f.id)}
                />
              ))}
              {lockedFiles.map((f) => (
                <ReadyTile
                  key={f.id}
                  name={filmName(f.name)}
                  icon={<LuRefreshCw />}
                  active={!selected && f.id === lockedFilm?.id}
                  onSelect={() => (selected ? reopen(f.id) : setLockedId(f.id))}
                  onRemove={() => removeFile(f.id)}
                />
              ))}
            </>
          }
          add={{ onClick: () => pickFiles(addFiles), busy: isPicking }}
          start={{ onClick: handleStart, disabled: !selected || isBroken, busy: isStarting }}
        >
          {!selected ? (
            <FileReopenCard film={lockedFilm} onChooseAnother={() => pickFiles(replaceFilm)} />
          ) : isBroken ? (
            <CantPlay onChooseAnother={() => pickFiles(replaceFilm)} canScreenShare={!!canScreenShare} />
          ) : (
            <FilePreview
              key={selected.id}
              film={selected}
              onBroken={() => setBrokenIds((ids) => [...ids, selected.id])}
              onPlayingChange={setIsPlaying}
            />
          )}
          {isDragging && <DropHere />}
        </ReadyStage>
      )}
    </div>
  );
};

/** Over the preview when the browser cannot open this kind of file. */
const CantPlay = ({ onChooseAnother, canScreenShare }: { onChooseAnother: () => void; canScreenShare: boolean }) => {
  const tStream = useTranslations("stream");
  const format = "flex h-[3.6em] w-[4.8em] items-center justify-center rounded-2xl bg-[#f7f5f8] font-bold";
  return (
    <div className="absolute inset-0 flex overflow-y-auto bg-[linear-gradient(160deg,#2c1a2e,#120d15)] p-3">
      <div className="m-auto w-full max-w-[480px] animate-fade-in overflow-hidden rounded-dashLg bg-dashSurfaceAlt text-center shadow-2xl">
        <div
          aria-hidden
          className={`hidden h-[clamp(96px,17vh,160px)] items-center justify-center gap-6 text-lg lg:flex ${appStreamScreenArtSurfaceClass}`}
        >
          <span className={`${format} text-[#8b8592] opacity-75`}>AVI</span>
          <span className="text-2xl text-pink-200 rtl:rotate-180">→</span>
          <span className={`${format} text-[#2a2630] shadow-[0_0_0_3px_#db2777,0_0_0_10px_rgba(219,39,119,0.25)]`}>MP4</span>
        </div>
        <div className="flex flex-col items-center gap-2 p-4 sm:p-6">
          <h2 className="text-lg font-bold text-dashText sm:text-2xl">{tStream("fileCantTitle")}</h2>
          <p className="text-sm text-dashTextDim sm:text-base">{tStream("fileCantHint")}</p>
          <button type="button" onClick={onChooseAnother} className={`${appStreamScreenPrimaryButtonClass} mt-2 w-full`}>
            <LuFileUp className="text-base" />
            {tStream("fileChooseAnother")}
          </button>
          {canScreenShare && (
            <Link
              href="/stream/screen"
              className="flex h-10 items-center gap-2 text-sm font-semibold text-dashTextDim transition-colors hover:text-dashText"
            >
              <LuMonitor />
              {tStream("fileShareInstead")}
            </Link>
          )}
        </div>
      </div>
    </div>
  );
};

const TIP_KEY = "movmash:keep-film-tip";

/** Says before a refresh how to keep the film, or that this browser cannot. */
const KeepFilmTip = ({ canKeep }: { canKeep: boolean }) => {
  const tStream = useTranslations("stream");
  const tCommon = useTranslations("common");
  const key = `${TIP_KEY}:${canKeep ? "keep" : "forgets"}`;
  const [closed, setClosed] = useState(() => {
    try {
      return localStorage.getItem(key) === "closed";
    } catch {
      return false;
    }
  });
  if (closed) return null;

  const close = () => {
    setClosed(true);
    try {
      localStorage.setItem(key, "closed");
    } catch {
      // Private mode: it only comes back next time.
    }
  };

  return (
    <div className="relative flex w-full animate-fade-in items-stretch overflow-hidden rounded-dashMd bg-dashSurfaceAlt lg:absolute lg:bottom-5 lg:end-5 lg:w-[500px] lg:shadow-2xl">
      <div
        aria-hidden
        className={`flex shrink-0 items-center justify-center px-3 py-5 text-[11px] sm:w-[210px] sm:px-5 sm:text-[13px] ${canKeep ? "w-[38%]" : "w-20"} ${appStreamScreenArtSurfaceClass}`}
      >
        {canKeep ? (
          <span className="w-full">
            <BrowserButtonArt label={tStream("browserAllowAlways")} picked />
          </span>
        ) : (
          <LuRefreshCw className="text-4xl text-pink-200" strokeWidth={2.2} />
        )}
      </div>
      <div className="flex min-w-0 flex-col justify-center gap-1 py-4 pe-11 ps-4">
        <p className="text-base font-bold leading-snug text-dashText">
          {canKeep ? tStream("fileKeepTitle") : tStream("fileForgetsTitle")}
        </p>
        <p className="text-sm text-dashTextDim">
          {canKeep ? tStream("fileKeepHint") : isMobile ? tStream("fileForgetsHintPhone") : tStream("fileForgetsHint")}
        </p>
      </div>
      <button
        type="button"
        onClick={close}
        aria-label={tCommon("close")}
        className="absolute end-1.5 top-1.5 flex h-9 w-9 items-center justify-center text-lg text-dashTextMute transition-colors hover:text-dashText"
      >
        <LuX />
      </button>
    </div>
  );
};

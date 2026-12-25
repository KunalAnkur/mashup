"use client";

import { useRef, useState } from "react";
import { Input } from "@/components/UI";
import { useFileContext } from "@/context/FileContext";
import { useTranslations } from "@/i18n/I18nProvider";
import { ACCEPTED_FILE_TYPES } from "@/types/ModalTypes/acceptedFileTypes";
import type { ExtendedFile, FileSystemFileHandle } from "@/utils/filePersistence";
import { isMediaFile, toExtendedFile } from "@/utils/filePlaylist";
import { showError } from "@/utils/toast";

/** Chromium only: a dropped file that can be opened again after a refresh. */
type HandleItem = DataTransferItem & {
  getAsFileSystemHandle?: () => Promise<{ kind: "file" | "directory" } | null>;
};

type OnPicked = (picked: ExtendedFile[]) => void;

/** Films from this device, chosen or dropped. Render `input` once: some browsers need it. */
export const useFilmPicker = () => {
  const { isPersistenceSupported, requestFilePicker, rememberHandles } = useFileContext();
  const tStream = useTranslations("stream");
  const tToast = useTranslations("toast");
  const inputRef = useRef<HTMLInputElement>(null);
  /** What to do with the files the plain file input comes back with. */
  const onInputPickRef = useRef<OnPicked>(() => {});
  const [isPicking, setIsPicking] = useState(false);

  const acceptMedia = (list: File[]) => {
    const media = list.filter(isMediaFile);
    if (media.length === 0 && list.length > 0) {
      showError(tStream("fileWrongKindTitle"), tStream("fileWrongKindHint"));
    }
    return media;
  };

  const pickFiles = async (onPicked: OnPicked) => {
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

  const takeDropped = async (dataTransfer: DataTransfer, onPicked: OnPicked) => {
    // Both lists are emptied as soon as the drop event ends: read them before any await.
    const dropped = Array.from(dataTransfer.files);
    const items = Array.from(dataTransfer.items).filter((item) => item.kind === "file") as HandleItem[];
    const asking = isPersistenceSupported
      ? items.map((item) => item.getAsFileSystemHandle?.().catch(() => null) ?? Promise.resolve(null))
      : [];
    const handles = (await Promise.all(asking)).filter((h) => h?.kind === "file") as unknown as FileSystemFileHandle[];

    if (handles.length === 0) {
      onPicked(acceptMedia(dropped).map(toExtendedFile));
      return;
    }
    const names = new Set(acceptMedia(dropped).map((f) => f.name));
    onPicked(await rememberHandles(handles.filter((h) => names.has(h.name))));
  };

  const input = (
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
  );

  return { pickFiles, takeDropped, isPicking, input };
};

"use client";

import { useCallback, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { LuPlay, LuRefreshCw } from "react-icons/lu";
import { ImSpinner2 } from "react-icons/im";
import { useTranslations } from "@/i18n/I18nProvider";
import { useFileContext } from "@/context/FileContext";
import { screenShareArt } from "@/constants/assets";
import { showError } from "@/utils/toast";
import { filmName } from "@/utils/filePlaylist";
import type { LockedFile } from "@/utils/filePersistence";
import { appStreamScreenArtSurfaceClass, appStreamScreenPrimaryButtonClass } from "@/components/UI/classTokens";
import { BrowserButtonArt } from "./FileShareArt";

/** Opens a remembered film again and says what went wrong when it cannot. */
export const useReopenFile = () => {
  const { unlockFile } = useFileContext();
  const tStream = useTranslations("stream");
  const [isAsking, setIsAsking] = useState(false);

  const reopen = useCallback(
    async (id: string) => {
      setIsAsking(true);
      const status = await unlockFile(id);
      setIsAsking(false);
      if (status === "refused") showError(tStream("fileRefusedTitle"), tStream("fileRefusedHint"));
      if (status === "missing") showError(tStream("fileGoneTitle"), tStream("fileGoneHint"));
    },
    [tStream, unlockFile]
  );

  return { reopen, isAsking };
};

/**
 * While the browser asks whether we may open the film. Its window sits in the top corner and
 * cannot be styled, so this shows which button to press. The delay keeps it from flashing when
 * the browser answers without asking.
 */
export const BrowserAsking = () => {
  const tStream = useTranslations("stream");
  return createPortal(
    <div
      role="status"
      className="pointer-events-none fixed inset-0 z-[1200] flex animate-fade-in flex-col items-center justify-end gap-5 bg-[#09090c]/75 px-4 pb-[9vh] text-white [animation-delay:300ms] [animation-fill-mode:both] sm:justify-center sm:pb-0"
    >
      <p className="text-2xl font-bold sm:text-3xl">{tStream("fileAskTitle")}</p>
      <div className="w-full max-w-[420px] overflow-hidden rounded-dashLg bg-dashSurfaceAlt">
        <div
          aria-hidden
          className={`flex flex-col justify-center gap-3 px-12 py-6 text-[15px] sm:px-16 sm:py-8 ${appStreamScreenArtSurfaceClass}`}
        >
          <BrowserButtonArt label={tStream("browserAllowOnce")} />
          <BrowserButtonArt label={tStream("browserAllowAlways")} picked />
          <BrowserButtonArt label={tStream("browserDeny")} />
        </div>
        <div className="flex flex-col gap-1.5 p-5">
          <p className="text-lg font-bold sm:text-xl">{tStream("fileAskPick")}</p>
          <p className="text-sm text-dashTextDim sm:text-base">{tStream("fileAskHint")}</p>
        </div>
      </div>
    </div>,
    document.body
  );
};

interface FileReopenCardProps {
  film: LockedFile;
  onChooseAnother: () => void;
}

/** After a refresh, where the film was: on /stream and in the room's player. */
export const FileReopenCard = ({ film, onChooseAnother }: FileReopenCardProps) => {
  const tStream = useTranslations("stream");
  const { reopen, isAsking } = useReopenFile();
  return (
    <div className="absolute inset-0 flex overflow-y-auto bg-[linear-gradient(160deg,#2c1a2e,#120d15)] p-3">
      {isAsking && <BrowserAsking />}
      <div className="m-auto w-full max-w-[460px] animate-fade-in overflow-hidden rounded-dashLg bg-dashSurfaceAlt text-center shadow-2xl">
        <div
          aria-hidden
          className={`hidden h-[clamp(110px,20vh,190px)] items-center justify-center lg:flex ${appStreamScreenArtSurfaceClass}`}
        >
          <span className="relative aspect-[5/3] h-[68%] overflow-hidden rounded-2xl ring-4 ring-[#f7f5f8]">
            <Image src={screenShareArt.film} alt="" fill sizes="220px" className="object-cover brightness-[0.65]" />
            <LuRefreshCw className="absolute inset-0 m-auto h-10 w-10 text-white" strokeWidth={2.4} />
          </span>
        </div>
        <div className="flex flex-col items-center gap-1.5 p-4 sm:p-6">
          <h2 className="text-lg font-bold text-dashText sm:text-2xl">{tStream("fileBackTitle")}</h2>
          <p dir="auto" className="max-w-full truncate text-sm text-dashTextDim sm:text-base">
            {filmName(film.name)}
          </p>
          <button
            type="button"
            onClick={() => reopen(film.id)}
            disabled={isAsking}
            className={`${appStreamScreenPrimaryButtonClass} mt-3 w-full`}
          >
            {isAsking ? <ImSpinner2 className="animate-spin text-base" /> : <LuPlay className="text-base" />}
            {tStream("fileOpenAgain")}
          </button>
          <button
            type="button"
            onClick={onChooseAnother}
            disabled={isAsking}
            className="h-10 text-sm font-semibold text-dashTextDim transition-colors hover:text-dashText"
          >
            {tStream("fileChooseAnother")}
          </button>
        </div>
      </div>
    </div>
  );
};

"use client";

import Image from "next/image";
import { LuLock } from "react-icons/lu";
import { useTranslations } from "@/i18n/I18nProvider";
import { fileShareArt, screenShareArt } from "@/constants/assets";
import { CursorArt, RingArt } from "@/components/ScreenShare/SharePickerArt";

export const ART_SIZES = "(min-width: 1024px) 760px, 100vw";

const Folder = ({ label }: { label: string }) => (
  <span className="flex min-w-0 flex-col items-center justify-center gap-[0.5em] text-[#8b8592]">
    <svg viewBox="0 0 80 60" className="h-[4em] w-[5.3em]">
      <path d="M6 12a6 6 0 0 1 6-6h18l7 8h31a6 6 0 0 1 6 6v28a6 6 0 0 1-6 6H12a6 6 0 0 1-6-6z" fill="#d9cfe4" />
      <path d="M6 22h68v26a6 6 0 0 1-6 6H12a6 6 0 0 1-6-6z" fill="#e9e1f1" />
    </svg>
    <span className="max-w-full truncate">{label}</span>
  </span>
);

/** The computer's own "open a file" window. Every size is in em: the wrapper's font size scales it. */
const FileWindowArt = () => {
  const tStream = useTranslations("stream");
  return (
    <div className="w-[33em] overflow-hidden rounded-[1.1em] bg-[#f7f5f8] text-[#2a2630] shadow-[0_1.3em_3.2em_rgba(0,0,0,0.45)]">
      <div className="flex items-center gap-[0.5em] border-b border-[#e4dfe8] px-[1.3em] py-[0.9em] font-semibold">
        <i className="h-[0.7em] w-[0.7em] rounded-full bg-[#e8a9bf]" />
        <i className="h-[0.7em] w-[0.7em] rounded-full bg-[#ecd2a4]" />
        <i className="h-[0.7em] w-[0.7em] rounded-full bg-[#bcd9b8]" />
        <span className="ms-[0.7em] truncate">{tStream("fileWindowTitle")}</span>
      </div>
      <div className="grid grid-cols-3 gap-[0.7em] p-[1.2em] [grid-auto-rows:7.6em]">
        <Folder label={tStream("folderPhotos")} />
        <span className="relative flex flex-col items-center justify-center gap-[0.5em] rounded-[0.9em] bg-[#fbdcea] font-semibold">
          <span className="relative h-[4.2em] w-[7.2em] overflow-hidden rounded-[0.5em]">
            <Image src={screenShareArt.film} alt="" fill priority sizes="160px" className="object-cover" />
          </span>
          <span className="max-w-full truncate px-[0.4em]">{tStream("pickerYourFilm")}</span>
          <RingArt />
          <CursorArt className="-bottom-[1.1em] -end-[0.5em] z-10" />
        </span>
        <Folder label={tStream("folderMusic")} />
        <Folder label={tStream("folderWork")} />
        <Folder label={tStream("folderTrips")} />
        <Folder label={tStream("folderBooks")} />
      </div>
      <div className="flex justify-end bg-[#efebf2] px-[1.2em] py-[0.8em]">
        <span className="whitespace-nowrap rounded-full bg-[#2a2630] px-[1.6em] py-[0.6em] font-semibold text-white">
          {tStream("fileWindowOpen")}
        </span>
      </div>
    </div>
  );
};

/** Step 1: a phone opens its own gallery, so the computer window would be wrong there. */
export const PickArt = ({ onPhone }: { onPhone: boolean }) =>
  onPhone ? (
    <Image src={fileShareArt.phone} alt="" fill priority sizes={ART_SIZES} className="object-cover" />
  ) : (
    <>
      <Image src={screenShareArt.open} alt="" fill priority sizes={ART_SIZES} className="scale-110 object-cover blur-md brightness-50" />
      <div className="absolute inset-0 flex items-center justify-center text-[2.5cqw] lg:text-[2.7cqw]">
        <FileWindowArt />
      </div>
    </>
  );

/** Step 2: nothing is uploaded. */
export const StaysHereArt = ({ onPhone }: { onPhone: boolean }) => {
  const tStream = useTranslations("stream");
  return (
    <>
      <Image
        src={onPhone ? fileShareArt.phone : fileShareArt.home}
        alt=""
        fill
        sizes={ART_SIZES}
        className={`object-cover ${onPhone ? "" : "object-[50%_60%]"}`}
      />
      <span className="absolute inset-x-4 bottom-[5%] flex justify-center">
        <span className="flex items-center gap-2.5 rounded-full bg-[rgba(12,10,15,0.8)] px-4 py-2.5 text-sm font-semibold text-dashText lg:px-5 lg:py-3.5 lg:text-lg">
          <LuLock className="shrink-0 text-green-300" />
          {onPhone ? tStream("fileStaysPhone") : tStream("fileStaysComputer")}
        </span>
      </span>
    </>
  );
};

export const TwoHomesArt = () => (
  <Image src={fileShareArt.together} alt="" fill sizes={ART_SIZES} className="object-cover object-[50%_35%]" />
);

/** Covers the stage while a film is being dragged over the page. */
export const DropHere = () => {
  const tStream = useTranslations("stream");
  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center overflow-hidden rounded-[inherit] bg-dashSurfaceAlt">
      <Image src={screenShareArt.open} alt="" fill sizes={ART_SIZES} className="scale-110 object-cover blur-md brightness-50" />
      <span className="absolute inset-0 rounded-[inherit] shadow-[inset_0_0_0_4px_#db2777,inset_0_0_0_14px_rgba(219,39,119,0.25)]" />
      <div className="relative flex flex-col items-center gap-6 sm:gap-10">
        <span className="relative w-[190px] -rotate-6 rounded-2xl bg-[#f7f5f8] p-2.5 text-base font-semibold text-[#2a2630] shadow-2xl sm:w-[270px]">
          <span className="relative block aspect-[16/9] overflow-hidden rounded-xl">
            <Image src={screenShareArt.film} alt="" fill sizes="270px" className="object-cover" />
          </span>
          <span className="block px-1.5 pb-1 pt-2.5">{tStream("pickerYourFilm")}</span>
          <CursorArt className="-bottom-6 -end-4 text-[20px]" />
        </span>
        <span className="text-2xl font-bold text-dashText sm:text-3xl">{tStream("fileDropHere")}</span>
      </div>
    </div>
  );
};

/** One button of the browser's own permission window. */
export const BrowserButtonArt = ({ label, picked = false }: { label: string; picked?: boolean }) => (
  <span
    className={`relative flex h-[2.7em] items-center justify-center rounded-full px-[1.2em] font-semibold ${
      picked ? "bg-[#fbdcea] text-[#2a2630]" : "bg-[#e7e1ec] text-[#8b8592]"
    }`}
  >
    <span className="truncate">{label}</span>
    {picked && (
      <>
        <RingArt />
        <CursorArt className="-bottom-[1.2em] end-[0.6em] z-10" />
      </>
    )}
  </span>
);

"use client";

import Image from "next/image";
import { LuVolume2, LuVolumeX } from "react-icons/lu";
import { useTranslations } from "@/i18n/I18nProvider";
import { screenShareArt } from "@/constants/assets";

/** The pink ring that points at a control in the drawings. The parent must be `relative`. */
export const RingArt = () => (
  <span className="pointer-events-none absolute inset-0 rounded-[inherit] shadow-[0_0_0_0.2em_#db2777,0_0_0_0.6em_rgba(219,39,119,0.25)]" />
);

export const CursorArt = ({ className = "" }: { className?: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden className={`absolute h-[2.4em] w-[2.4em] ${className}`}>
    <path
      d="M5 2.5v17l4.6-4.3 3 6.6 3-1.4-3-6.4H19z"
      fill="#fff"
      stroke="#16121a"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
  </svg>
);

/** The browser's sound switch. Sized in em, so the wrapper's font size scales it. */
export const SoundSwitchArt = ({ on, ring = false }: { on: boolean; ring?: boolean }) => (
  <span
    className={`relative flex h-[4.4em] items-center gap-[1em] rounded-[1em] px-[1.3em] ${
      on ? "bg-[#f7f5f8] text-[#2a2630]" : "bg-[#f7f5f8]/75 text-[#8b8592]"
    }`}
  >
    {on ? <LuVolume2 className="text-[2em]" /> : <LuVolumeX className="text-[2em]" />}
    <SwitchTrack on={on} className="text-[1.5em]" />
    {ring && <RingArt />}
  </span>
);

const SwitchTrack = ({ on, className = "" }: { on: boolean; className?: string }) => (
  <span
    className={`flex h-[1.7em] w-[2.9em] shrink-0 items-center rounded-full p-[0.2em] ${
      on ? "justify-end bg-pink-600" : "justify-start bg-[#9d95a6]"
    } ${className}`}
  >
    <span className="h-[1.3em] w-[1.3em] rounded-full bg-white" />
  </span>
);

/** One row of the drawn tab list: the film. */
export const FilmRowArt = ({ children }: { children?: React.ReactNode }) => {
  const tStream = useTranslations("stream");
  return (
    <span className="relative flex h-[3.2em] items-center gap-[0.75em] rounded-[0.7em] bg-[#fbdcea] px-[0.8em] font-semibold text-[#2a2630]">
      <span className="relative h-[1.75em] w-[2.7em] shrink-0 overflow-hidden rounded-[0.35em]">
        <Image src={screenShareArt.film} alt="" fill sizes="80px" className="object-cover" />
      </span>
      <span className="truncate">{tStream("pickerYourFilm")}</span>
      <RingArt />
      {children}
    </span>
  );
};

const OtherTab = ({ width }: { width: string }) => (
  <span className="flex h-[3.2em] items-center gap-[0.75em] px-[0.8em]">
    <span className="h-[1.75em] w-[2.7em] shrink-0 rounded-[0.35em] bg-[#e3dce9]" />
    <span className={`h-[0.65em] rounded-full bg-[#ddd6e2] ${width}`} />
  </span>
);

/**
 * A plain drawing of the browser's own "choose what to share" window: which row to pick and
 * which switch to turn on. Every size is in em, so the wrapper's font size scales the whole
 * thing. `withSound` drops the switch for browsers that cannot share a tab's sound.
 */
export const SharePickerArt = ({ withSound }: { withSound: boolean }) => {
  const tStream = useTranslations("stream");
  return (
    <div
      aria-hidden
      className="w-[33em] overflow-hidden rounded-[1.1em] bg-[#f7f5f8] text-start text-[#2a2630] shadow-[0_1.3em_3.2em_rgba(0,0,0,0.45)]"
    >
      <div className="px-[1.3em] pt-[1.1em] text-[1.15em] font-semibold">{tStream("pickerTitle")}</div>
      <div className="flex gap-[1.6em] border-b border-[#e4dfe8] px-[1.5em] pt-[0.9em] font-semibold">
        <span className="whitespace-nowrap border-b-2 border-pink-600 pb-[0.6em] text-pink-700">
          {tStream("pickerTab")}
        </span>
        <span className="whitespace-nowrap text-[#9a949f]">{tStream("pickerWindow")}</span>
        <span className="truncate text-[#9a949f]">{tStream("pickerScreen")}</span>
      </div>
      <div className="flex gap-[1.2em] p-[1.2em]">
        <div className="flex min-w-0 flex-1 flex-col gap-[0.4em]">
          <OtherTab width="w-[6em]" />
          <FilmRowArt>
            <CursorArt className="-bottom-[1em] end-[0.2em]" />
          </FilmRowArt>
          <OtherTab width="w-[4em]" />
        </div>
        <div className="relative w-[42%] shrink-0 overflow-hidden rounded-[0.7em]">
          <Image src={screenShareArt.film} alt="" fill sizes="320px" className="object-cover" />
        </div>
      </div>
      <div className="flex items-center justify-between gap-[1em] bg-[#efebf2] px-[1.2em] py-[0.8em]">
        {withSound ? (
          <span className="relative flex min-w-0 items-center gap-[0.7em] rounded-[0.7em] px-[0.8em] py-[0.5em] font-semibold">
            <LuVolume2 className="shrink-0 text-[1.3em]" />
            <span className="truncate">{tStream("pickerSound")}</span>
            <SwitchTrack on />
            <RingArt />
          </span>
        ) : (
          <span />
        )}
        <span className="whitespace-nowrap rounded-full bg-[#2a2630] px-[1.3em] py-[0.6em] font-semibold text-white">
          {tStream("pickerShare")}
        </span>
      </div>
    </div>
  );
};

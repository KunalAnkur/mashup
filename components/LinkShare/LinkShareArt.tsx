"use client";

import Image from "next/image";
import type { IconType } from "react-icons";
import { FaDailymotion, FaTwitch, FaVimeoV, FaYoutube } from "react-icons/fa";
import { LuClipboardPaste, LuCopy, LuLink, LuPlay } from "react-icons/lu";
import { useTranslations } from "@/i18n/I18nProvider";
import { linkShareArt, screenShareArt } from "@/constants/assets";
import { ART_SIZES } from "@/components/FileShare/FileShareArt";
import { CursorArt, RingArt } from "@/components/ScreenShare/SharePickerArt";
import { appStreamScreenArtSurfaceClass } from "@/components/UI/classTokens";

const SITES: { id: string; name: string; Icon: IconType; color: string }[] = [
  { id: "youtube", name: "YouTube", Icon: FaYoutube, color: "text-[#ff4e45]" },
  { id: "vimeo", name: "Vimeo", Icon: FaVimeoV, color: "text-[#4cc3ee]" },
  { id: "twitch", name: "Twitch", Icon: FaTwitch, color: "text-[#b28aff]" },
  { id: "dailymotion", name: "Dailymotion", Icon: FaDailymotion, color: "text-[#7fb2ff]" },
];

export const siteName = (platformId: string, url: string) =>
  SITES.find((site) => site.id === platformId)?.name ?? new URL(url).hostname.replace(/^www\./, "");

export const SiteIcon = ({ platformId }: { platformId: string }) => {
  const site = SITES.find(({ id }) => id === platformId);
  return site ? <site.Icon className={site.color} /> : <LuLink className="text-pink-200" />;
};

/** Logos of the sites that work, in one quiet row. */
export const SiteRow = () => {
  const t = useTranslations("sync");
  return (
    <ul aria-label={t("linkWorks")} className="flex items-center gap-5 text-[22px] text-dashTextDim">
      {SITES.map(({ id, name, Icon }) => (
        <li key={id} title={name}>
          <Icon aria-hidden />
          <span className="sr-only">{name}</span>
        </li>
      ))}
      <li title={t("linkFile")}>
        <LuLink aria-hidden />
        <span className="sr-only">{t("linkFile")}</span>
      </li>
    </ul>
  );
};

/** Instead of the steps after a link that cannot play. */
export const SitesThatWork = () => {
  const t = useTranslations("sync");
  const card =
    "flex w-[31%] max-w-[150px] flex-col items-center justify-center gap-2 rounded-dashMd bg-dashSurfaceAlt px-1 py-3 text-center text-xs font-semibold text-dashText sm:gap-3 sm:py-6 sm:text-base";
  return (
    <div className={`absolute inset-0 flex flex-col items-center justify-center gap-4 p-4 sm:gap-8 ${appStreamScreenArtSurfaceClass}`}>
      <h2 className="text-lg font-bold text-dashText sm:text-3xl">{t("linkWorks")}</h2>
      <ul className="flex w-full max-w-[500px] flex-wrap justify-center gap-2 sm:gap-4">
        {SITES.map(({ id, name }) => (
          <li key={id} className={card}>
            <span aria-hidden className="text-2xl sm:text-4xl">
              <SiteIcon platformId={id} />
            </span>
            {name}
          </li>
        ))}
        <li className={card}>
          <span aria-hidden className="text-2xl sm:text-4xl">
            <SiteIcon platformId="file" />
          </span>
          {t("linkFile")}
        </li>
      </ul>
    </div>
  );
};

const Backdrop = () => (
  <Image src={screenShareArt.open} alt="" fill priority sizes={ART_SIZES} className="scale-110 object-cover blur-md brightness-50" />
);

/** Step 1: the address bar of any video site, or the "Copy link" button of an app on a phone. */
export const CopyLinkArt = ({ onPhone }: { onPhone: boolean }) => {
  const t = useTranslations("sync");
  const tStream = useTranslations("stream");
  if (onPhone) {
    return (
      <>
        <Image src={linkShareArt.phone} alt="" fill priority sizes={ART_SIZES} className="object-cover object-[50%_62%]" />
        <span className="absolute end-[7%] top-[12%] flex items-center gap-2 rounded-2xl bg-[#f7f5f8] px-4 py-3 text-base font-semibold text-[#2a2630] shadow-2xl">
          <LuCopy />
          {t("linkCopyLink")}
          <RingArt />
        </span>
      </>
    );
  }
  return (
    <>
      <Backdrop />
      <div className="absolute inset-0 flex items-center justify-center text-[2.1cqw] lg:text-[2.5cqw]">
        <div className="w-[36em] rounded-[1.2em] bg-[#f7f5f8] text-[#2a2630] shadow-[0_1.3em_3.2em_rgba(0,0,0,0.45)]">
          {/* A browser's own bar: left to right in every language. */}
          <div dir="ltr" className="flex items-center gap-[0.6em] rounded-t-[1.2em] bg-[#efebf2] px-[1.2em] py-[0.9em]">
            <i className="h-[0.7em] w-[0.7em] rounded-full bg-[#e8a9bf]" />
            <i className="h-[0.7em] w-[0.7em] rounded-full bg-[#ecd2a4]" />
            <i className="h-[0.7em] w-[0.7em] rounded-full bg-[#bcd9b8]" />
            <span className="relative ms-[0.6em] flex h-[2.7em] flex-1 items-center gap-[0.6em] rounded-full bg-[#fbdcea] px-[1em] font-semibold">
              <LuLink />
              youtube.com/watch
              <RingArt />
              <span className="absolute end-[1.6em] top-[3.6em] z-10 flex h-[2.8em] items-center gap-[0.5em] rounded-[0.8em] bg-[#2a2630] px-[1.2em] text-white shadow-[0_0.9em_2em_rgba(0,0,0,0.45)]">
                <LuCopy />
                {t("linkCopy")}
                <CursorArt className="-bottom-[1.5em] -end-[1em]" />
              </span>
            </span>
          </div>
          <div className="relative m-[1em] mb-0 aspect-[16/9] overflow-hidden rounded-[0.8em]">
            <Image src={screenShareArt.film} alt="" fill priority sizes="600px" className="object-cover" />
            <span className="absolute inset-0 flex items-center justify-center">
              <span className="flex h-[4.4em] w-[4.4em] items-center justify-center rounded-full bg-[rgba(12,10,15,0.7)] text-white">
                <LuPlay className="ms-[0.15em] fill-current text-[1.9em]" />
              </span>
            </span>
          </div>
          <div className="px-[1.2em] py-[0.9em] text-[1.1em] font-semibold">{tStream("pickerYourFilm")}</div>
        </div>
      </div>
    </>
  );
};

/** Step 2: the copied video goes into the field of this page. */
export const PasteArt = () => {
  const t = useTranslations("sync");
  const tStream = useTranslations("stream");
  return (
    <>
      <Backdrop />
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-[1.5em] text-[2.4cqw] lg:text-[2.8cqw]">
        <span className="flex -rotate-[4deg] items-center gap-[1em] rounded-[1.2em] bg-[#f7f5f8] p-[0.8em] text-[#2a2630] shadow-[0_1.3em_3.2em_rgba(0,0,0,0.45)]">
          <span className="relative h-[5.4em] w-[9em] overflow-hidden rounded-[0.7em]">
            <Image src={screenShareArt.film} alt="" fill sizes="200px" className="object-cover" />
          </span>
          <span className="flex flex-col gap-[0.3em] pe-[0.8em] text-[1.15em] font-bold">
            {tStream("pickerYourFilm")}
            <span className="flex items-center gap-[0.4em] text-[0.8em] font-semibold text-[#8b8592]">
              <SiteIcon platformId="youtube" /> YouTube
            </span>
          </span>
        </span>
        <span className="text-[2.6em] leading-none text-pink-200">↓</span>
        <span className="relative flex h-[4.4em] w-[25em] items-center gap-[0.8em] rounded-[1.4em] bg-dashSurfaceAlt pe-[0.7em] ps-[1.4em] text-dashTextMute">
          <LuLink className="shrink-0 text-[1.3em]" />
          <span className="flex-1 truncate text-[1.1em]">{t("linkField")}</span>
          <span className="flex h-[3em] items-center gap-[0.5em] rounded-[0.9em] bg-gradient-to-r from-rose-600 via-pink-600 to-fuchsia-600 px-[1.2em] font-semibold text-white">
            <LuClipboardPaste />
            {t("linkPaste")}
          </span>
          <RingArt />
        </span>
      </div>
    </>
  );
};

/** Step 3: the same video in two homes, each in its own frame. */
export const TogetherArt = () => (
  <div className="absolute inset-0 flex gap-2 bg-primaryDark lg:gap-3">
    {[linkShareArt.you, linkShareArt.them].map((picture) => (
      <span key={picture} className="relative flex-1 overflow-hidden rounded-dashLg">
        <Image src={picture} alt="" fill sizes="(min-width: 1024px) 380px, 50vw" className="object-cover object-[50%_60%]" />
      </span>
    ))}
  </div>
);

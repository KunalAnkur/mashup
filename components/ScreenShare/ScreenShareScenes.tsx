"use client";

import { createPortal } from "react-dom";
import Image from "next/image";
import Link from "next/link";
import { LuFileUp, LuLink2, LuMonitor, LuRefreshCw, LuYoutube } from "react-icons/lu";
import { useTranslations } from "@/i18n/I18nProvider";
import { screenShareArt } from "@/constants/assets";
import { PictureGuide } from "@/components/UI/PictureGuide";
import {
  appStreamScreenArtSurfaceClass,
  appStreamScreenNumberClass,
  appStreamScreenPrimaryButtonClass,
  appStreamScreenQuietButtonClass,
  appStreamScreenTitleClass,
} from "@/components/UI/classTokens";
import { CursorArt, FilmRowArt, SharePickerArt, SoundSwitchArt } from "./SharePickerArt";

const ART_SIZES = "(min-width: 1024px) 760px, 100vw";

interface StartProps {
  onShare: () => void;
  busy: boolean;
  withSound: boolean;
}

/** Before sharing. */
export const ScreenShareStart = ({ onShare, busy, withSound }: StartProps) => {
  const tStream = useTranslations("stream");
  return (
    <PictureGuide
      title={tStream("guideTitle")}
      steps={[
        {
          label: tStream("guideStepOpen"),
          picture: <Image src={screenShareArt.open} alt="" fill priority sizes={ART_SIZES} className="object-cover" />,
        },
        {
          label: withSound ? tStream("guideStepPick") : tStream("choosePick"),
          picture: (
            <>
              <Image src={screenShareArt.open} alt="" fill sizes={ART_SIZES} className="scale-110 object-cover blur-md brightness-50" />
              <div className="absolute inset-0 flex items-center justify-center text-[2.7cqw]">
                <SharePickerArt withSound={withSound} />
              </div>
            </>
          ),
        },
        {
          label: tStream("guideStepWatch"),
          picture: <Image src={screenShareArt.together} alt="" fill sizes={ART_SIZES} className="object-cover" />,
        },
      ]}
      action={{ label: tStream("shareYourScreen"), icon: <LuMonitor className="text-xl" />, onClick: onShare, busy }}
      hint={withSound ? undefined : tStream("noSoundBrowserHint")}
    />
  );
};

/**
 * While the browser's own window is asking what to share. That window opens at the top of the
 * tab and cannot be styled, so the hints sit at the bottom and point up at it. Clicks pass
 * through: if a browser hides its window, the page is still usable.
 */
export const ScreenShareChoosing = ({ withSound }: { withSound: boolean }) => {
  const tStream = useTranslations("stream");
  return createPortal(
    <div
      role="status"
      className="pointer-events-none fixed inset-0 z-[10000] flex animate-fade-in flex-col items-center justify-end gap-5 bg-[#09090c]/75 px-4 pb-[7vh] text-white"
    >
      <p className="text-2xl font-bold sm:text-3xl">
        {withSound ? tStream("chooseTitle") : tStream("chooseTitleOne")}
      </p>
      <div className="flex w-full max-w-[824px] justify-center gap-3 sm:gap-6">
        <Hint number={1} label={tStream("choosePick")}>
          <span className="w-[13em]">
            <FilmRowArt>
              <CursorArt className="-bottom-[1.3em] -end-[0.8em]" />
            </FilmRowArt>
          </span>
        </Hint>
        {withSound && (
          <Hint number={2} label={tStream("chooseSound")}>
            <span className="relative">
              <SoundSwitchArt on ring />
              <CursorArt className="-bottom-[1.3em] -end-[0.8em]" />
            </span>
          </Hint>
        )}
      </div>
    </div>,
    document.body
  );
};

const Hint = ({ number, label, children }: { number: number; label: string; children: React.ReactNode }) => (
  <div className="w-full max-w-[400px] overflow-hidden rounded-dashLg bg-dashSurfaceAlt">
    <div
      aria-hidden
      className={`flex h-[clamp(96px,17vh,150px)] items-center justify-center text-[12px] sm:text-[16px] ${appStreamScreenArtSurfaceClass}`}
    >
      {children}
    </div>
    <div className="flex items-center gap-3 px-3 py-3 text-sm font-semibold sm:px-5 sm:py-4 sm:text-lg">
      <span className={`${appStreamScreenNumberClass} bg-dashText text-dashSurfaceAlt`}>{number}</span>
      {label}
    </div>
  </div>
);

interface NoSoundProps {
  onPickAgain: () => void;
  /** Missing in sound-only mode: with no picture and no sound there is nothing to share. */
  onSkip?: () => void;
  withSound: boolean;
}

/** Over the preview when the share came without sound. */
export const ScreenShareNoSound = ({ onPickAgain, onSkip, withSound }: NoSoundProps) => {
  const tStream = useTranslations("stream");
  return (
    <div className="absolute inset-0 flex items-center justify-center overflow-y-auto bg-[#09090c]/65 p-3">
      <div className="m-auto w-full max-w-[480px] animate-fade-in overflow-hidden rounded-dashLg bg-dashSurfaceAlt text-center shadow-2xl">
        <div
          aria-hidden
          className={`hidden h-[clamp(88px,18vh,170px)] items-center justify-center gap-5 text-[14px] sm:flex ${appStreamScreenArtSurfaceClass}`}
        >
          <SoundSwitchArt on={false} />
          {withSound && (
            <>
              <span className="text-2xl text-pink-200 rtl:rotate-180">→</span>
              <SoundSwitchArt on ring />
            </>
          )}
        </div>
        <div className="flex flex-col items-center gap-2 p-4 sm:p-6">
          <h2 className="text-lg font-bold text-dashText sm:text-2xl">
            {withSound ? tStream("noSoundTitle") : tStream("noSoundBrowserTitle")}
          </h2>
          <p className="text-sm text-dashTextDim sm:text-base">
            {withSound ? tStream("noSoundHint") : tStream("noSoundBrowserHint")}
          </p>
          <div className="mt-2 flex w-full flex-col gap-1 sm:mt-3">
            {withSound && (
              <button type="button" onClick={onPickAgain} className={`${appStreamScreenPrimaryButtonClass} w-full`}>
                <LuRefreshCw className="text-base" />
                {tStream("pickAgain")}
              </button>
            )}
            {onSkip && (
              <button
                type="button"
                onClick={onSkip}
                className={
                  withSound
                    ? "h-10 text-sm font-semibold text-dashTextDim transition-colors hover:text-dashText"
                    : `${appStreamScreenQuietButtonClass} w-full`
                }
              >
                {tStream("noSoundSkip")}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

/** Phones and tablets: their browsers cannot share a screen, so offer what does work there. */
export const ScreenShareOnPhone = () => {
  const tStream = useTranslations("stream");
  const ways = [
    { href: "/stream", icon: LuFileUp, label: tStream("phoneFile") },
    { href: "/sync", icon: LuLink2, label: tStream("phoneLink") },
    { href: "/youtube", icon: LuYoutube, label: tStream("phoneYouTube") },
  ];
  return (
    <div className="mx-auto flex w-full max-w-[560px] flex-col gap-5">
      <div aria-hidden className="relative aspect-[5/4] w-full overflow-hidden rounded-dashLg">
        <Image src={screenShareArt.phone} alt="" fill priority sizes="(min-width: 640px) 560px, 100vw" className="object-cover" />
      </div>
      <h1 className={appStreamScreenTitleClass}>{tStream("phoneTitle")}</h1>
      <p className="text-base text-dashTextDim">{tStream("phoneHint")}</p>
      <div className="grid grid-cols-3 gap-2.5">
        {ways.map(({ href, icon: Icon, label }) => (
          <Link
            key={href}
            href={href}
            className="flex h-24 flex-col items-center justify-center gap-2.5 rounded-dashMd bg-dashSurfaceAlt px-1 text-center text-sm font-semibold text-dashText transition-[filter] hover:brightness-125"
          >
            <Icon className="text-2xl text-pink-400" />
            {label}
          </Link>
        ))}
      </div>
    </div>
  );
};

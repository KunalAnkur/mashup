"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import { LuCheck, LuMonitor, LuPlay, LuRefreshCw, LuVolume2, LuVolumeX } from "react-icons/lu";
import { useTranslations } from "@/i18n/I18nProvider";
import { screenShareArt } from "@/constants/assets";
import { helper } from "@/utils";
import { ART_SIZES } from "@/components/FileShare/FileShareArt";
import { SharePickerArt } from "@/components/ScreenShare/SharePickerArt";
import { ScreenShareChoosing, ScreenShareNoSound } from "@/components/ScreenShare/ScreenShareScenes";
import {
  appStreamScreenCheckClass,
  appStreamScreenPrimaryButtonClass,
  appStreamScreenQuietButtonClass,
  roomContentFooterButtonClass,
} from "@/components/UI/classTokens";
import { ContentGuide } from "./ContentGuide";
import { ContentReady } from "./ContentReady";

interface ScreenSectionProps {
  /** Captured, but nobody else sees it before `onStart`. */
  stream: MediaStream | null;
  isChoosing: boolean;
  onShare: () => void;
  soundSkipped: boolean;
  onSkipSound: () => void;
  onStart: () => void;
}

/** Screen Share (/stream/screen), inside a room. */
export const ScreenSection = ({ stream, isChoosing, onShare, soundSkipped, onSkipSound, onStart }: ScreenSectionProps) => {
  const tStream = useTranslations("stream");
  const videoRef = useRef<HTMLVideoElement>(null);
  const withSound = helper.canShareTabSound();

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.srcObject = stream;
    return () => {
      video.srcObject = null;
    };
  }, [stream]);

  const choosing = isChoosing && <ScreenShareChoosing withSound={withSound} />;

  if (!stream) {
    return (
      <>
        {choosing}
        <ContentGuide
          title={tStream("guideTitle")}
          steps={[
            {
              label: tStream("guideStepOpen"),
              picture: <Image src={screenShareArt.open} alt="" fill sizes={ART_SIZES} className="object-cover" />,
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
          action={{ label: tStream("shareYourScreen"), icon: <LuMonitor className="text-xl" />, onClick: onShare, busy: isChoosing }}
          hint={withSound ? undefined : tStream("noSoundBrowserHint")}
        />
      </>
    );
  }

  const hasSound = stream.getAudioTracks().length > 0;
  const askAboutSound = !hasSound && !soundSkipped;
  return (
    <ContentReady
      title={askAboutSound ? tStream("almostReady") : tStream("readyTitle")}
      buttons={
        <>
          <button
            type="button"
            onClick={onShare}
            disabled={isChoosing}
            className={`${appStreamScreenQuietButtonClass} ${roomContentFooterButtonClass}`}
          >
            <LuRefreshCw className="shrink-0 text-lg" />
            {tStream("pickAnother")}
          </button>
          <button
            type="button"
            onClick={onStart}
            disabled={isChoosing || askAboutSound}
            className={`${appStreamScreenPrimaryButtonClass} ${roomContentFooterButtonClass}`}
          >
            <LuPlay className="shrink-0 text-lg" />
            {tStream("startWatching")}
          </button>
        </>
      }
    >
      {choosing}
      <video ref={videoRef} autoPlay muted playsInline className="h-full w-full object-contain" />
      {askAboutSound ? (
        <ScreenShareNoSound onPickAgain={onShare} onSkip={onSkipSound} withSound={withSound} />
      ) : (
        <div className="absolute start-3 top-3 flex gap-2 lg:start-5 lg:top-5">
          <span className={appStreamScreenCheckClass}>
            <LuCheck className="text-green-300" strokeWidth={3} />
            <LuMonitor />
            {tStream("checkPicture")}
          </span>
          <span className={appStreamScreenCheckClass}>
            {hasSound && <LuCheck className="text-green-300" strokeWidth={3} />}
            {hasSound ? <LuVolume2 /> : <LuVolumeX />}
            {hasSound ? tStream("checkSound") : tStream("checkNoSound")}
          </span>
        </div>
      )}
    </ContentReady>
  );
};

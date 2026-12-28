"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { LuFileUp, LuKeyRound, LuLink2, LuMonitor, LuYoutube } from "react-icons/lu";

import { trackCTAClicked } from "@/lib/analytics";
import { useTranslations } from "@/i18n/I18nProvider";
import { useScreenShareSupport } from "@/hooks";
import {
  heroSectionHeadClass,
  heroSectionTitleClass,
  startGridClass,
  startJoinButtonClass,
  startJoinTileClass,
  startTileClass,
} from "../UI/classTokens";
import { JoinRoomDialog } from "./JoinRoomDialog";

/**
 * One colour per action, for Our space's "Watch together" menu: `gradient` fills the icon chip,
 * `rgb` is the same hue as a bare triplet for tints. Home's own buttons are all one colour.
 */
export const ACTION_THEMES: Record<string, { gradient: string; rgb: string }> = {
  screenShare: { gradient: "linear-gradient(145deg,#38bdf8,#0284c7)", rgb: "56 189 248" },
  fileShare: { gradient: "linear-gradient(145deg,#a78bfa,#7c3aed)", rgb: "167 139 250" },
  addUrl: { gradient: "linear-gradient(145deg,#f472b6,#db2777)", rgb: "244 114 182" },
  youtube: { gradient: "linear-gradient(145deg,#f87171,#dc2626)", rgb: "248 113 113" },
  join: { gradient: "linear-gradient(145deg,#34d399,#059669)", rgb: "52 211 153" },
};

/**
 * The ways to start watching, as data, so a row (Home) or a menu (Our space's "Watch together")
 * is one loop and both open exactly the same pages.
 */
export function useWatchSourceActions() {
  const router = useRouter();
  const canScreenShare = useScreenShareSupport();

  const handleOnScreenShareSelection = useCallback(() => {
    trackCTAClicked("stream");
    router.push("/stream/screen");
  }, [router]);

  const handleOnFileShareSelection = useCallback(() => {
    trackCTAClicked("stream");
    router.push("/stream");
  }, [router]);

  const handleOnURLSelection = useCallback(() => {
    trackCTAClicked("sync");
    router.push("/sync");
  }, [router]);

  const handleOnYouTubeSelection = useCallback(() => {
    trackCTAClicked("sync");
    router.push("/youtube");
  }, [router]);

  /**
   * The ways to start something, as data, so the row is one loop.
   *
   * Every one of these is a route and a single tap. Joining by code needs a keyboard, so it
   * has a window of its own (JoinRoomDialog).
   *
   * Screen share drops out on mobile — the capture API it leads to does not exist there,
   * so the tile would only walk someone into a dead end.
   */
  const actions = [
    ...(canScreenShare
      ? [{ key: "screenShare", Icon: LuMonitor, onClick: handleOnScreenShareSelection }]
      : []),
    { key: "fileShare", Icon: LuFileUp, onClick: handleOnFileShareSelection },
    { key: "addUrl", Icon: LuLink2, onClick: handleOnURLSelection },
    { key: "youtube", Icon: LuYoutube, onClick: handleOnYouTubeSelection },
  ];

  return actions;
}

/** What each way in is called on Home, in people's words rather than the pages' names. */
const START_LABEL: Record<string, string> = {
  screenShare: "startScreen",
  fileShare: "startFile",
  addUrl: "startLink",
  youtube: "youtube",
};

const SourceSelection = () => {
  const t = useTranslations("home");
  const actions = useWatchSourceActions();
  const [joinOpen, setJoinOpen] = useState(false);

  return (
    <section>
      <div className={heroSectionHeadClass}>
        <h2 className={heroSectionTitleClass}>{t("startTitle")}</h2>
        <button type="button" onClick={() => setJoinOpen(true)} className={startJoinButtonClass}>
          <LuKeyRound className="text-[17px]" aria-hidden="true" />
          {t("joinWithCode")}
        </button>
      </div>

      <div className={startGridClass}>
        {actions.map(({ key, Icon, onClick }) => (
          <button key={key} type="button" onClick={onClick} className={startTileClass}>
            <Icon className="shrink-0 text-[22px] text-pink-300" aria-hidden="true" />
            {t(START_LABEL[key])}
          </button>
        ))}
        {/* Phones: the last tile, across the row when it would be alone in it. */}
        <button type="button" onClick={() => setJoinOpen(true)} className={`${startTileClass} ${startJoinTileClass}`}>
          <LuKeyRound className="shrink-0 text-[22px] text-pink-300" aria-hidden="true" />
          {t("joinWithCode")}
        </button>
      </div>

      <JoinRoomDialog open={joinOpen} onClose={() => setJoinOpen(false)} />
    </section>
  );
};

export default SourceSelection;

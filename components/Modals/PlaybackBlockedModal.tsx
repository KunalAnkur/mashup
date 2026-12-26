"use client";
import { useEffect, useMemo, useState } from "react";
import { useSelector } from "react-redux";
import { RootState } from "@/lib/store";
import { useLocale, useTranslations } from "@/i18n/I18nProvider";
import { trackUpgradeModalShown } from "@/lib/analytics";
import UpgradePlanOffer from "@/components/Modals/UpgradePlanOffer";
import { PictureModal } from "@/components/UI/PictureModal";
import { pictureModalSecondaryButtonClass, pictureModalTextButtonClass } from "@/components/UI/classTokens";
import { roomWindowArt } from "@/constants/assets";
import { useRoomContext } from "@/context/RoomContext";

interface PlaybackBlockedModalProps {
  isOpen: boolean;
  /** Which allowance ran out, in the words the room was spending it on — a game room is
   *  told about play, not watch time. Same minutes either way. */
  variant?: "watch" | "play";
}

/**
 * The local time the daily allowance comes back. Guardian keys usage to the UTC calendar day
 * (`getUsageDateUTC`), so it resets at 00:00 UTC — 5:30 AM in India, late afternoon in
 * California — and "tomorrow" was wrong for half the world.
 */
function useResetTime(locale: string): string {
  return useMemo(() => {
    const now = new Date();
    const reset = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1),
    );
    try {
      return new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit" })
        .format(reset)
        // "5:30 AM" stays on one line.
        .replace(/\s/g, "\u00a0");
    } catch {
      return reset.toLocaleTimeString();
    }
  }, [locale]);
}

/**
 * Shown when a room's daily watch allowance runs out. The allowance belongs to the host
 * (MOVMASH.md §4.2), so the two roles need different treatment:
 *
 * - **Host** — they can actually fix this, so they get the plan that does, priced, with a
 *   button straight to its checkout. They can also step away from it: playback stays blocked
 *   whether or not this is open, the overlay keeps explaining why, and the panel's Upgrade
 *   button brings the offer back. Trapping them behind a single button left anyone not ready
 *   to pay one way out — closing the tab.
 * - **Everyone else** — upgrading their own account would not unblock the room, so offering
 *   them an upgrade button would take money for nothing. They get an explanation they can
 *   dismiss; the player stays blocked regardless of this modal.
 */
const PlaybackBlockedModal = ({ isOpen, variant = "watch" }: PlaybackBlockedModalProps) => {
  const t = useTranslations("room");
  const locale = useLocale();
  const roomId = useSelector((state: RootState) => state.room.roomId);
  const isHost = useSelector((state: RootState) => state.room.host);
  const [dismissed, setDismissed] = useState(false);
  const resetTime = useResetTime(locale);
  const { participants } = useRoomContext();
  const host = participants.find((person) => person.host);
  const hostName = (host?.name || host?.username || "").split(" ")[0];

  useEffect(() => {
    if (isOpen) {
      setDismissed(false);
      // Host only. A viewer sees the same modal, but with no upgrade button — counting that
      // as an upgrade prompt would both inflate the funnel by room size and record an offer
      // that was never made, understating click-through against it.
      if (isHost) {
        trackUpgradeModalShown("daily_limit", roomId);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const dismiss = () => setDismissed(true);

  if (isHost) {
    return (
      <PictureModal
        open={isOpen && !dismissed}
        onClose={dismiss}
        look="side"
        art={roomWindowArt.hourglass}
        artClassName="object-[57%_45%]"
        overlayClassName="playback-blocked-modal"
        showClose={false}
        closeOnBackdropClick={false}
        title={t("watchLimit.windowTitle")}
        text={t("watchLimit.windowText", { time: resetTime })}
      >
        <UpgradePlanOffer
          actionLabel={t(variant === "play" ? "watchLimit.keepPlaying" : "watchLimit.keepWatching")}
          context="daily_limit"
          roomId={roomId}
        />
        <button type="button" onClick={dismiss} className={`${pictureModalTextButtonClass} mt-2`}>
          {t("watchLimit.notNow")}
        </button>
      </PictureModal>
    );
  }

  return (
    <PictureModal
      open={isOpen && !dismissed}
      onClose={dismiss}
      look="top"
      art={roomWindowArt.curtain}
      artClassName="object-[50%_60%]"
      overlayClassName="playback-blocked-modal"
      showClose={false}
      title={t("watchLimit.breakTitle")}
      text={
        hostName
          ? t("watchLimit.breakText", { name: hostName, time: resetTime })
          : t("watchLimit.breakTextHost", { time: resetTime })
      }
      actions={
        <button type="button" onClick={dismiss} className={pictureModalSecondaryButtonClass}>
          {t("watchLimit.gotIt")}
        </button>
      }
    />
  );
};

export default PlaybackBlockedModal;

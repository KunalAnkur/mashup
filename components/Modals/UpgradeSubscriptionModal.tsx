"use client";
import { useEffect } from "react";
import { useTranslations } from "@/i18n/I18nProvider";
import { useSelector } from "react-redux";
import { RootState } from "@/lib/store";
import { trackUpgradeModalShown, type UpgradePromptContext } from "@/lib/analytics";
import { SubscriptionTier } from "@/types/subscriptionTypes";
import UpgradePlanOffer, { openPricing, type UpgradeOfferLead } from "@/components/Modals/UpgradePlanOffer";
import { PictureModal } from "@/components/UI/PictureModal";
import {
  pictureModalPrimaryButtonClass,
  pictureModalSecondaryButtonClass,
  pictureModalTextButtonClass,
} from "@/components/UI/classTokens";
import { roomWindowArt } from "@/constants/assets";

interface UpgradeSubscriptionModalProps {
  isOpen: boolean;
  onClose: () => void;
  isHost?: boolean;
  /** What the user was trying to do. Drives the copy: asking about calls should not be
   *  told the room is full, which is what happened when every caller shared one message. */
  context?: "room_full" | "calls" | "watch_limit" | "games";
  /** What analytics records, when it is more specific than `context` (a per-session watch
   *  cap shows the watch-limit copy but is its own funnel). Defaults to `context`. */
  analyticsContext?: UpgradePromptContext;
}

const UpgradeSubscriptionModal = ({
  isOpen,
  onClose,
  isHost: isHostProp,
  context = "room_full",
  analyticsContext: analyticsContextProp,
}: UpgradeSubscriptionModalProps) => {
  const tRoom = useTranslations("room");
  const t = useTranslations("room.upgrade");
  const roomState = useSelector((state: RootState) => state.room);
  const currentTier = useSelector(
    (state: RootState) => state.subscription.subscription?.plan?.tier,
  );

  // Determine if user is host (from prop or room state)
  const isHost = isHostProp !== undefined ? isHostProp : roomState.host;
  const analyticsContext = analyticsContextProp ?? context;

  useEffect(() => {
    if (isOpen) {
      trackUpgradeModalShown(analyticsContext, roomState.roomId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const gotIt = (
    <button type="button" onClick={onClose} className={pictureModalSecondaryButtonClass}>
      {tRoom("watchLimit.gotIt")}
    </button>
  );

  // A full room needs Crowd: Couple holds two people, the same as Free, so offering it there
  // would sell a fix that does not fix anything. A Crowd host is already on the biggest plan,
  // so they get the news and nothing to buy.
  if (context === "room_full") {
    const canGrow = isHost && currentTier !== SubscriptionTier.CROWD;
    return (
      <PictureModal
        open={isOpen}
        onClose={onClose}
        look="top"
        art={roomWindowArt.sofa}
        artClassName="object-[50%_60%]"
        overlayClassName="upgrade-subscription-modal"
        title={t(isHost ? "roomFullTitle" : "guestRoomFullTitle")}
        text={canGrow ? t("roomFullMessage") : isHost ? undefined : t("guestRoomFullMessage")}
        actions={
          canGrow ? (
            <>
              <button
                type="button"
                onClick={() => {
                  openPricing(analyticsContext, roomState.roomId);
                  onClose();
                }}
                className={pictureModalPrimaryButtonClass}
              >
                {t("upgradeNow")}
              </button>
              <button type="button" onClick={onClose} className={pictureModalTextButtonClass}>
                {tRoom("watchLimit.notNow")}
              </button>
            </>
          ) : (
            gotIt
          )
        }
      />
    );
  }

  const plan: { art: string; artClassName: string; title: string; lead: UpgradeOfferLead; guestText?: string } = {
    calls: {
      art: roomWindowArt.call,
      artClassName: "object-[50%_46%] md:object-[50%_30%]",
      title: t("callsTitle"),
      lead: "calls" as const,
      guestText: t("callsMessage"),
    },
    watch_limit: {
      art: roomWindowArt.hourglass,
      artClassName: "object-[57%_45%]",
      title: t("watchLimitTitle"),
      lead: "watch_time" as const,
      guestText: t("watchLimitMessage"),
    },
    // No guest text: only the host can start a game, so only they reach this.
    games: {
      art: roomWindowArt.games,
      artClassName: "object-[50%_60%]",
      title: t("gameTitle"),
      lead: "games" as const,
    },
  }[context];

  // The plan belongs to the host, so a guest is told about it but has nothing to buy.
  return (
    <PictureModal
      open={isOpen}
      onClose={onClose}
      look={isHost ? "side" : "top"}
      art={plan.art}
      artClassName={plan.artClassName}
      overlayClassName="upgrade-subscription-modal"
      title={plan.title}
      text={isHost ? undefined : plan.guestText}
      actions={isHost ? undefined : gotIt}
    >
      {isHost && (
        <UpgradePlanOffer lead={plan.lead} context={analyticsContext} roomId={roomState.roomId} onChosen={onClose} />
      )}
    </PictureModal>
  );
};

export default UpgradeSubscriptionModal;

// Made with Bob

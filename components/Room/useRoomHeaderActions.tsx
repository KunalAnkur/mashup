"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import { exitRoom } from "@/lib/store/slices/roomSlice";
import type { RootState } from "@/lib/store";
import { useGetOurSpaceStatusQuery, type RoomNight } from "@/lib/store/api/ourSpaceApi";
import { roomWindowArt } from "@/constants/assets";
import { ourSpaceEnabled } from "@/constants/common";
import { useRoomContext } from "@/context/RoomContext";
import { useTranslations } from "@/i18n/I18nProvider";
import { trackOurSpace } from "@/lib/analytics";
import { useCopyRoomLink } from "./useCopyRoomLink";
import { showError } from "@/utils/toast";
import { PictureModal } from "@/components/UI/PictureModal";
import UpgradeSubscriptionModal from "@/components/Modals/UpgradeSubscriptionModal";
import { pictureModalPrimaryButtonClass, pictureModalSecondaryButtonClass } from "@/components/UI/classTokens";
import { CoupleLeaveWindow, nightForLeaveWindow, useRoomCouple } from "@/components/OurSpace/RoomNight";

/**
 * Copy link, plans and leave: the same three actions in the phone header (inside the panel) and in
 * the top bar on a computer. Whoever uses it renders `leaveDialog` and `plansDialog` once.
 */
export function useRoomHeaderActions() {
  const { leaveRoom } = useRoomContext();
  const router = useRouter();
  const dispatch = useDispatch();
  const auth = useSelector((state: RootState) => state.auth);
  const tToast = useTranslations("toast");
  const tPanel = useTranslations("panel");

  const { copied, copyLink } = useCopyRoomLink();
  const [showLeaveConfirm, setShowLeaveConfirm] = useState(false);

  // Linked couples leave the room for Our space; everyone else for Explore.
  const { data: ourSpace } = useGetOurSpaceStatusQuery(undefined, {
    skip: !ourSpaceEnabled || !auth.isAuthenticated || Boolean(auth.user?.isGuestUser),
  });
  const leaveTo = ourSpace?.linked ? "/our-space" : "/";
  // A linked couple after 10 minutes together gets "That was 1h 12m together" instead of
  // "Leave Party?". The night is kept from the moment Leave was pressed, and follows a rename.
  const couple = useRoomCouple();
  const [closingNight, setClosingNight] = useState<RoomNight | null>(null);
  const leaveNight = closingNight ? (couple.night?.id === closingNight.id ? couple.night : closingNight) : null;

  // In a window: the Subscription page would take them out of the room.
  const [plansOpen, setPlansOpen] = useState(false);
  const openPlans = () => setPlansOpen(true);
  const plansDialog = <UpgradeSubscriptionModal isOpen={plansOpen} onClose={() => setPlansOpen(false)} context="plans" />;

  const askToLeave = () => {
    setClosingNight(nightForLeaveWindow(couple.night));
    setShowLeaveConfirm(true);
  };

  const stay = () => {
    if (leaveNight) trackOurSpace("our_space_night_closed", { choice: "stay" });
    setShowLeaveConfirm(false);
  };

  const leave = () => {
    try {
      leaveRoom();
    } catch {
      showError(tToast("failedToLeaveRoom"), tToast("errorLeavingRoom"));
      dispatch(exitRoom());
    }
    setShowLeaveConfirm(false);
    router.push(leaveTo);
  };

  const leaveDialog = leaveNight ? (
    <CoupleLeaveWindow
      open={showLeaveConfirm}
      night={leaveNight}
      streak={couple.view?.streak.current ?? 0}
      onStay={stay}
      onLeave={() => {
        trackOurSpace("our_space_night_closed", { choice: "our_space" });
        leave();
      }}
    />
  ) : (
    <PictureModal
      open={showLeaveConfirm}
      onClose={stay}
      look="top"
      art={roomWindowArt.leave}
      artClassName="object-[40%_60%]"
      showClose={false}
      closeOnBackdropClick={false}
      closeOnEscape={false}
      overlayClassName="leave-modal"
      title={tPanel("leaveRoom")}
      text={tPanel("leaveRoomMessage")}
      actions={
        <div className="flex gap-2.5">
          <button type="button" onClick={stay} className={pictureModalSecondaryButtonClass}>
            {tPanel("stay")}
          </button>
          <button type="button" onClick={leave} className={pictureModalPrimaryButtonClass}>
            {tPanel("leave")}
          </button>
        </div>
      }
    />
  );

  return { copied, copyLink, openPlans, plansDialog, askToLeave, leaveDialog };
}

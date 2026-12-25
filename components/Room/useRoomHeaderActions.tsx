"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import { LuLogOut } from "react-icons/lu";
import { exitRoom } from "@/lib/store/slices/roomSlice";
import type { RootState } from "@/lib/store";
import { useGetOurSpaceStatusQuery, type RoomNight } from "@/lib/store/api/ourSpaceApi";
import { ourSpaceEnabled } from "@/constants/common";
import { useRoomContext } from "@/context/RoomContext";
import { useTranslations } from "@/i18n/I18nProvider";
import { trackOurSpace, trackRoomLinkCopied } from "@/lib/analytics";
import { showError } from "@/utils/toast";
import { Modal, ModalConfirmContent, modalConfirmSurfaceClass } from "@/components/UI";
import { CoupleLeaveWindow, nightForLeaveWindow, useRoomCouple } from "@/components/OurSpace/RoomNight";

/**
 * Copy link, plans and leave: the same three actions in the phone header (inside the panel) and in
 * the top bar on a computer. Whoever uses it renders `leaveDialog` once.
 */
export function useRoomHeaderActions() {
  const { leaveRoom, roomId } = useRoomContext();
  const router = useRouter();
  const dispatch = useDispatch();
  const auth = useSelector((state: RootState) => state.auth);
  const tToast = useTranslations("toast");
  const tPanel = useTranslations("panel");

  const [copied, setCopied] = useState(false);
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

  const copyLink = () => {
    if (!roomId) return;
    navigator.clipboard.writeText(`${window.location.origin}/room/${roomId}`);
    setCopied(true);
    trackRoomLinkCopied(roomId);
    setTimeout(() => setCopied(false), 1500);
  };

  const openPlans = () => router.push("/subscription");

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

  const leaveDialog = (
    <Modal
      open={showLeaveConfirm}
      onClose={stay}
      closeOnBackdropClick={false}
      closeOnEscape={false}
      overlayClassName="leave-modal z-50"
      panelClassName={leaveNight ? `${modalConfirmSurfaceClass} !max-w-[400px] w-full` : modalConfirmSurfaceClass}
    >
      {leaveNight ? (
        <CoupleLeaveWindow
          night={leaveNight}
          streak={couple.view?.streak.current ?? 0}
          partnerName={couple.partnerName}
          onStay={stay}
          onLeave={() => {
            trackOurSpace("our_space_night_closed", { choice: "our_space" });
            leave();
          }}
        />
      ) : (
        <ModalConfirmContent
          icon={<LuLogOut size={18} className="text-current" />}
          title={tPanel("leaveParty")}
          message={tPanel("leavePartyMessage")}
          cancelLabel={tPanel("stay")}
          confirmLabel={tPanel("leave")}
          onCancel={stay}
          onConfirm={leave}
        />
      )}
    </Modal>
  );

  return { copied, copyLink, openPlans, askToLeave, leaveDialog };
}

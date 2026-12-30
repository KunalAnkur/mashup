"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import type { RootState } from "@/lib/store";
import { setMarketingOptIn } from "@/lib/store/slices/authSlice";
import { useUpdateMarketingPreferenceMutation } from "@/lib/store/api/userApi";
import { useTranslations } from "@/i18n/I18nProvider";
import { homeArt } from "@/constants/assets";
import { PictureModal } from "@/components/UI/PictureModal";
import { pictureModalPrimaryButtonClass, pictureModalTextButtonClass } from "@/components/UI/classTokens";

// Set by the login page when the opt-in box was left empty, so this window waits for a later visit.
export const MARKETING_POPUP_SNOOZE_KEY = "movmash_marketing_popup_snoozed";

const ASK_AGAIN_AFTER_MS = 30 * 24 * 60 * 60 * 1000;
const notNowKey = (userId: string) => `movmash_marketing_not_now:${userId}`;

/** When they first said "Not now" on this device, or null. */
const firstNotNow = (userId: string): number | null => {
  try {
    return Number(localStorage.getItem(notNowKey(userId))) || null;
  } catch {
    return null;
  }
};

/**
 * "Shall we write to you?" for accounts that were never asked. Only on Home, so it never lands on
 * a film. "Not now" waits 30 days and asks once more; the second one is saved as a no.
 */
const WelcomeMarketingModal = () => {
  const dispatch = useDispatch();
  const t = useTranslations("marketing");
  const onHome = usePathname() === "/";
  const { user, isAuthenticated } = useSelector((state: RootState) => state.auth);
  const [updateMarketing, { isLoading }] = useUpdateMarketingPreferenceMutation();
  const [open, setOpen] = useState(false);

  const userId = user?.id;
  const neverAnswered = isAuthenticated && !!user && !user.isGuestUser && user.marketingEmailsOptIn === null;

  useEffect(() => {
    if (!onHome || !neverAnswered || !userId) return;
    try {
      if (sessionStorage.getItem(MARKETING_POPUP_SNOOZE_KEY) === "1") return;
    } catch {}
    const saidNotNow = firstNotNow(userId);
    if (saidNotNow && Date.now() - saidNotNow < ASK_AGAIN_AFTER_MS) return;
    // Small delay so the page is there first. Never on top of another window.
    const timer = setTimeout(() => {
      if (!document.querySelector('[role="dialog"]')) setOpen(true);
    }, 800);
    return () => {
      clearTimeout(timer);
      setOpen(false);
    };
  }, [onHome, neverAnswered, userId]);

  const answer = async (optIn: boolean) => {
    if (!optIn && userId && !firstNotNow(userId)) {
      setOpen(false);
      try {
        localStorage.setItem(notNowKey(userId), String(Date.now()));
        return;
      } catch {
        // Nowhere to remember it: save the no, rather than ask on every visit.
      }
    }
    try {
      await updateMarketing({ opt_in: optIn }).unwrap();
      dispatch(setMarketingOptIn(optIn));
    } catch {
      // Silently fail: they are asked again another day.
    } finally {
      setOpen(false);
    }
  };

  return (
    <PictureModal
      open={open}
      onClose={() => answer(false)}
      look="top"
      art={homeArt.mailbox}
      artClassName="object-[50%_46%]"
      title={t("title")}
      text={t("text")}
      closeDisabled={isLoading}
      closeOnBackdropClick={!isLoading}
      closeOnEscape={!isLoading}
      actions={
        <>
          <button
            type="button"
            onClick={() => answer(true)}
            disabled={isLoading}
            className={pictureModalPrimaryButtonClass}
          >
            {isLoading ? t("saving") : t("yesNotifyMe")}
          </button>
          <button
            type="button"
            onClick={() => answer(false)}
            disabled={isLoading}
            className={pictureModalTextButtonClass}
          >
            {t("noThanks")}
          </button>
        </>
      }
    />
  );
};

export default WelcomeMarketingModal;

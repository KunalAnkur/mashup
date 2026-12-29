"use client";

import { useState } from "react";
import { useDispatch } from "react-redux";
import { ImSpinner2 } from "react-icons/im";
import GoogleButton, {
  type GoogleAuthUserInfo,
} from "@/components/GoogleAuth/GoogleButton";
import { PictureModal } from "@/components/UI/PictureModal";
import { pictureModalTextButtonClass } from "@/components/UI/classTokens";
import { roomWindowArt } from "@/constants/assets";
import PromoBanner from "@/components/Promo/PromoBanner";
import { useTranslations } from "@/i18n/I18nProvider";
import { trackLogin } from "@/lib/analytics";
import { useAuthProviderMutation } from "@/lib/store/api/authApi";
import { setGoogleUser, setUser } from "@/lib/store/slices/authSlice";
import { showError, showSuccess } from "@/utils/toast";

/**
 * Prompts a guest to attach a real Google account, then resumes whatever they were doing via
 * `onAuthenticated`. Shared by every action a guest can't complete — hosting a room and
 * checkout — since both need an identifiable, billable account (MOVMASH.md §4.3).
 * Copy is supplied by the caller so the reason shown matches the action that was blocked.
 */
type GuestSignInModalProps = {
  open: boolean;
  onClose: () => void;
  onAuthenticated?: (token: string) => void | Promise<void>;
  title: string;
  description: string;
  /** What happens after signing in, when it isn't obvious. */
  nextStepText?: string;
  /** Leave the current offer out: for somebody who has only just arrived. */
  hideOffer?: boolean;
};

export default function GuestSignInModal({
  open,
  onClose,
  onAuthenticated,
  title,
  description,
  nextStepText,
  hideOffer = false,
}: GuestSignInModalProps) {
  const dispatch = useDispatch();
  const tCommon = useTranslations("common");
  const tAuth = useTranslations("auth.guestSignIn");
  const [authProvider] = useAuthProviderMutation();
  const [isAuthenticating, setIsAuthenticating] = useState(false);

  const handleGoogleSuccess = async (userInfo: GoogleAuthUserInfo) => {
    try {
      setIsAuthenticating(true);

      const response = await authProvider({
        email: userInfo.email,
        name: userInfo.name,
        picture: userInfo.picture,
        sub: userInfo.sub,
        provider_name: "google",
      }).unwrap();

      dispatch(setUser(response));
      dispatch(
        setGoogleUser({
          profilePicture: userInfo.picture,
          name: userInfo.name,
          email: userInfo.email,
        }),
      );

      trackLogin("google");
      showSuccess(tAuth("connected"));
      onClose();
      await onAuthenticated?.(response.data.token);
    } catch (error) {
      console.error("Google sign-in failed:", error);
      showError(tAuth("failedTitle"), tAuth("failedBody"));
    } finally {
      setIsAuthenticating(false);
    }
  };

  return (
    <PictureModal
      open={open}
      onClose={onClose}
      look="top"
      art={roomWindowArt.door}
      closeDisabled={isAuthenticating}
      closeOnBackdropClick={!isAuthenticating}
      closeOnEscape={!isAuthenticating}
      title={title}
      text={description}
      actions={
        <>
          <GoogleButton
            name={isAuthenticating ? tAuth("connecting") : tCommon("continueWithGoogle")}
            onSuccess={handleGoogleSuccess}
            onError={() => {
              showError(tAuth("failedTitle"), tAuth("tryAgain"));
            }}
            disabled={isAuthenticating}
            icon={isAuthenticating ? <ImSpinner2 className="animate-spin" size={18} /> : undefined}
            className="!min-h-[54px] !rounded-[15px] !bg-[#f7f4f6] !text-base !font-semibold !text-[#1b171e] hover:!bg-white disabled:cursor-not-allowed disabled:opacity-50 md:!min-h-12 md:!text-[15px]"
          />
          <button
            type="button"
            onClick={onClose}
            disabled={isAuthenticating}
            className={pictureModalTextButtonClass}
          >
            {tAuth("notNow")}
          </button>
        </>
      }
    >
      {nextStepText && <p className="mt-2 text-balance text-[13px] leading-snug text-dashTextDim">{nextStepText}</p>}
      {!hideOffer && <PromoBanner variant="inline" className="mt-4 text-start" />}
    </PictureModal>
  );
}

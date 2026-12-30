"use client";

import { ImSpinner2 } from "react-icons/im";
import GoogleButton, { type GoogleAuthUserInfo } from "@/components/GoogleAuth/GoogleButton";
import { googleSignInButtonClass, pictureModalTextButtonClass } from "@/components/UI/classTokens";
import { useTranslations } from "@/i18n/I18nProvider";

type SignInButtonsProps = {
  busy: "google" | "guest" | null;
  onGoogle: (info: GoogleAuthUserInfo) => void | Promise<unknown>;
  /** Left out where a guest account cannot do what the visitor came for. */
  onGuest?: () => void;
};

const legalLinkClass = "underline underline-offset-2 transition-colors hover:text-white";
const spinner = <ImSpinner2 aria-hidden="true" className="animate-spin" size={18} />;

/** Google, guest, and the small print. The same on the login window and the login page. */
const SignInButtons = ({ busy, onGoogle, onGuest }: SignInButtonsProps) => {
  const t = useTranslations("auth.login");
  const tCommon = useTranslations("common");
  const tGuest = useTranslations("auth.guestSignIn");

  return (
    <>
      <div className="flex flex-col gap-1.5">
        <GoogleButton
          name={busy === "google" ? tGuest("connecting") : tCommon("continueWithGoogle")}
          icon={busy === "google" ? spinner : undefined}
          onSuccess={async (info) => {
            await onGoogle(info);
          }}
          disabled={busy !== null}
          className={googleSignInButtonClass}
        />
        {onGuest ? (
          <button
            type="button"
            onClick={onGuest}
            disabled={busy !== null}
            className={`${pictureModalTextButtonClass} flex items-center justify-center gap-2`}
          >
            {busy === "guest" ? spinner : null}
            {busy === "guest" ? tCommon("creatingAccount") : tCommon("continueAsGuest")}
          </button>
        ) : null}
      </div>
      <p className="mt-3 text-balance text-center text-[12.5px] leading-normal text-dashTextDim">
        {t("agreementPrefix")}{" "}
        <a href="https://movmash.com/terms" target="_blank" rel="noopener noreferrer" className={legalLinkClass}>
          {t("termsOfService")}
        </a>{" "}
        {t("and")}{" "}
        <a href="https://movmash.com/privacy" target="_blank" rel="noopener noreferrer" className={legalLinkClass}>
          {t("privacyPolicy")}
        </a>
        {t("agreementSuffix")}
      </p>
    </>
  );
};

export default SignInButtons;

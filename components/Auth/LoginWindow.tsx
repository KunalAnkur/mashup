"use client";

import { PictureModal } from "@/components/UI/PictureModal";
import { homeArt } from "@/constants/assets";
import { useTranslations } from "@/i18n/I18nProvider";
import SignInButtons from "./SignInButtons";
import { useSignIn } from "./useSignIn";

/** What every Login button opens: the ways in, over the page the visitor is on. */
const LoginWindow = ({ open, onClose }: { open: boolean; onClose: () => void }) => {
  const t = useTranslations("auth.login");
  const { busy, signInWithGoogle, signInAsGuest } = useSignIn();

  return (
    <PictureModal
      open={open}
      onClose={onClose}
      look="top"
      art={homeArt.sidebar}
      artClassName="object-[50%_58%]"
      title={t("title")}
      text={t("text")}
      closeDisabled={busy !== null}
      closeOnBackdropClick={busy === null}
      closeOnEscape={busy === null}
    >
      <div className="mt-[22px] max-md:mt-5">
        <SignInButtons
          busy={busy}
          onGoogle={async (info) => {
            if (await signInWithGoogle(info)) onClose();
          }}
          onGuest={async () => {
            if (await signInAsGuest("home")) onClose();
          }}
        />
      </div>
    </PictureModal>
  );
};

export default LoginWindow;

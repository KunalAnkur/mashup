"use client";

import { useDispatch, useSelector } from "react-redux";
import type { RootState } from "@/lib/store";
import { logout } from "@/lib/store/slices/authSlice";
import { useLogoutMutation } from "@/lib/store/api/authApi";
import { roomWindowArt } from "@/constants/assets";
import { useTranslations } from "@/i18n/I18nProvider";
import { showError } from "@/utils/toast";
import { PictureModal } from "../UI/PictureModal";
import { pictureModalPrimaryButtonClass, pictureModalTextButtonClass } from "../UI/classTokens";

/** "Log out?", then signs out and goes Home. Used by both account menus and the Profile page. */
const LogoutConfirm = ({ open, onClose }: { open: boolean; onClose: () => void }) => {
  const dispatch = useDispatch();
  const { isAuthenticated, token } = useSelector((state: RootState) => state.auth);
  const [logoutApi, { isLoading }] = useLogoutMutation();
  const t = useTranslations("common");
  const tToast = useTranslations("toast");

  const confirm = async () => {
    try {
      if (isAuthenticated && token) await logoutApi().unwrap();
    } catch (error) {
      console.error("Logout failed:", error);
      showError(tToast("logoutFailed"), tToast("errorLoggingOut"));
    } finally {
      dispatch(logout());
      onClose();
      window.location.href = "/";
    }
  };

  return (
    <PictureModal
      open={open}
      onClose={onClose}
      look="top"
      art={roomWindowArt.leave}
      artClassName="object-[50%_45%]"
      title={t("confirmLogout")}
      text={t("confirmLogoutMessage")}
      closeDisabled={isLoading}
      closeOnBackdropClick={!isLoading}
      closeOnEscape={!isLoading}
      actions={
        <>
          <button type="button" onClick={confirm} disabled={isLoading} className={pictureModalPrimaryButtonClass}>
            {isLoading ? t("loggingOut") : t("logout")}
          </button>
          <button type="button" onClick={onClose} disabled={isLoading} className={pictureModalTextButtonClass}>
            {t("stay")}
          </button>
        </>
      }
    />
  );
};

export default LogoutConfirm;

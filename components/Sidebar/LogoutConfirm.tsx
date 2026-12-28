"use client";

import { useDispatch, useSelector } from "react-redux";
import { LuLogOut } from "react-icons/lu";
import type { RootState } from "@/lib/store";
import { logout } from "@/lib/store/slices/authSlice";
import { useLogoutMutation } from "@/lib/store/api/authApi";
import { useTranslations } from "@/i18n/I18nProvider";
import { showError } from "@/utils/toast";
import Modal, { ModalConfirmContent, modalConfirmSurfaceClass } from "../UI/Modal";

/** "Are you sure?", then signs out and goes Home. Used by the account menu and the Profile page. */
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
    <Modal
      open={open}
      onClose={onClose}
      closeOnBackdropClick={false}
      closeOnEscape={false}
      overlayClassName="logout-modal z-[9999]"
      panelClassName={modalConfirmSurfaceClass}
    >
      <ModalConfirmContent
        icon={<LuLogOut size={18} className="text-current" />}
        title={t("confirmLogout")}
        message={t("confirmLogoutMessage")}
        cancelLabel={t("cancel")}
        confirmLabel={isLoading ? t("loggingOut") : t("logout")}
        onCancel={onClose}
        onConfirm={confirm}
        confirmDisabled={isLoading}
      />
    </Modal>
  );
};

export default LogoutConfirm;

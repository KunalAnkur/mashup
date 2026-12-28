"use client";

import type { ReactNode } from "react";
import { LuX } from "react-icons/lu";
import { useTranslations } from "@/i18n/I18nProvider";
import Modal from "./Modal";
import {
  pictureModalBodyClass,
  pictureModalCloseClass,
  pictureModalFadeClass,
  pictureModalOverlayClass,
  pictureModalPanelClass,
  pictureModalPictureClass,
  pictureModalTitleClass,
} from "./classTokens";

export type PictureModalLook = "top" | "side" | "plain";

interface PictureModalProps {
  open: boolean;
  onClose: () => void;
  /** top: picture over centred text. side: picture beside the text. plain: no picture. */
  look: PictureModalLook;
  art?: string;
  /** Which part of the picture to keep, as an object-position class. */
  artClassName?: string;
  title: string;
  text?: ReactNode;
  children?: ReactNode;
  /** The buttons at the bottom, the main one first. */
  actions?: ReactNode;
  /** "top" windows centre their words; a form reads better from the side. */
  align?: "center" | "start";
  /** Off when the window's own buttons are the way out. */
  showClose?: boolean;
  closeDisabled?: boolean;
  closeOnBackdropClick?: boolean;
  closeOnEscape?: boolean;
  overlayClassName?: string;
}

/**
 * The room's small windows (invite, leave, plans, sign in, feedback): one frame, three looks.
 * On a phone all of them come up from the bottom, with the picture on top and the buttons at the
 * thumb. The picture shrinks first when the screen is short.
 */
export function PictureModal({
  open,
  onClose,
  look,
  art,
  artClassName = "object-center",
  title,
  text,
  children,
  actions,
  align = "center",
  showClose = true,
  closeDisabled = false,
  closeOnBackdropClick = true,
  closeOnEscape = true,
  overlayClassName = "",
}: PictureModalProps) {
  const tCommon = useTranslations("common");

  return (
    <Modal
      open={open}
      onClose={onClose}
      closeOnBackdropClick={closeOnBackdropClick}
      closeOnEscape={closeOnEscape}
      ariaLabel={title}
      overlayClassName={`${pictureModalOverlayClass} ${overlayClassName}`}
      panelClassName={pictureModalPanelClass[look]}
    >
      {showClose && (
        <button
          type="button"
          onClick={onClose}
          disabled={closeDisabled}
          aria-label={tCommon("close")}
          className={pictureModalCloseClass}
        >
          <LuX aria-hidden="true" />
        </button>
      )}
      {look !== "plain" && art && (
        <div className={pictureModalPictureClass[look]}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={art} alt="" className={`absolute inset-0 h-full w-full object-cover ${artClassName}`} />
          <span className={`${pictureModalFadeClass} ${look === "side" ? "md:hidden" : ""}`} aria-hidden="true" />
        </div>
      )}
      <div className={`${pictureModalBodyClass[look]} ${align === "start" ? "!text-start" : ""}`}>
        <h2 className={`${pictureModalTitleClass} ${look === "plain" && showClose ? "pe-11" : ""}`}>{title}</h2>
        {text && <p className="mt-2 text-balance text-[15px] leading-snug text-dashTextDim">{text}</p>}
        {children}
        {actions && <div className="mt-[22px] flex flex-col gap-2 max-md:mt-5 max-md:gap-1.5">{actions}</div>}
      </div>
    </Modal>
  );
}

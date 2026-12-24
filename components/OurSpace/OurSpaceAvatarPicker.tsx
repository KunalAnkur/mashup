"use client";

import { useRef } from "react";
import { useTranslations } from "@/i18n/I18nProvider";
import AvatarPicker from "@/components/UI/AvatarPicker";
import { ourSpacePhotoUploads, type AvatarKey } from "@/constants/assets";
import { useUpdateMeMutation, type OurSpaceMember } from "@/lib/store/api/ourSpaceApi";
import { showError, showSuccess } from "@/utils/toast";
import { ourSpaceFontVars } from "./fonts";
import { PHOTO_ACCEPT, useOurSpacePhoto } from "./useOurSpacePhoto";
import s from "./ourSpace.module.css";

/** The account's avatar window in Our space's look, plus your own photo when uploads are on. */
export default function OurSpaceAvatarPicker({ open, onClose, me }: { open: boolean; onClose: () => void; me: OurSpaceMember }) {
  const t = useTranslations("ourSpace.settings");
  const tErr = useTranslations("ourSpace.errors");
  const { busy, choose } = useOurSpacePhoto();
  const [updateMe] = useUpdateMeMutation();
  const fileRef = useRef<HTMLInputElement>(null);

  const upload = async (file: File) => {
    const error = await choose(file);
    if (error === "invalid") return showError(t("failedTitle"), t("failedBody"));
    if (error === "tooMany") return showError(t("tooMany"));
    if (error) return showError(tErr("generic"));
    showSuccess(t("saved"));
    onClose();
  };

  return (
    <AvatarPicker
      open={open}
      onClose={onClose}
      current={me.has_own_photo ? null : ((me.avatar_key as AvatarKey | null | undefined) ?? "google")}
      // An uploaded photo wins over the avatar here, so it goes when an avatar is picked.
      alsoSave={me.has_own_photo ? () => updateMe({ photo_upload_id: null }).unwrap() : undefined}
      busy={busy}
      panelClassName={ourSpaceFontVars}
      titleClassName={`${s.serif} text-2xl font-bold max-sm:text-[21px]`}
    >
      {ourSpacePhotoUploads ? (
        <>
          <button type="button" className={s.ghostBtn} disabled={busy} onClick={() => fileRef.current?.click()}>
            {t("uploadOwn")}
          </button>
          <input
            ref={fileRef}
            type="file"
            accept={PHOTO_ACCEPT}
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) upload(file);
            }}
          />
        </>
      ) : null}
    </AvatarPicker>
  );
}

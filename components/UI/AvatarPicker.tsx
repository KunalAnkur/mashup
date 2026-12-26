"use client";

import { useState, type ReactNode } from "react";
import { ImSpinner2 } from "react-icons/im";
import { LuCheck, LuX } from "react-icons/lu";
import { useDispatch, useSelector } from "react-redux";
import { AVATARS, avatarUrl, type AvatarKey } from "@/constants/assets";
import { useTranslations } from "@/i18n/I18nProvider";
import type { RootState } from "@/lib/store";
import { ourSpaceApi } from "@/lib/store/api/ourSpaceApi";
import { useUpdateProfileMutation } from "@/lib/store/api/userApi";
import { updateProfile as updateProfileAction } from "@/lib/store/slices/authSlice";
import { showError, showSuccess } from "@/utils/toast";
import SidebarAvatarChip from "../Sidebar/SidebarAvatarChip";
import Modal from "./Modal";

export type AvatarChoice = AvatarKey | "google";

/**
 * "Choose your picture": our drawn avatars and the Google photo. One tap saves it on the account,
 * so it shows everywhere in Movmash. Used on /profile and in Our space.
 */
export default function AvatarPicker({
  open,
  onClose,
  current,
  alsoSave,
  busy: otherBusy = false,
  panelClassName = "",
  titleClassName = "text-xl font-bold",
  children,
}: {
  open: boolean;
  onClose: () => void;
  /** What is marked as chosen; null marks nothing. Left out: the account's own choice. */
  current?: AvatarChoice | null;
  /** Something the page saves together with the choice. */
  alsoSave?: () => Promise<unknown>;
  busy?: boolean;
  panelClassName?: string;
  titleClassName?: string;
  children?: ReactNode;
}) {
  const t = useTranslations("avatarPicker");
  const dispatch = useDispatch();
  const user = useSelector((state: RootState) => state.auth.user);
  const [updateProfile] = useUpdateProfileMutation();
  const [saving, setSaving] = useState<AvatarChoice | null>(null);
  const busy = Boolean(saving) || otherBusy;
  const chosen = current === undefined ? ((user?.avatarKey as AvatarKey | null | undefined) ?? "google") : current;
  const googlePhoto = user?.googlePhoto ?? (user?.avatarKey ? null : user?.profile);

  const pick = async (choice: AvatarChoice) => {
    if (busy || !user) return;
    if (choice === chosen) return onClose();
    setSaving(choice);
    try {
      const { data } = await updateProfile({ id: user.id, avatar_key: choice === "google" ? null : choice }).unwrap();
      await alsoSave?.();
      dispatch(updateProfileAction({ profile: data.picture || "", avatarKey: data.avatar_key, googlePhoto: data.google_picture }));
      dispatch(ourSpaceApi.util.invalidateTags(["OurSpace"]));
      showSuccess(t("saved"));
      onClose();
    } catch {
      showError(t("failed"));
    } finally {
      setSaving(null);
    }
  };

  const mark = (choice: AvatarChoice) =>
    saving === choice ? (
      <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/55 text-white">
        <ImSpinner2 className="animate-spin" />
      </span>
    ) : chosen === choice && !saving ? (
      <span className="absolute -end-0.5 -top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-pink-400 text-white">
        <LuCheck size={13} strokeWidth={3.5} />
      </span>
    ) : null;
  const ring = (choice: AvatarChoice) =>
    chosen === choice ? "ring-[3px] ring-pink-400" : "ring-1 ring-white/10 group-hover:ring-2 group-hover:ring-white/50";

  return (
    <Modal
      open={open}
      onClose={onClose}
      closeOnBackdropClick={!busy}
      closeOnEscape={!busy}
      ariaLabel={t("title")}
      panelClassName={`max-w-[460px] ${panelClassName}`}
    >
      <div data-avatar-picker className="flex w-full flex-col gap-4 rounded-[28px] bg-[#15111a] p-6 text-[#f6f4f2] ring-1 ring-white/[0.08]">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className={`m-0 ${titleClassName}`}>{t("title")}</h2>
            <p className="m-0 mt-1 text-[14px] text-[#b7b2ba]">{t("hint")}</p>
          </div>
          <button
            type="button"
            aria-label={t("close")}
            disabled={busy}
            className="-me-2 -mt-1 flex h-9 w-9 shrink-0 items-center justify-center text-[#8f8994] transition-colors hover:text-white"
            onClick={onClose}
          >
            <LuX size={19} />
          </button>
        </div>
        <div role="radiogroup" aria-label={t("title")} className="flex flex-col gap-4">
          <div className="grid grid-cols-5 gap-3 sm:gap-4">
            {AVATARS.map((key, i) => (
              <button
                key={key}
                type="button"
                role="radio"
                aria-checked={chosen === key}
                aria-label={t("avatar", { n: i + 1 })}
                disabled={busy}
                className="group relative aspect-square w-full rounded-full"
                onClick={() => pick(key)}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={avatarUrl(key)}
                  alt=""
                  className={`h-full w-full rounded-full bg-[#2a1424] object-cover transition-shadow ${ring(key)}`}
                />
                {mark(key)}
              </button>
            ))}
          </div>
          <button
            type="button"
            role="radio"
            aria-checked={chosen === "google"}
            aria-label={t("google")}
            disabled={busy}
            className="group flex items-center gap-3 self-start rounded-full pe-4 text-[14px] font-semibold"
            onClick={() => pick("google")}
          >
            <span className={`relative rounded-full [&>span]:!rounded-full ${ring("google")}`}>
              <SidebarAvatarChip name={user?.name || user?.username || "?"} photoUrl={googlePhoto} large />
              {mark("google")}
            </span>
            {t("google")}
          </button>
        </div>
        {children}
      </div>
    </Modal>
  );
}

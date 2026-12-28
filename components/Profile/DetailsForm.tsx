"use client";

import { useState, type FormEvent } from "react";
import { useDispatch, useSelector } from "react-redux";
import { ImSpinner2 } from "react-icons/im";
import { LuAtSign, LuMail } from "react-icons/lu";
import type { RootState } from "@/lib/store";
import { useUpdateProfileMutation } from "@/lib/store/api/userApi";
import { updateProfile as updateProfileAction } from "@/lib/store/slices/authSlice";
import { useTranslations } from "@/i18n/I18nProvider";
import { Input } from "@/components/UI";
import { isUsernameTaken } from "@/utils/apiError";
import { showError, showSuccess } from "@/utils/toast";
import { validateUsername } from "@/utils/validation";
import {
  profileFieldClass,
  profileFieldInputClass,
  profileFieldLabelClass,
  profileHeadingClass,
  profileSaveButtonClass,
} from "@/components/UI/classTokens";

/** Name and username can change; the email is only shown. Save wakes up once something changed. */
export default function DetailsForm() {
  const dispatch = useDispatch();
  const user = useSelector((state: RootState) => state.auth.user);
  const [updateProfile, { isLoading: isSaving }] = useUpdateProfileMutation();
  const t = useTranslations("panel.settings");
  const tCommon = useTranslations("common");

  // null: not touched, so the account's own value shows.
  const [nameDraft, setNameDraft] = useState<string | null>(null);
  const [usernameDraft, setUsernameDraft] = useState<string | null>(null);
  const [usernameError, setUsernameError] = useState("");
  const name = nameDraft ?? user?.name ?? "";
  const username = usernameDraft ?? user?.username ?? "";
  const changed = name.trim() !== (user?.name ?? "") || username.trim() !== (user?.username ?? "");
  const canSave = changed && !!name.trim() && !!username.trim() && !usernameError && !isSaving;

  const onUsername = (next: string) => {
    setUsernameDraft(next);
    const problem = next.trim() ? validateUsername(next) : null;
    setUsernameError(problem ? t(problem) : "");
  };

  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (!canSave) return;
    if (!user?.id) {
      showError(tCommon("error"), t("userNotFound"));
      return;
    }
    const problem = validateUsername(username);
    if (problem) {
      setUsernameError(t(problem));
      return;
    }
    try {
      const result = await updateProfile({ id: user.id, name: name.trim(), username: username.trim() }).unwrap();
      if (result.data) {
        dispatch(updateProfileAction({ name: result.data.name, username: result.data.username }));
      }
      setNameDraft(null);
      setUsernameDraft(null);
      showSuccess(t("profileUpdated"));
    } catch (error: unknown) {
      const taken = isUsernameTaken(error);
      if (taken) setUsernameError(t("usernameTaken"));
      showError(t("updateFailed"), t(taken ? "usernameTaken" : "updateFailedDescription"));
    }
  };

  return (
    <form onSubmit={save} noValidate>
      <h2 className={profileHeadingClass}>{t("yourDetails")}</h2>
      <div className="flex flex-col gap-4 min-[761px]:gap-5">
        <div>
          <label htmlFor="profile-name" className={profileFieldLabelClass}>
            {t("name")}
          </label>
          <div className={profileFieldClass}>
            <Input
              id="profile-name"
              variant="raw"
              autoComplete="name"
              value={name}
              onChange={(event) => setNameDraft(event.target.value)}
              placeholder={t("enterName")}
              className={profileFieldInputClass}
              disabled={isSaving}
            />
          </div>
        </div>

        <div>
          <label htmlFor="profile-username" className={profileFieldLabelClass}>
            {t("username")}
          </label>
          <div className={`${profileFieldClass} ${usernameError ? "ring-2 ring-rose-400/80" : ""}`}>
            <LuAtSign aria-hidden="true" size={20} className="shrink-0 text-dashTextMute" />
            <Input
              id="profile-username"
              variant="raw"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              value={username}
              onChange={(event) => onUsername(event.target.value)}
              placeholder={t("username")}
              className={profileFieldInputClass}
              disabled={isSaving}
              aria-invalid={Boolean(usernameError)}
              aria-describedby={usernameError ? "profile-username-error" : undefined}
            />
          </div>
          {usernameError ? (
            <p id="profile-username-error" role="alert" className="ms-1 mt-2 text-[14.5px] font-medium text-rose-300">
              {usernameError}
            </p>
          ) : null}
        </div>

        {user?.email && !user.isGuestUser ? (
          <div>
            <span className={profileFieldLabelClass}>{t("emailAddress")}</span>
            <div className={`${profileFieldClass} !bg-[#121015] !text-[#a9a2ad]`}>
              <LuMail aria-hidden="true" size={20} className="shrink-0 text-dashTextMute" />
              <span className="min-w-0 truncate">{user.email}</span>
            </div>
          </div>
        ) : null}
      </div>
      <button type="submit" disabled={!canSave} className={profileSaveButtonClass}>
        {isSaving ? <ImSpinner2 aria-hidden="true" className="animate-spin" /> : null}
        {t("saveChanges")}
      </button>
    </form>
  );
}

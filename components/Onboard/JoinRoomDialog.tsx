"use client";

import { useEffect, useRef } from "react";
import { ImSpinner2 } from "react-icons/im";
import { LuCircleAlert } from "react-icons/lu";

import { Input } from "@/components/UI";
import { PictureModal } from "@/components/UI/PictureModal";
import { joinDialogErrorClass, joinDialogInputClass, joinDialogSubmitClass } from "@/components/UI/classTokens";
import { homeArt } from "@/constants/assets";
import { useJoinRoom } from "@/hooks";
import { useTranslations } from "@/i18n/I18nProvider";

/** Join someone's room with the code they sent. */
export function JoinRoomDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useTranslations("home");

  return (
    <PictureModal
      open={open}
      onClose={onClose}
      look="top"
      align="start"
      art={homeArt.join}
      title={t("joinTitle")}
      text={t("joinHint")}
    >
      <JoinForm />
    </PictureModal>
  );
}

/** Its own component so each opening starts with an empty field. */
function JoinForm() {
  const t = useTranslations("home");
  const { roomId, isJoining, joinError, isJoinDisabled, inputRef, handleRoomIdChange, handleJoinRoom } =
    useJoinRoom();

  // After the window's own first focus, which would land on the close button.
  const focused = useRef(false);
  useEffect(() => {
    if (focused.current) return;
    focused.current = true;
    const timer = setTimeout(() => inputRef.current?.focus(), 60);
    return () => clearTimeout(timer);
  }, [inputRef]);

  return (
    <form
      className="mt-5"
      onSubmit={(event) => {
        event.preventDefault();
        if (!isJoinDisabled) handleJoinRoom();
      }}
    >
      <Input
        ref={inputRef}
        variant="raw"
        type="text"
        aria-label={t("joinPlaceholder")}
        aria-invalid={Boolean(joinError)}
        aria-describedby={joinError ? "join-room-error" : undefined}
        placeholder={t("joinPlaceholder")}
        value={roomId}
        onChange={handleRoomIdChange}
        disabled={isJoining}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="characters"
        spellCheck={false}
        dir="ltr"
        className={`${joinDialogInputClass} ${roomId ? "tracking-[0.22em]" : "rtl:text-right"} ${
          joinError ? "!outline-rose-400" : "outline-transparent focus:!outline-pink-600/70"
        }`}
      />
      {joinError ? (
        <p id="join-room-error" role="alert" className={joinDialogErrorClass}>
          <LuCircleAlert className="mt-0.5 shrink-0 text-[17px]" aria-hidden="true" />
          {joinError}
        </p>
      ) : null}
      <button type="submit" disabled={isJoinDisabled || isJoining} aria-busy={isJoining} className={joinDialogSubmitClass}>
        {isJoining ? <ImSpinner2 className="animate-spin" aria-hidden="true" /> : null}
        {isJoining ? t("starting") : t("joinButton")}
      </button>
    </form>
  );
}

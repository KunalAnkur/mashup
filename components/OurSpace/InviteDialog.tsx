"use client";

import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { LuCheck, LuCopy, LuLink2, LuMail, LuShare2, LuX } from "react-icons/lu";
import { Modal } from "@/components/UI";
import { useLocale, useTranslations } from "@/i18n/I18nProvider";
import type { RootState } from "@/lib/store";
import {
  ourSpaceErrorType,
  useCancelInviteMutation,
  useCreateInviteMutation,
  type OurSpaceInvite,
} from "@/lib/store/api/ourSpaceApi";
import { showError, showSuccess } from "@/utils/toast";
import { looksLikeEmail } from "./format";
import s from "./ourSpace.module.css";

/** Which card opened the window, for the title on top ("Plan movie nights together"). */
export type InviteContext = "streak" | "visit" | "movieNight" | "question" | "dates" | "upNext" | "memories";

const CONTEXT: Record<InviteContext, { emoji: string; key: string }> = {
  streak: { emoji: "🔥", key: "ctxStreak" },
  visit: { emoji: "✈️", key: "ctxVisit" },
  movieNight: { emoji: "🎟️", key: "ctxMovieNight" },
  question: { emoji: "💬", key: "ctxQuestion" },
  dates: { emoji: "📅", key: "ctxDates" },
  upNext: { emoji: "🎬", key: "ctxUpNext" },
  memories: { emoji: "📸", key: "ctxMemories" },
};

type EmailProblem = "badEmail" | "ownEmail" | "limit" | "emailFailed" | "generic" | "network";

/** Phones get the system share sheet (WhatsApp, Messages…); computers copy to the clipboard. */
function prefersShareSheet(): boolean {
  if (typeof navigator === "undefined" || typeof navigator.share !== "function") return false;
  return typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;
}

/**
 * The invite window. One invite, one link: copy it, or also send it by email. Once an invite
 * is open the window shows that same link with Copy and Cancel, any time it is opened again.
 */
export default function InviteDialog({
  open,
  onClose,
  context,
  invite,
}: {
  open: boolean;
  onClose: () => void;
  context: InviteContext | null;
  /** The open invite from the Our space page, if any. */
  invite: OurSpaceInvite | null;
}) {
  const t = useTranslations("ourSpace.invite");
  const tErr = useTranslations("ourSpace.errors");
  const locale = useLocale();
  const myEmail = useSelector((state: RootState) => state.auth.user?.email || "");
  const [createInvite, { isLoading: creating }] = useCreateInviteMutation();
  const [cancelInvite, { isLoading: cancelling }] = useCancelInviteMutation();

  const [email, setEmail] = useState("");
  const [problem, setProblem] = useState<EmailProblem | null>(null);
  const [made, setMade] = useState<OurSpaceInvite | null>(null);
  const [justDid, setJustDid] = useState<"sent" | "copied" | null>(null);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState<"link" | "email" | null>(null);
  const [showEmail, setShowEmail] = useState(false);
  const [share] = useState(prefersShareSheet);

  // A fresh start each time the window opens.
  useEffect(() => {
    if (!open) return;
    setEmail("");
    setProblem(null);
    setJustDid(null);
    setCopied(false);
    setMade(null);
    setShowEmail(false);
  }, [open]);

  // The page's own copy wins once it has caught up; ours covers the moment in between.
  const current = invite ?? made;

  /** Copies (or shares) a link. False when the browser refused, so the link stays visible. */
  const deliver = async (url: string): Promise<boolean> => {
    if (share) {
      try {
        await navigator.share({ url });
        return true;
      } catch (e) {
        // Closing the share sheet is not a failure.
        return (e as Error)?.name === "AbortError";
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      return true;
    } catch {
      return false;
    }
  };

  const fail = (type: string) => {
    // INVITE_NOT_FOUND: accepted meanwhile; the page behind reloads and shows it.
    if (type === "GUEST_NOT_ALLOWED" || type === "ALREADY_LINKED" || type === "INVITE_NOT_FOUND") {
      if (type === "ALREADY_LINKED") showError(t("alreadyLinked"));
      onClose();
      return;
    }
    showError(type === "NETWORK" ? tErr("network") : tErr("generic"));
  };

  const copyLink = async () => {
    if (current?.url) {
      if (await deliver(current.url)) setJustDid((was) => was ?? "copied");
      return;
    }
    setBusy("link");
    try {
      const { invite: fresh } = await createInvite({ channel: "link", locale }).unwrap();
      setMade(fresh);
      if (fresh.url && (await deliver(fresh.url))) setJustDid("copied");
    } catch (e) {
      fail(ourSpaceErrorType(e));
    } finally {
      setBusy(null);
    }
  };

  const sendEmail = async () => {
    const value = email.trim();
    if (!looksLikeEmail(value)) return setProblem("badEmail");
    if (myEmail && value.toLowerCase() === myEmail.toLowerCase()) return setProblem("ownEmail");
    setProblem(null);
    setBusy("email");
    try {
      const { invite: fresh } = await createInvite({ channel: "email", email: value, locale }).unwrap();
      setMade(fresh);
      setCopied(false);
      setJustDid("sent");
    } catch (e) {
      const type = ourSpaceErrorType(e);
      const mapped: Partial<Record<string, EmailProblem>> = {
        OWN_EMAIL: "ownEmail",
        INVITE_LIMIT: "limit",
        INVITE_EMAIL_FAILED: "emailFailed",
        VALIDATION_ERROR: "badEmail",
        NETWORK: "network",
      };
      if (type === "GUEST_NOT_ALLOWED" || type === "ALREADY_LINKED") fail(type);
      else setProblem(mapped[type] ?? "generic");
    } finally {
      setBusy(null);
    }
  };

  const cancel = async () => {
    if (!current) return;
    try {
      await cancelInvite(current.id).unwrap();
      setMade(null);
      setJustDid(null);
      setCopied(false);
      showSuccess(t("cancelled"));
    } catch (e) {
      fail(ourSpaceErrorType(e));
    }
  };

  const problemText =
    problem === "generic" ? tErr("generic") : problem === "network" ? tErr("network") : problem ? t(problem) : "";

  const closeButton = (
    <button
      type="button"
      onClick={onClose}
      aria-label={t("close")}
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#2a262e] text-white/70 transition-colors hover:bg-white/[0.12] hover:text-white"
    >
      <LuX size={16} />
    </button>
  );

  const linkRow = current?.url ? (
    <div className={s.urlBox}>
      <span className={s.urlText}>{current.url.replace(/^https?:\/\//, "")}</span>
      <button type="button" className={s.smallBtn} onClick={copyLink}>
        {share ? <LuShare2 size={14} /> : copied ? <LuCheck size={14} /> : <LuCopy size={14} />}
        {share ? t("share") : copied ? t("copied") : t("copy")}
      </button>
    </div>
  ) : null;

  const emoji = context ? CONTEXT[context].emoji : "💞";
  const head = (title: string, sub?: string) => (
    <>
      <div className="-mb-2 flex justify-end">{closeButton}</div>
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-white/[0.07] text-[28px]" aria-hidden="true">
        {justDid ? "✅" : current ? "⏳" : emoji}
      </span>
      <div className="flex flex-col items-center gap-1.5 text-center">
        <b className="text-2xl">{title}</b>
        {sub ? <span className="text-[14px] text-[#b7b2ba]">{sub}</span> : null}
      </div>
    </>
  );

  const body = current ? (
    <>
      {head(
        justDid === "sent" ? t("sentTitle") : justDid === "copied" ? t("copiedTitle") : t("waitingTitle"),
        current.email ? t("sentTo", { email: current.email }) : undefined,
      )}
      {linkRow}
      <button type="button" className={`${s.link} mx-auto text-[14.5px]`} onClick={cancel} disabled={cancelling}>
        {t("cancel")}
      </button>
    </>
  ) : (
    <>
      {head(context ? t(CONTEXT[context].key) : t("title"), context ? t("needPartner") : undefined)}
      <button type="button" className={`${s.cta} w-full`} onClick={copyLink} disabled={busy !== null}>
        {busy === "link" ? <span className={s.spinner} /> : share ? <LuShare2 size={17} /> : <LuLink2 size={17} />}
        {share ? t("shareLink") : t("copyLink")}
      </button>
      {showEmail ? (
        <form
          className="flex flex-col gap-2"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            void sendEmail();
          }}
        >
          <div className="flex gap-2.5">
            <input
              type="email"
              inputMode="email"
              autoComplete="off"
              autoFocus
              dir="ltr"
              aria-label={t("emailPlaceholder")}
              aria-invalid={problem ? true : undefined}
              aria-describedby={problem ? "os-invite-problem" : undefined}
              placeholder={t("emailPlaceholder")}
              className={s.input}
              value={email}
              maxLength={320}
              onChange={(e) => {
                setEmail(e.target.value);
                if (problem) setProblem(null);
              }}
            />
            <button type="submit" className={`${s.ghostBtn} !bg-white !text-[#1d1220]`} disabled={busy !== null || creating}>
              {busy === "email" ? <span className={`${s.spinner} !border-black/20 !border-t-black`} /> : null}
              {t("send")}
            </button>
          </div>
          {problem ? (
            <p id="os-invite-problem" role="alert" className="px-2 text-[14.5px] font-medium text-rose-300">
              {problemText}
            </p>
          ) : null}
        </form>
      ) : (
        <button type="button" className={`${s.link} mx-auto inline-flex items-center gap-1.5 text-[14.5px]`} onClick={() => setShowEmail(true)}>
          <LuMail size={14} />
          {t("byEmail")}
        </button>
      )}
    </>
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      overlayClassName="!bg-[rgba(9,8,12,.72)] !backdrop-blur-none max-[640px]:!items-end max-[640px]:!p-0"
      panelClassName="max-w-[460px] max-[640px]:max-w-none"
    >
      <div
        className={`${s.window} max-[640px]:!max-w-none max-[640px]:!rounded-b-none max-[640px]:pb-[calc(24px+env(safe-area-inset-bottom))]`}
        aria-busy={busy !== null || undefined}
      >
        {body}
      </div>
    </Modal>
  );
}

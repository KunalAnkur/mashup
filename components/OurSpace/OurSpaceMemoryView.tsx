"use client";

import { formatVideoTime } from "@/utils/timeFormatter";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useLocale, useTranslations } from "@/i18n/I18nProvider";
import { Modal } from "@/components/UI";
import { ourSpaceArt } from "@/constants/assets";
import {
  useDeleteMemoryMutation,
  useRenameMemoryMutation,
  type OurSpaceMemory,
} from "@/lib/store/api/ourSpaceApi";
import { showError } from "@/utils/toast";
import { AddedTag } from "./OurSpaceAddMemory";
import { hoursMinutesText, usePhone, useSourceLabel } from "./OurSpaceTogether";
import { ourSpaceFontVars } from "./fonts";
import { firstName, shortDay } from "./format";
import OurSpaceAvatar from "./OurSpaceAvatar";
import { QuestionPaper, useQuestionText } from "./OurSpaceQuestion";
import s from "./ourSpace.module.css";

/** The memory isn't there any more (deleted by the partner while it was open). */
const isGone = (error: unknown) => (error as { status?: unknown } | null)?.status === 404;

function Ic({ size = 16, children }: { size?: number; children: ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="shrink-0"
    >
      {children}
    </svg>
  );
}
const CLOSE = <path d="M6 6l12 12M18 6L6 18" />;
const PEN = (
  <>
    <path d="M4 20h4L19 9l-4-4L4 16z" />
    <path d="M14 6l4 4" />
  </>
);
const BIN = <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />;

/** The memory's big picture: the full photo when there is one. */
function bigPicture(m: OurSpaceMemory): string {
  if (m.photo_url) return m.photo_url;
  if (m.art_key) return ourSpaceArt[m.art_key];
  return m.kind === "game_night" ? ourSpaceArt.ticket : ourSpaceArt.memory;
}

/**
 * Tapping a memory opens it: the big polaroid and what it was. Rename (typed right on the
 * polaroid) and Delete (for both, after asking) are the options under it.
 */
export default function MemoryView({
  memory,
  meId,
  partnerName,
  photos,
  onClose,
  onDeleted,
}: {
  memory: OurSpaceMemory | null;
  meId: string;
  partnerName: string;
  /** Faces for a question memory's answers. */
  photos?: { me: string | null; partner: string | null; myName: string };
  onClose: () => void;
  /** Right after a delete, before the lists reload: lets a list drop the card at once. */
  onDeleted?: (id: string) => void;
}) {
  const t = useTranslations("ourSpace.memories");
  const tTo = useTranslations("ourSpace.together");
  const tErr = useTranslations("ourSpace.errors");
  const tQ = useTranslations("ourSpace.question");
  const locale = useLocale();
  const phone = usePhone();
  const questionText = useQuestionText();
  const sourceLabel = useSourceLabel();
  const [rename, { isLoading: renaming }] = useRenameMemoryMutation();
  const [remove, { isLoading: removing }] = useDeleteMemoryMutation();
  const [mode, setMode] = useState<"view" | "rename" | "delete">("view");
  const [value, setValue] = useState("");
  // The open memory stays on screen while the window closes. A newer copy of the same memory
  // (the partner renamed it) shows at once, without leaving a rename you're typing.
  const [shown, setShown] = useState<OurSpaceMemory | null>(memory);
  useEffect(() => {
    if (memory) setShown(memory);
  }, [memory]);
  useEffect(() => {
    if (memory) {
      setValue(memory.title ?? "");
      setMode("view");
    }
    // Only when another memory opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [memory?.id]);
  // Back from renaming or from "Delete for both?", the button that started it gets the focus
  // again (the field or the question it was on is gone), unless something else already has it.
  const renameRef = useRef<HTMLButtonElement>(null);
  const deleteRef = useRef<HTMLButtonElement>(null);
  const lastMode = useRef(mode);
  useEffect(() => {
    const was = lastMode.current;
    lastMode.current = mode;
    if (mode !== "view" || (document.activeElement && document.activeElement !== document.body)) return;
    if (was === "rename") renameRef.current?.focus();
    if (was === "delete") deleteRef.current?.focus();
  }, [mode]);
  const busy = renaming || removing;
  const close = () => !busy && onClose();

  const m = shown;
  const partner = firstName(partnerName);
  const added = Boolean(m?.created_by);
  const capital = (text: string) => text.charAt(0).toLocaleUpperCase(locale) + text.slice(1);
  const lower = (text: string) => text.charAt(0).toLocaleLowerCase(locale) + text.slice(1);
  const kindName = (x: OurSpaceMemory) =>
    x.kind === "game_night" ? tTo("gameNight") : tTo("filmNight");
  const q = m?.kind === "question" ? m.question ?? null : null;
  const main = q
    ? questionText(q.text, q.suggestion_key)
    : m
      ? m.title || m.auto_title || sourceLabel(m.source_type) || kindName(m)
      : "";
  const date = m ? shortDay(`${m.happened_on}T12:00:00Z`, locale) : "";

  const save = async () => {
    if (!m) return;
    const title = value.trim();
    if (added && !title) return;
    try {
      await rename({ id: m.id, title }).unwrap();
      setShown({ ...m, title: title || null });
      setMode("view");
    } catch (error) {
      if (!isGone(error)) return showError(tErr("generic"));
      // The partner deleted it meanwhile.
      showError(tErr("memoryGone"));
      onDeleted?.(m.id);
      onClose();
    }
  };

  const del = async () => {
    if (!m) return;
    try {
      await remove(m.id).unwrap();
    } catch (error) {
      // Already deleted by the partner: what you asked for is done.
      if (!isGone(error)) return showError(tErr("generic"));
    }
    onDeleted?.(m.id);
    onClose();
  };

  const rows: [string, string][] = [];
  if (m) {
    rows.push([t("viewWhen"), date]);
    if (added) {
      const what =
        m.kind === "day_together"
          ? t("kindDay")
          : m.kind === "film_night"
            ? m.place
              ? `${t("kindFilm")} · ${lower(m.place === "cinema" ? t("atCinema") : t("atHome"))}`
              : t("kindFilm")
            : t("kindOther");
      rows.push([t("viewWhat"), what]);
      rows.push([t("viewAddedBy"), m.created_by === meId ? t("you") : partner]);
    } else {
      if (m.seconds) rows.push([m.kind === "game_night" ? t("viewPlayed") : t("viewWatched"), hoursMinutesText(locale, m.seconds)]);
      const how = sourceLabel(m.source_type);
      if (how) rows.push([t("viewHow"), capital(how)]);
      // "Save moment" in the room: only the minutes, in film order.
      if (m.moments?.length) {
        const timed = m.moments.flatMap((moment) =>
          moment.position_seconds === null ? [] : [formatVideoTime(moment.position_seconds)]
        );
        const untimed = m.moments.length - timed.length;
        if (untimed) timed.push(untimed > 1 ? `${t("viewMomentNoTime")} ×${untimed}` : t("viewMomentNoTime"));
        rows.push([t("viewMoments"), timed.join(" · ")]);
      }
      if (m.title && m.auto_title && m.title !== m.auto_title) rows.push([t("viewWasOn"), m.auto_title]);
    }
  }

  const closeButton = (size: number) => (
    <button
      type="button"
      aria-label={t("close")}
      className="flex shrink-0 cursor-pointer items-center justify-center rounded-full border-0 bg-white/[0.06] text-[#b7b2ba]"
      style={{ width: size, height: size }}
      onClick={close}
    >
      <Ic size={15}>{CLOSE}</Ic>
    </button>
  );

  const polaroid = (width: number, height: number, tilt: string) =>
    m ? (
      <div style={{ width }} className="shrink-0">
        <div className={`${s.polaroid} !w-auto`} style={{ transform: `rotate(${tilt})` }}>
          <div
            className="relative overflow-hidden rounded-[2px] bg-[#2a1424] bg-cover bg-center"
            style={{ height, backgroundImage: `url(${bigPicture(m)})` }}
          >
            {added ? <AddedTag label={m.created_by === meId ? t("addedByYou") : t("addedByThem", { name: partner })} /> : null}
            {m.seconds ? (
              <span className={s.amDur} dir="ltr">
                {hoursMinutesText(locale, m.seconds)}
              </span>
            ) : null}
          </div>
          {mode === "rename" ? (
            <form
              className="flex flex-col gap-2"
              style={{ padding: "10px 4px 12px" }}
              onSubmit={(e) => {
                e.preventDefault();
                save();
              }}
            >
              <label htmlFor="mv-name" className="sr-only">
                {tTo("nameMemory")}
              </label>
              <input
                id="mv-name"
                className={`${s.hand} h-10 w-full border-0 border-b-2 border-solid border-[#db2777] bg-transparent px-0.5 text-[25px] text-[#2a2230] outline-none`}
                value={value}
                maxLength={120}
                dir="auto"
                autoFocus
                onFocus={(e) => e.target.select()}
                placeholder={m.auto_title || tTo("namePlaceholder")}
                onChange={(e) => setValue(e.target.value)}
                disabled={busy}
              />
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-[#7a6f80]">{t("renameHint", { name: partner })}</span>
                <button
                  type="submit"
                  className="flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-2xl border-0 bg-[#2a1424] px-3.5 text-[13px] font-bold text-white disabled:opacity-50"
                  disabled={busy || (added && !value.trim())}
                >
                  {renaming ? <span className={`${s.spinner} !h-3.5 !w-3.5`} /> : null}
                  {t("saveName")}
                </button>
              </div>
            </form>
          ) : (
            <div style={{ padding: "9px 4px 12px" }}>
              <div dir="auto" className={`${s.hand} break-words leading-none`} style={{ fontSize: phone ? 22 : 25 }}>
                {main}
              </div>
              <div className="mt-[3px] text-[11px] text-[#7a6f80]">{date}</div>
            </div>
          )}
        </div>
      </div>
    ) : null;

  const deleteContent = m ? (
    <div className="flex flex-col gap-[18px]">
      <div className="flex items-center justify-between gap-3">
        <h2 className={`${s.serif} m-0 text-2xl font-bold`}>{t("deleteTitle")}</h2>
        {closeButton(34)}
      </div>
      <div className="flex items-center gap-4">
        <div className="w-[90px] shrink-0">
          <div className={`${s.polaroid} !w-auto`}>
            {q ? (
              <QuestionPaper text={main} className="h-[70px] !p-2 [&_.line-clamp-4]:!text-[10px]" />
            ) : (
              <div className="h-[70px] rounded-[2px] bg-[#2a1424] bg-cover bg-center" style={{ backgroundImage: `url(${bigPicture(m)})` }} />
            )}
            <div style={{ padding: "9px 4px 12px" }}>
              <div dir="auto" className={`${s.hand} truncate text-base leading-none`}>
                {q ? tQ("title") : main}
              </div>
            </div>
          </div>
        </div>
        <p className="m-0 text-[15px] leading-[1.45] text-[#cfc8d4]">{t("deleteBody", { title: main, name: partner })}</p>
      </div>
      <div className="flex gap-2.5">
        <button
          type="button"
          className={`${s.pill} !h-12 flex-1 justify-center !bg-white/[0.06] !text-[#f6f4f2]`}
          onClick={() => setMode("view")}
          disabled={busy}
          autoFocus
        >
          {t("keep")}
        </button>
        <button
          type="button"
          className="flex h-12 flex-1 cursor-pointer items-center justify-center gap-2 rounded-3xl border-0 bg-[#e11d48] text-[15px] font-bold text-white disabled:opacity-60"
          onClick={del}
          disabled={busy}
        >
          {removing ? <span className={`${s.spinner} !h-4 !w-4`} /> : null}
          {t("deleteBoth")}
        </button>
      </div>
    </div>
  ) : null;

  const actions = (
    <div className="mt-5 flex gap-2.5">
      <button
        ref={renameRef}
        type="button"
        className={`${s.pill} !h-[46px]`}
        onClick={() => setMode("rename")}
        disabled={mode === "rename"}
      >
        <Ic size={15}>{PEN}</Ic>
        {t("rename")}
      </button>
      <button
        ref={deleteRef}
        type="button"
        aria-label={t("delete")}
        className={`${s.pill} !h-[46px] !w-[46px] justify-center !bg-[rgba(225,29,72,.12)] !p-0 !text-[#fb7185]`}
        onClick={() => setMode("delete")}
      >
        <Ic>{BIN}</Ic>
      </button>
    </div>
  );

  const details = (
    <div className="flex min-w-0 flex-col">
      {rows.map(([label, text]) => (
        <div key={label} className="flex justify-between gap-4 border-0 border-b border-solid border-white/[0.06] py-3 text-[14px]">
          <span className="shrink-0 text-[#a39da7]">{label}</span>
          {/* Saved moments can be a long list: it wraps instead of being cut. */}
          <b dir="auto" className={`min-w-0 text-end ${label === t("viewMoments") ? "break-words" : "truncate"}`}>
            {text}
          </b>
        </div>
      ))}
      {actions}
    </div>
  );

  return (
    <Modal
      open={memory !== null}
      onClose={close}
      ariaLabel={main}
      overlayClassName="!bg-[rgba(6,4,9,.74)] !backdrop-blur-[5px] max-sm:!items-end max-sm:!p-0"
      panelClassName={`${ourSpaceFontVars} ${mode === "delete" ? "sm:max-w-[440px]" : q ? "sm:max-w-[480px]" : "sm:max-w-[760px]"} max-sm:!max-w-none`}
    >
      <div
        className={`${s.dtWin} gap-[18px] p-[26px] max-sm:!rounded-b-none max-sm:!px-5 max-sm:!pb-7 max-sm:!pt-2.5 max-h-[calc(100dvh-32px)] overflow-y-auto max-sm:max-h-[calc(100dvh-70px)]`}
        style={{ background: "#151219", borderRadius: phone ? undefined : 26 }}
      >
        {phone ? <span className={s.dtGrab} aria-hidden="true" /> : null}
        {mode === "delete" ? (
          deleteContent
        ) : q && m ? (
          <>
            <div className="flex items-center justify-between gap-3">
              <span className="text-[13px] text-[#a39da7]">
                {date} · {q.asked_by === meId ? tQ("youAsked") : tQ("theyAsked", { name: partner })}
              </span>
              {closeButton(34)}
            </div>
            <h2 dir="auto" className={`${s.serif} m-0 break-words text-[26px] font-semibold leading-tight`}>
              {main}
            </h2>
            <div className="flex flex-col gap-3.5">
              {[...q.answers]
                .sort((a, b) => Number(b.user_id === q.asked_by) - Number(a.user_id === q.asked_by))
                .map((a) => {
                  const mine = a.user_id === meId;
                  return (
                    <div key={a.user_id} className="grid grid-cols-[40px_minmax(0,1fr)] items-start gap-3">
                      <OurSpaceAvatar
                        name={mine ? photos?.myName ?? "" : partnerName}
                        photoUrl={(mine ? photos?.me : photos?.partner) ?? null}
                        size={40}
                      />
                      <div className="min-w-0">
                        <div dir="auto" className="mb-1.5 text-[13px] font-bold text-[#ede7f0]">
                          {mine ? t("you") : partner}
                        </div>
                        <div
                          dir="auto"
                          className="whitespace-pre-wrap break-words rounded-[6px_18px_18px_18px] bg-[#221a28] px-4 py-3.5 text-[15px] leading-snug rtl:rounded-[18px_6px_18px_18px]"
                        >
                          {a.text}
                        </div>
                      </div>
                    </div>
                  );
                })}
            </div>
            <div className="flex justify-end">
              <button
                ref={deleteRef}
                type="button"
                className="cursor-pointer border-0 bg-transparent p-0 text-[14px] font-semibold text-[#fca5a5]"
                onClick={() => setMode("delete")}
              >
                {t("deleteBoth")}
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="flex items-center justify-between gap-3">
              <h2 dir="auto" className={`${s.serif} m-0 min-w-0 truncate text-2xl font-bold`}>
                {main}
              </h2>
              {closeButton(34)}
            </div>
            {phone ? (
              <div className="flex flex-col items-center gap-2">
                {polaroid(230, 170, "-2deg")}
                <div className="w-full">{details}</div>
              </div>
            ) : (
              <div className="grid grid-cols-[290px_minmax(0,1fr)] items-start gap-[30px]">
                <div className="p-1.5">{polaroid(278, 230, "-2deg")}</div>
                {details}
              </div>
            )}
          </>
        )}
      </div>
    </Modal>
  );
}

"use client";

import { chatNoteIconClass, chatNoteLineClass } from "@/components/Panel/ChatTab/styles";
import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { useSelector } from "react-redux";
import { isMobile } from "react-device-detect";
import { LuFile, LuHeart, LuMonitor, LuPencil, LuStar } from "react-icons/lu";
import { useRoomContext } from "@/context/RoomContext";
import { useLocale, useTranslations } from "@/i18n/I18nProvider";
import type { RootState } from "@/lib/store";
import {
  useGetOurSpaceQuery,
  useGetWatchlistQuery,
  useNameNightMutation,
  useRemoveMomentMutation,
  useSaveMomentMutation,
  type RoomNight,
  type SavedMoment,
  type WatchlistItem,
} from "@/lib/store/api/ourSpaceApi";
import { contentName } from "@/utils/filePlaylist";
import { trackOurSpace } from "@/lib/analytics";
import { formatVideoTime } from "@/utils/timeFormatter";
import { PictureModal } from "@/components/UI/PictureModal";
import {
  pictureModalPrimaryButtonClass,
  phoneTalkButtonClass,
  pictureModalTextButtonClass,
  roomBarPillButtonClass,
  roomRoundButtonClass,
} from "@/components/UI/classTokens";
import { roomWindowArt } from "@/constants/assets";
import { useRoomTogether } from "./RoomStreakBar";
import { Art } from "./OurSpaceWatchlist";
import { FLAME_PATH, hoursMinutesText, useSourceLabel } from "./OurSpaceTogether";

/**
 * Phase 7 · Our space in the room (canvas "Final · 9"), for a linked couple watching together:
 * "Name it" on the film, "Save moment" next to volume (the name and the minute, never a picture),
 * a line in the chat for each saved moment, tonight's time in the panel, and a closing window on
 * Leave. Friends and guests in the room see none of it.
 */

/** The couple's view of this room, the partner's first name and my id. */
export function useRoomCouple() {
  const { view } = useRoomTogether();
  const myId = useSelector((state: RootState) => state.auth.user?.id ?? null);
  const { data: overview } = useGetOurSpaceQuery(undefined, { skip: !view });
  const partnerName = overview?.linked ? overview.partner.name.split(" ")[0] : "";
  return { view, night: view?.night ?? null, partnerName, myId };
}

/** What is on in the room right now. */
function useRoomContent() {
  return useSelector((state: RootState) => state.room.playlist.find((item) => item.selected) ?? null);
}

/** "1:12:40" / "18:05": where in the film. */
export const momentTime = (seconds: number) => formatVideoTime(seconds);

/** Reads "1:12:40", "72:15" or "72" (minutes). Null when it can't be a time in a film. */
export function parseMinute(text: string): number | null {
  const m = text.trim().match(/^(\d{1,3})(?::(\d{1,2}))?(?::(\d{1,2}))?$/);
  if (!m) return null;
  const [a, b, c] = [m[1], m[2], m[3]].map((v) => (v === undefined ? undefined : Number(v)));
  let seconds: number;
  if (c !== undefined) {
    if (b! > 59 || c > 59) return null;
    seconds = a! * 3600 + b! * 60 + c;
  } else if (b !== undefined) {
    if (b > 59) return null;
    seconds = a! * 60 + b;
  } else {
    seconds = a! * 60;
  }
  return seconds <= 24 * 3600 ? seconds : null;
}

// ── The note on the film after a save (lives over the player, fullscreen too) ──

type MomentNote = { momentId: string; time: string | null; failed?: "save" | "undo" } | null;
let note: MomentNote = null;
let noteTimer: ReturnType<typeof setTimeout> | null = null;
const noteListeners = new Set<() => void>();
function setNote(next: MomentNote, ms = 6000) {
  note = next;
  if (noteTimer) clearTimeout(noteTimer);
  noteTimer = next ? setTimeout(() => setNote(null), ms) : null;
  noteListeners.forEach((listener) => listener());
}
const subscribeNote = (listener: () => void) => {
  noteListeners.add(listener);
  return () => noteListeners.delete(listener);
};

/** "★ Saved 18:05 · Theo sees it too · Undo", top of the film, for a few seconds. */
export function MomentNoteOnFilm() {
  const t = useTranslations("ourSpace.roomNight");
  const current = useSyncExternalStore(subscribeNote, () => note, () => null);
  const { partnerName } = useRoomCouple();
  const { roomId } = useRoomContext();
  const [remove, { isLoading }] = useRemoveMomentMutation();
  if (!current) return null;

  const undo = async () => {
    if (!roomId) return;
    try {
      await remove({ roomId, id: current.momentId }).unwrap();
      trackOurSpace("our_space_moment_undone", {});
      setNote(null);
    } catch {
      setNote({ ...current, failed: "undo" }, 4000);
    }
  };

  return (
    <div className="pointer-events-none absolute inset-x-0 top-14 z-40 flex justify-center px-3 md:top-[72px]">
      <div
        role="status"
        className="pointer-events-auto flex max-w-full items-center gap-2 rounded-full bg-[rgba(20,20,22,0.92)] px-4 py-2 text-[13px] text-white shadow-[0_10px_30px_rgba(0,0,0,0.45)] ring-1 ring-inset ring-amber-200/30 md:text-sm"
      >
        <LuStar size={15} className="shrink-0 text-amber-200" aria-hidden="true" />
        {current.failed ? (
          <span>{t(current.failed === "save" ? "saveError" : "undoError")}</span>
        ) : (
          <>
            <span className="min-w-0 truncate">
              <b className="font-semibold">{current.time ? t("savedToast", { time: current.time }) : t("savedToastNoTime")}</b>
              {partnerName ? <span className="text-white/75"> · {t("seesItToo", { name: partnerName })}</span> : null}
            </span>
            <button
              type="button"
              onClick={undo}
              disabled={isLoading}
              className="ms-1 shrink-0 rounded-full px-1.5 font-semibold text-pink-300 transition hover:text-pink-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-300/60 disabled:opacity-50"
            >
              {t("undo")}
            </button>
          </>
        )}
      </div>
    </div>
  );
}

// ── Name it ──────────────────────────────────────────────────────────────────

/** Top-left of a file or a screen share: tonight's name. YouTube and links bring their own. */
export function RoomNightChip({ inBar = false }: { inBar?: boolean }) {
  const t = useTranslations("ourSpace.roomNight");
  const { view, night } = useRoomCouple();
  const content = useRoomContent();
  const [open, setOpen] = useState(false);
  const chipRef = useRef<HTMLButtonElement>(null);
  const source = content?.source;
  if (!view || (source !== "file" && source !== "screen")) return null;

  // The name they gave tonight, else what is on now (the night's own name can still be the film
  // that was on before).
  const name =
    night?.title ||
    (source === "screen" ? t("screenShare") : (inBar && content ? contentName(content) : content?.metadata?.title) || night?.auto_title || t("nameLabel"));
  const Icon = source === "screen" ? LuMonitor : LuFile;

  return (
    <div className="relative min-w-0">
      <button
        ref={chipRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`${t("nameHint")}: ${name}`}
        className={
          inBar
            ? `${roomBarPillButtonClass} max-w-full px-4 text-[15px]`
            : "flex h-7 max-w-[55vw] items-center gap-2 rounded-full bg-black/55 px-3 text-[13px] text-white shadow-[0_8px_22px_rgba(0,0,0,0.35)] ring-1 ring-inset ring-white/15 backdrop-blur-sm transition hover:bg-black/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-300/70 sm:h-[38px] sm:max-w-[340px] sm:text-[15px]"
        }
      >
        <Icon size={15} className={`shrink-0 ${inBar ? "text-white/70" : ""}`} aria-hidden="true" />
        <b className={`min-w-0 truncate font-semibold ${inBar ? "max-w-[260px]" : ""}`}>{name}</b>
        <LuPencil size={13} className="shrink-0 text-white/55" aria-hidden="true" />
      </button>
      {open && (
        <NameEditor
          night={night}
          onClose={(refocus) => {
            setOpen(false);
            if (refocus) chipRef.current?.focus();
          }}
        />
      )}
    </div>
  );
}

function NameEditor({ night, onClose }: { night: RoomNight | null; onClose: (refocus: boolean) => void }) {
  const t = useTranslations("ourSpace.roomNight");
  const { roomId } = useRoomContext();
  const [text, setText] = useState(night?.title ?? "");
  const [active, setActive] = useState(-1);
  const [failed, setFailed] = useState(false);
  const [nameNight, { isLoading }] = useNameNightMutation();
  const { data: list } = useGetWatchlistQuery("active");
  const boxRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();

  useEffect(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
  }, []);

  // A press anywhere else closes it, keeping what was there.
  useEffect(() => {
    const onDown = (event: PointerEvent) => {
      if (boxRef.current && !boxRef.current.contains(event.target as Node)) onClose(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [onClose]);

  const typed = text.trim();
  const needle = typed.toLocaleLowerCase();
  const fromList = (list?.items ?? [])
    .filter((item) => !needle || item.title.toLocaleLowerCase().includes(needle))
    .slice(0, 3);
  type Option = { key: string; label: string; value: string; fromList: boolean; item?: WatchlistItem };
  const options: Option[] = [
    ...fromList.map((item) => ({ key: item.id, label: item.title, value: item.title, fromList: true, item })),
    ...(typed && !fromList.some((item) => item.title === typed)
      ? [{ key: "typed", label: t("useAsName", { name: typed }), value: typed, fromList: false }]
      : []),
    ...(!typed && night?.title ? [{ key: "clear", label: t("clearName"), value: "", fromList: false }] : []),
  ];

  const save = async (value: string, viaList: boolean) => {
    if (!roomId || isLoading) return;
    if (value.trim() === (night?.title ?? "")) return onClose(true);
    setFailed(false);
    try {
      await nameNight({ roomId, title: value.trim() }).unwrap();
      trackOurSpace("our_space_night_named", { from_list: viaList });
      onClose(true);
    } catch {
      setFailed(true);
    }
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      onClose(true);
    } else if (event.key === "ArrowDown" && options.length) {
      event.preventDefault();
      setActive((i) => (i + 1) % options.length);
    } else if (event.key === "ArrowUp" && options.length) {
      event.preventDefault();
      setActive((i) => (i <= 0 ? options.length - 1 : i - 1));
    } else if (event.key === "Enter") {
      event.preventDefault();
      const chosen = options[active];
      if (chosen) void save(chosen.value, chosen.fromList);
      else void save(typed, false);
    }
  };

  return (
    <div
      ref={boxRef}
      role="dialog"
      aria-label={t("nameHint")}
      className="absolute start-0 top-full z-50 mt-2 w-[min(300px,80vw)] overflow-hidden rounded-[14px] bg-[#141416] shadow-[0_20px_50px_rgba(0,0,0,0.55)] ring-1 ring-inset ring-white/12"
    >
      <div className="flex h-10 items-center gap-2 px-3">
        <LuFile size={15} className="shrink-0 text-white/80" aria-hidden="true" />
        <input
          ref={inputRef}
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            setActive(-1);
          }}
          onKeyDown={onKeyDown}
          maxLength={300}
          placeholder={t("nameLabel")}
          aria-label={t("nameHint")}
          role="combobox"
          aria-expanded={options.length > 0}
          aria-controls={listId}
          aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
          aria-autocomplete="list"
          className="min-w-0 flex-1 bg-transparent text-sm text-white caret-pink-400 outline-none placeholder:text-white/35"
        />
      </div>
      {options.length > 0 && (
        <div className="border-t border-white/[0.07] p-1.5">
          {fromList.length > 0 && (
            <p className="px-2 pb-1 pt-1.5 text-[11px] font-bold uppercase tracking-[0.06em] text-[#77757a]">{t("fromList")}</p>
          )}
          <ul id={listId} role="listbox" aria-label={t("fromList")}>
            {options.map((option, i) => (
              <li
                key={option.key}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={active === i}
                onPointerDown={(event) => event.preventDefault()}
                onClick={() => void save(option.value, option.fromList)}
                onMouseEnter={() => setActive(i)}
                className={`flex cursor-pointer items-center gap-2.5 rounded-[9px] px-2 py-2 text-sm ${
                  active === i ? "bg-white/[0.06] text-white" : option.fromList ? "text-[#cfcfd2]" : "text-[13px] text-[#9b9ba0]"
                }`}
              >
                {/* The same picture as on Up next: its poster, else its coloured initial. */}
                {option.item && <Art item={option.item} width={26} height={26} radius={6} />}
                <span className="min-w-0 truncate">{option.label}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {failed && (
        <p role="alert" className="border-t border-white/[0.07] px-3 py-2 text-xs text-rose-300">
          {t("nameError")}
        </p>
      )}
    </div>
  );
}

// ── Save moment ──────────────────────────────────────────────────────────────

// On a phone the button is not on the film but beside the mic and camera. Only the player knows the
// minute, so the button stays its child and is drawn into the place the panel offers.
let place: HTMLElement | null = null;
const placeListeners = new Set<() => void>();
const setPlace = (element: HTMLElement | null) => {
  place = element;
  placeListeners.forEach((listener) => listener());
};
const subscribePlace = (listener: () => void) => {
  placeListeners.add(listener);
  return () => placeListeners.delete(listener);
};

/** Where "Save moment" goes on a phone. Empty for everyone who can't save one. */
export function SaveMomentPlace() {
  return <span ref={setPlace} className="contents" />;
}

/**
 * Next to volume, on a phone beside the mic and camera (SaveMomentPlace), and there on the film only
 * in full screen or with the panel hidden. One press saves where the film is; when the player can't know (a screen share,
 * or a file streamed from the other computer) it asks which minute, guessing from tonight's time.
 */
export function SaveMomentButton({ position, fullscreen = false }: { position: number | null; fullscreen?: boolean }) {
  const panelPlace = useSyncExternalStore(subscribePlace, () => place, () => null);
  const inPanel = fullscreen ? null : panelPlace;
  const t = useTranslations("ourSpace.roomNight");
  const { view, night } = useRoomCouple();
  const content = useRoomContent();
  const { roomId } = useRoomContext();
  const [save, { isLoading }] = useSaveMomentMutation();
  const [justSaved, setJustSaved] = useState(false);
  const [asking, setAsking] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!justSaved) return;
    const timer = setTimeout(() => setJustSaved(false), 2500);
    return () => clearTimeout(timer);
  }, [justSaved]);

  if (!view || !roomId || !content || content.source === "game") return null;

  const doSave = async (at: number | null, how: "player" | "typed" | "skipped") => {
    try {
      const { moment } = await save({ roomId, position: at }).unwrap();
      setNote({ momentId: moment.id, time: at === null ? null : momentTime(at) });
      setJustSaved(true);
      trackOurSpace("our_space_moment_saved", { source: content.source, minute: how });
    } catch {
      setNote({ momentId: "", time: null, failed: "save" }, 4000);
    }
  };

  const label = justSaved ? t("saved") : t("saveMoment");
  const button = (
    <button
      ref={buttonRef}
      type="button"
      // Not disabled while saving: a disabled button drops keyboard focus to the page.
      aria-busy={isLoading}
      onClick={() => {
        if (isLoading) return;
        if (position === null) setAsking((a) => !a);
        else void doSave(position, "player");
      }}
      aria-haspopup={position === null ? "dialog" : undefined}
      aria-expanded={position === null ? asking : undefined}
      title={label}
      aria-label={label}
      className={
        inPanel
          ? `${roomRoundButtonClass} ${phoneTalkButtonClass} text-amber-200 aria-busy:opacity-60 ${justSaved ? "bg-amber-200/20" : "bg-white/[0.08]"}`
          : `flex shrink-0 items-center gap-1.5 font-semibold text-amber-200 transition active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200/70 aria-busy:opacity-60 ${
              isMobile
                ? `h-8 w-8 justify-center rounded-full backdrop-blur-sm ${justSaved ? "bg-amber-200/25" : "bg-black/45"}`
                : `h-9 rounded-2xl px-3 text-[13px] shadow-[0_8px_22px_rgba(0,0,0,0.35)] ring-1 ring-inset backdrop-blur-lg sm:h-10 sm:px-3.5 ${
                    justSaved ? "bg-amber-200/15 ring-amber-200/50" : "bg-black/35 ring-amber-200/35 hover:bg-black/50"
                  }`
            }`
      }
    >
      <LuStar size={14} aria-hidden="true" className={justSaved ? "fill-amber-200" : ""} />
      {/* With the panel open on a small laptop the bar is narrow: the star alone, the words on hover. */}
      <span aria-live="polite" className={inPanel || isMobile ? "sr-only" : "max-w-[46vw] truncate md:hidden lg:inline"}>
        {label}
      </span>
    </button>
  );
  const ask = asking && (
    <MinuteAsk
      onTop={!!inPanel}
      guess={night?.seconds ?? 0}
      screen={content.source === "screen"}
      busy={isLoading}
      onSave={(at, how) => {
        setAsking(false);
        buttonRef.current?.focus();
        void doSave(at, how);
      }}
      onClose={() => {
        setAsking(false);
        buttonRef.current?.focus();
      }}
    />
  );

  // The question goes to the top of the page there: inside the panel, the keyboard would fold its row away.
  if (inPanel) return <>{createPortal(button, inPanel)}{ask && createPortal(ask, document.body)}</>;
  return (
    <div className="relative">
      {button}
      {ask}
    </div>
  );
}

function MinuteAsk({
  onTop,
  guess,
  screen,
  busy,
  onSave,
  onClose,
}: {
  /** On a phone: over the film, above the keyboard. Else over its button. */
  onTop: boolean;
  guess: number;
  screen: boolean;
  busy: boolean;
  onSave: (at: number | null, how: "typed" | "skipped") => void;
  onClose: () => void;
}) {
  const t = useTranslations("ourSpace.roomNight");
  const [text, setText] = useState(momentTime(guess));
  const [invalid, setInvalid] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const titleId = useId();
  const hintId = useId();

  useEffect(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
  }, []);
  useEffect(() => {
    const onDown = (event: PointerEvent) => {
      if (boxRef.current && !boxRef.current.contains(event.target as Node)) onClose();
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [onClose]);

  const submit = () => {
    const at = parseMinute(text);
    if (at === null) {
      setInvalid(true);
      inputRef.current?.focus();
      return;
    }
    onSave(at, "typed");
  };

  return (
    <div
      ref={boxRef}
      role="dialog"
      aria-labelledby={titleId}
      aria-describedby={hintId}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          onClose();
        }
      }}
      className={`${onTop ? "fixed inset-x-4 top-4 z-[70] mx-auto max-w-[360px]" : "absolute bottom-full end-0 z-50 mb-2 w-[min(320px,86vw)]"} rounded-[14px] bg-[#141416] p-4 text-sm text-[#ececee] shadow-[0_20px_50px_rgba(0,0,0,0.55)] ring-1 ring-inset ring-white/12`}
    >
      <p id={titleId} className="flex items-center gap-2 font-bold">
        <LuStar size={15} aria-hidden="true" />
        {t("whichMinute")}
      </p>
      <p id={hintId} className="mb-3 mt-1 text-[13px] text-[#9b9ba0]">
        {screen ? t("whichMinuteHint") : t("whichMinuteHintOther")}
      </p>
      <form
        className="flex items-center gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <input
          ref={inputRef}
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            setInvalid(false);
          }}
          inputMode="numeric"
          dir="ltr"
          aria-label={t("minuteLabel")}
          aria-invalid={invalid}
          className={`h-[38px] w-[104px] rounded-[10px] bg-[#1f1f23] px-3 text-[15px] font-semibold tabular-nums text-white outline-none ring-1 ring-inset focus-visible:ring-2 ${
            invalid ? "ring-rose-400/70" : "ring-transparent focus-visible:ring-pink-300/60"
          }`}
        />
        <span className="flex-1" />
        <button
          type="button"
          disabled={busy}
          onClick={() => onSave(null, "skipped")}
          className="h-[34px] rounded-full bg-white/[0.08] px-3.5 text-[13px] font-semibold text-[#ececee] transition hover:bg-white/[0.12] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 disabled:opacity-60"
        >
          {t("skip")}
        </button>
        <button
          type="submit"
          disabled={busy}
          className="h-[34px] rounded-full bg-[linear-gradient(90deg,#e04f6c,#d24bb0_60%,#c14fd8)] px-3.5 text-[13px] font-semibold text-white transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-300/70 disabled:opacity-60"
        >
          {t("save")}
        </button>
      </form>
      {invalid && (
        <p role="alert" className="mt-2 text-xs text-rose-300">
          {t("minuteInvalid")}
        </p>
      )}
    </div>
  );
}

// ── In the chat ──────────────────────────────────────────────────────────────

/** Per room, the moments already there when the page opened. Kept outside the chat, because the
 * chat is mounted again when the room switches between its phone and desktop layouts. */
const seenAtOpen = new Map<string, Set<string>>();

/**
 * Moments saved during this visit, oldest first, as chat lines. Ones already saved when the page
 * opened are not repeated; an undone one goes away with its line.
 */
export function useNewMoments(): { moment: SavedMoment; mine: boolean }[] {
  const { view, night, myId } = useRoomCouple();
  const { roomId } = useRoomContext();
  const [, rerender] = useState(0);
  useEffect(() => {
    if (view && roomId && !seenAtOpen.has(roomId)) {
      seenAtOpen.set(roomId, new Set(night?.moments.map((m) => m.id) ?? []));
      rerender((n) => n + 1);
    }
  }, [view, night, roomId]);
  const seen = roomId ? seenAtOpen.get(roomId) : undefined;
  if (!view || !night || !seen) return [];
  return night.moments
    .filter((m) => !seen.has(m.id))
    .sort((a, b) => a.created_at.localeCompare(b.created_at))
    .map((moment) => ({ moment, mine: moment.saved_by === myId }));
}

/** "You saved 18:05 · in Memories" / "Theo saved 18:05 · in Memories". */
export function RoomMomentLine({ moment, mine, partnerName }: { moment: SavedMoment; mine: boolean; partnerName: string }) {
  const t = useTranslations("ourSpace.roomNight");
  const time = moment.position_seconds === null ? null : momentTime(moment.position_seconds);
  const text = mine
    ? time
      ? t("lineMine", { time })
      : t("lineMineNoTime")
    : time
      ? t("lineTheirs", { name: partnerName, time })
      : t("lineTheirsNoTime", { name: partnerName });
  return (
    <div className={chatNoteLineClass}>
      <LuStar size={12} className={`${chatNoteIconClass} text-amber-200`} aria-hidden="true" />
      <span className="min-w-0 text-amber-200/90">{text}</span>
    </div>
  );
}

// ── Leave ────────────────────────────────────────────────────────────────────

/** A night long enough to be a memory gets the closing window on Leave; a shorter one doesn't. */
export const nightForLeaveWindow = (night: RoomNight | null) =>
  night && night.memory_id && night.seconds >= 10 * 60 ? night : null;

/**
 * "1h 12m together": what was saved, a way to fix its name, the streak, and the way back to
 * Our space. In place of "Leave the room?" for a linked couple after 10 minutes together.
 */
export function CoupleLeaveWindow({
  open,
  night,
  streak,
  onLeave,
  onStay,
}: {
  open: boolean;
  night: RoomNight;
  streak: number;
  onLeave: () => void;
  onStay: () => void;
}) {
  const t = useTranslations("ourSpace.roomNight");
  const locale = useLocale();
  const sourceLabel = useSourceLabel();
  const { roomId } = useRoomContext();
  const poster = useSelector((state: RootState) => state.room.playlist.find((item) => item.selected)?.metadata?.thumbnail);
  const [nameNight, { isLoading }] = useNameNightMutation();
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(night.title || night.auto_title || "");
  const [failed, setFailed] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const pencilRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (editing) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [editing]);

  const name = night.title || night.auto_title || sourceLabel(night.source_type) || "";
  const plural = (key: "momentsCount" | "daysInRow", count: number) =>
    t(`${key}.${new Intl.PluralRules(locale).select(count)}`, { count });
  const moments = night.moments.length ? `★ ${plural("momentsCount", night.moments.length)}` : null;

  const saveName = async () => {
    if (!roomId) return;
    const value = text.trim();
    if (value === (night.title ?? night.auto_title ?? "")) {
      setEditing(false);
      return;
    }
    setFailed(false);
    try {
      await nameNight({ roomId, title: value }).unwrap();
      trackOurSpace("our_space_night_named", { from_list: false });
      setEditing(false);
      requestAnimationFrame(() => pencilRef.current?.focus());
    } catch {
      setFailed(true);
    }
  };

  return (
    <PictureModal
      open={open}
      onClose={onStay}
      look="top"
      art={roomWindowArt.together}
      showClose={false}
      closeOnBackdropClick={false}
      closeOnEscape={false}
      overlayClassName="leave-modal"
      title={t("leaveTitle", { time: hoursMinutesText(locale, night.seconds) })}
      text={t("leaveSub")}
      actions={
        <>
          <button type="button" onClick={onLeave} className={pictureModalPrimaryButtonClass}>
            <LuHeart size={17} aria-hidden="true" />
            {t("backToOurSpace")}
          </button>
          <button type="button" onClick={onStay} className={pictureModalTextButtonClass}>
            {t("stay")}
          </button>
        </>
      }
    >
      <div className="mt-5 flex items-center gap-3.5 rounded-[18px] bg-white/[0.055] p-2.5 text-start">
        {poster ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={poster} alt="" className="h-[54px] w-[74px] shrink-0 rounded-xl object-cover" />
        ) : (
          <span
            className="flex h-[54px] w-[54px] shrink-0 items-center justify-center rounded-xl bg-orange-400/[0.14]"
            aria-hidden="true"
          >
            <svg width="24" height="24" viewBox="0 0 24 24">
              <path fill="#fb923c" d={FLAME_PATH} />
            </svg>
          </span>
        )}
        <div className="min-w-0 flex-1">
          {editing ? (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void saveName();
              }}
            >
              <input
                ref={inputRef}
                value={text}
                maxLength={300}
                onChange={(event) => setText(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Escape") {
                    event.preventDefault();
                    event.stopPropagation();
                    setEditing(false);
                    setText(night.title || night.auto_title || "");
                    requestAnimationFrame(() => pencilRef.current?.focus());
                  }
                }}
                onBlur={() => void saveName()}
                disabled={isLoading}
                aria-label={t("rename")}
                className="w-full rounded-lg bg-white/[0.09] px-2 py-1 text-base font-semibold text-dashText outline-none ring-2 ring-inset ring-pink-500/60"
              />
            </form>
          ) : (
            <b dir="auto" className="block truncate text-start text-base font-semibold">{name}</b>
          )}
          {(streak > 0 || moments) && (
            <p className="mt-0.5 text-sm leading-snug text-dashTextDim">
              {streak > 0 && <span className="text-orange-300">{plural("daysInRow", streak)}</span>}
              {streak > 0 && moments && " · "}
              {moments}
            </p>
          )}
          {failed && (
            <p role="alert" className="mt-0.5 text-[13px] text-rose-300">
              {t("nameError")}
            </p>
          )}
        </div>
        {!editing && (
          <button
            ref={pencilRef}
            type="button"
            onClick={() => setEditing(true)}
            aria-label={t("rename")}
            title={t("rename")}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/[0.07] text-dashText transition hover:bg-white/[0.12] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
          >
            <LuPencil size={16} aria-hidden="true" />
          </button>
        )}
      </div>
    </PictureModal>
  );
}

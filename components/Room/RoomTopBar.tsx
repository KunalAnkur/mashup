"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useDispatch, useSelector } from "react-redux";
import {
  LuCheck,
  LuChevronRight,
  LuCrown,
  LuFile,
  LuGamepad2,
  LuLayoutGrid,
  LuLink,
  LuLink2,
  LuLogOut,
  LuMessageCircle,
  LuMonitor,
  LuPencil,
} from "react-icons/lu";
import * as constants from "@/constants";
import type { RootState } from "@/lib/store";
import { setContentModal, setPanelCollapsed } from "@/lib/store/slices/roomSlice";
import { useGetOurSpaceQuery } from "@/lib/store/api/ourSpaceApi";
import { useChatContext } from "@/context/ChatContext";
import { useRoomContext } from "@/context/RoomContext";
import { useLocale, useTranslations } from "@/i18n/I18nProvider";
import { AvatarDropdown } from "@/components/UI";
import { roomBarIconButtonClass, roomBarPillButtonClass, roomBarPillClass, roomBarPopoverClass } from "@/components/UI/classTokens";
import OurSpaceAvatar from "@/components/OurSpace/OurSpaceAvatar";
import { FLAME_PATH } from "@/components/OurSpace/OurSpaceTogether";
import { RoomNightChip } from "@/components/OurSpace/RoomNight";
import { useRoomTogether } from "@/components/OurSpace/RoomStreakBar";
import { usePlaylistActions } from "@/hooks/usePlaylistActions";
import { contentName } from "@/utils/filePlaylist";
import { useCallTiles } from "@/components/VideoCall/useCallTiles";
import RoomTalk from "./RoomTalk";
import { useIsDesktopRoom } from "./useIsDesktopRoom";
import { useRoomHeaderActions } from "./useRoomHeaderActions";

const SOURCE_ICON = { file: LuFile, screen: LuMonitor, url: LuLink2, game: LuGamepad2 } as const;

/**
 * What is on, and its name to change. A linked couple names a film or a screen share for their
 * memories (RoomNightChip); anything else the host renames right here. The new name lives in the
 * room's playlist, so guests see it and it is still there after a refresh.
 */
function NowPlaying() {
  const tNight = useTranslations("ourSpace.roomNight");
  const { isHost } = useRoomContext();
  const { view } = useRoomTogether();
  const { replaceContent } = usePlaylistActions();
  const content = useSelector((state: RootState) => state.room.playlist.find((item) => item.selected) ?? null);
  const [draft, setDraft] = useState<string | null>(null);
  const pencilRef = useRef<HTMLButtonElement>(null);
  if (!content) return null;
  // `view` arrives after a while together: never take the field away from someone who is typing.
  if (draft === null && view && (content.source === "file" || content.source === "screen")) return <RoomNightChip inBar />;

  const Icon = SOURCE_ICON[content.source] ?? LuFile;
  const name =
    content.source === "screen" && content.metadata?.title === content.link ? tNight("screenShare") : contentName(content);

  const save = () => {
    const title = draft?.trim();
    setDraft(null);
    if (title && title !== name) replaceContent(content.id, { ...content, metadata: { ...content.metadata, title } });
  };
  const backToPencil = () => requestAnimationFrame(() => pencilRef.current?.focus());

  return (
    <div className={`${roomBarPillClass} shrink px-4`} title={draft === null ? name : undefined}>
      <Icon size={16} className="shrink-0 text-white/70" aria-hidden="true" />
      {draft === null ? (
        <>
          <b className="min-w-0 max-w-[260px] truncate text-[15px] font-semibold">{name}</b>
          {isHost && content.source !== "game" && (
            <button
              ref={pencilRef}
              type="button"
              onClick={() => setDraft(name)}
              aria-label={tNight("rename")}
              title={tNight("rename")}
              className="-me-2.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white/60 transition-colors duration-150 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-300/70"
            >
              <LuPencil size={14} aria-hidden="true" />
            </button>
          )}
        </>
      ) : (
        <input
          autoFocus
          value={draft}
          maxLength={120}
          onFocus={(event) => event.target.select()}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={save}
          onKeyDown={(event) => {
            // The player listens for Space, arrows and letters.
            event.stopPropagation();
            if (event.key === "Enter" && !event.nativeEvent.isComposing) {
              save();
              backToPencil();
            } else if (event.key === "Escape") {
              setDraft(null);
              backToPencil();
            }
          }}
          aria-label={tNight("rename")}
          className="w-[240px] min-w-0 bg-transparent text-[15px] font-semibold text-white caret-pink-400 outline-none"
        />
      )}
    </div>
  );
}

/** The two faces and the streak, for a linked couple watching together. A click shows how far today is. */
function StreakPill() {
  const t = useTranslations("ourSpace.roomStreak");
  const tTogether = useTranslations("ourSpace.together");
  const locale = useLocale();
  const { view } = useRoomTogether();
  const { data: space } = useGetOurSpaceQuery(undefined, { skip: !view });
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) close();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      close();
      buttonRef.current?.focus();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    // A click on a YouTube film stays inside its frame: this page only notices that it lost the focus.
    window.addEventListener("blur", close);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("blur", close);
    };
  }, [open]);
  if (!view) return null;

  const { current, today_seconds, today_done, goal_seconds } = view.streak;
  const goal = Math.round(goal_seconds / 60);
  const streak =
    current > 0
      ? `${current} ${tTogether(`streakCount.${new Intl.PluralRules(locale).select(current)}`)}`
      : t("start");
  const minutes = Math.min(Math.floor(today_seconds / 60), goal);
  const minutesText = new Intl.NumberFormat(locale, { style: "unit", unit: "minute", unitDisplay: "short" });
  const today = today_done ? t("done") : t("progress", { minutes, goal });
  const label = `${streak} · ${today}`;

  return (
    <div ref={rootRef} className="relative hidden shrink-0 [@container(min-width:660px)]:block">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={label}
        title={open ? undefined : label}
        className={`${roomBarPillButtonClass} ps-1.5 pe-3.5`}
      >
        {space?.linked && (
          <span className="hidden [@container(min-width:820px)]:flex">
            <OurSpaceAvatar name={space.partner.name} photoUrl={space.partner.photo_url} size={30} className="ring-2 ring-dashSurface" />
            <OurSpaceAvatar name={space.me.name} photoUrl={space.me.photo_url} size={30} className="-ms-2 ring-2 ring-dashSurface" />
          </span>
        )}
        <span className="flex items-center gap-1 ps-1.5 font-bold text-orange-200 [@container(min-width:820px)]:ps-0">
          <svg width={17} height={17} viewBox="0 0 24 24" aria-hidden="true">
            <path fill="#fb923c" d={FLAME_PATH} />
          </svg>
          {current}
        </span>
      </button>
      {open && (
        <div role="dialog" aria-label={t("label")} className={roomBarPopoverClass}>
          <div
            className="h-2 overflow-hidden rounded-full bg-white/10"
            role="progressbar"
            aria-label={t("progressLabel")}
            aria-valuemin={0}
            aria-valuemax={goal}
            aria-valuenow={today_done ? goal : minutes}
          >
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-400 to-orange-500 transition-[width] duration-700 rtl:bg-gradient-to-l"
              style={{ width: `${today_done ? 100 : (minutes / goal) * 100}%` }}
            />
          </div>
          <div className="mt-2.5 flex items-center justify-between text-sm font-semibold leading-none tabular-nums">
            {today_done ? (
              <span className="flex items-center gap-1 text-emerald-300">
                <LuCheck size={15} aria-hidden="true" />
                {today}
              </span>
            ) : (
              <span className="text-orange-200">{minutesText.format(minutes)}</span>
            )}
            <span className="text-white/65">{minutesText.format(goal)}</span>
          </div>
        </div>
      )}
    </div>
  );
}

/** How many messages from other people came in since the chat was hidden. */
function useUnread(hidden: boolean) {
  const { messages } = useChatContext();
  const user = useSelector((state: RootState) => state.auth.user);
  const seen = useRef<Set<string>>(new Set());
  useEffect(() => {
    if (!hidden) seen.current = new Set(messages.map((message) => message.id));
  }, [hidden, messages]);
  if (!hidden) return 0;
  return messages.filter(
    (message) => message.type !== "system" && message.userId !== user?.id && !seen.current.has(message.id),
  ).length;
}

/**
 * The bar over the film on a computer. Phones keep these actions in the panel's header.
 * `exitSlotRef` is where the game screen puts its "Exit game" button: leaving a game has to
 * talk to the game's own session, which only exists in there.
 */
export default function RoomTopBar({ exitSlotRef }: { exitSlotRef: (element: HTMLElement | null) => void }) {
  const t = useTranslations("room");
  const tBar = useTranslations("room.bar");
  const tPanel = useTranslations("panel");
  const tCommon = useTranslations("common");
  const dispatch = useDispatch();
  const host = useSelector((state: RootState) => state.room.host);
  const hasContent = useSelector((state: RootState) => state.room.playlist.length > 0);
  const panelCollapsed = useSelector((state: RootState) => state.room.settings.panelCollapsed);
  const { copied, copyLink, openPlans, plansDialog, askToLeave, leaveDialog } = useRoomHeaderActions();
  const unread = useUnread(panelCollapsed);
  const desktop = useIsDesktopRoom();
  const { iAmOn, others, anyCamera } = useCallTiles();
  const onlyMics = !anyCamera && (iAmOn || others.some((tile) => !tile.isMuted));

  return (
    <header className="relative z-40 hidden w-full shrink-0 [container-type:inline-size] room:block [:fullscreen_&]:hidden">
      <div className="flex h-11 items-center gap-2">
        <Image src={constants.assets.logo} alt="Movmash" width={34} height={34} className="shrink-0 rounded-[10px]" />
        <span data-motion="fade:brand" className="me-1.5 hidden font-parkinsans text-[17px] font-bold [@container(min-width:1100px)]:inline">Movmash</span>

        <div data-motion="bar-start" className="flex min-w-0 items-center gap-2">
        <NowPlaying />
        {/* Not while the room is empty: the page itself offers the same choices then. */}
        {host && hasContent && (
          <button
            type="button"
            onClick={() => dispatch(setContentModal({ open: true }))}
            aria-label={t("addContentLabel")}
            title={t("addContentLabel")}
            className={`${roomBarPillButtonClass} shrink-0 px-3.5 [@container(min-width:820px)]:px-4`}
          >
            <LuLayoutGrid size={17} className="shrink-0" aria-hidden="true" />
            <span className="hidden whitespace-nowrap text-sm font-semibold [@container(min-width:820px)]:inline">{t("addContentLabel")}</span>
          </button>
        )}
        <span ref={exitSlotRef} className="contents" />
        </div>

        <div className="min-w-0 flex-1" />

        <div data-motion="bar-end" className="flex shrink-0 items-center gap-2">
        {/* With the chat hidden and only mics on, the mic and camera buttons take the streak's place. */}
        {panelCollapsed && desktop && <RoomTalk inBar />}
        {!(panelCollapsed && onlyMics) && <StreakPill />}
        <button type="button" onClick={copyLink} aria-label={tCommon("copyLink")} title={tCommon("copyLink")} className={roomBarIconButtonClass}>
          {copied ? <LuCheck size={17} className="text-emerald-300" /> : <LuLink size={17} />}
          {copied && (
            <span role="status" className="absolute top-full z-10 mt-2 whitespace-nowrap rounded-xl bg-dashSurfaceAlt px-3 py-1.5 text-xs font-semibold text-white shadow-xl">
              {tCommon("linkCopied")}
            </span>
          )}
        </button>
        <button type="button" onClick={openPlans} aria-label={tBar("plans")} title={tBar("plans")} className={`${roomBarIconButtonClass} !text-amber-200`}>
          <LuCrown size={17} />
        </button>
        <AvatarDropdown size={36} onOpenPlans={openPlans} />
        <button type="button" onClick={askToLeave} aria-label={tPanel("leaveParty")} title={tPanel("leaveParty")} className={`${roomBarIconButtonClass} hover:!bg-rose-600/40 !text-rose-200`}>
          <LuLogOut size={17} className="rtl:rotate-180" />
        </button>

        {panelCollapsed ? (
          <button
            type="button"
            onClick={() => dispatch(setPanelCollapsed({ panelCollapsed: false }))}
            aria-label={unread > 0 ? tBar("chatWithNew", { count: unread }) : tBar("chat")}
            title={tBar("chat")}
            className={roomBarIconButtonClass}
          >
            <LuMessageCircle size={17} aria-hidden="true" />
            {unread > 0 && (
              <span aria-hidden="true" className="absolute -end-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-pink-600 px-1 text-[11px] font-bold tabular-nums text-white">
                {unread > 99 ? "99+" : unread}
              </span>
            )}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => dispatch(setPanelCollapsed({ panelCollapsed: true }))}
            aria-label={t("closePanel")}
            title={t("closePanel")}
            className={roomBarIconButtonClass}
          >
            <LuChevronRight size={18} className="rtl:rotate-180" />
          </button>
        )}
        </div>
      </div>
      {leaveDialog}
      {plansDialog}
    </header>
  );
}

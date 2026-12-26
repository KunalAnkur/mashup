"use client";

import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { LuCheck, LuLayoutGrid, LuLink, LuLogOut, LuX } from "react-icons/lu";
import type { RootState } from "@/lib/store";
import { setContentModal } from "@/lib/store/slices/roomSlice";
import { useChatContext } from "@/context/ChatContext";
import { GifImage } from "@/components/Panel/ChatTab/GifImage";
import { useTranslations } from "@/i18n/I18nProvider";
import type { ChatMessage } from "@/types/chatTypes";
import { AvatarDropdown } from "@/components/UI";
import OurSpaceAvatar from "@/components/OurSpace/OurSpaceAvatar";
import { phoneGameBarButtonClass, phoneGameBarClass } from "@/components/UI/classTokens";
import { useRoomHeaderActions } from "./useRoomHeaderActions";

/** The bar over a game on a phone: the panel's header is out of sight there. `onExit` is the host's only. */
export function PhoneGameBar({ name, cover, onExit }: { name?: string; cover?: string | null; onExit?: () => void }) {
  const tRoom = useTranslations("room");
  const tGames = useTranslations("games.room");
  const tPanel = useTranslations("panel");
  const tCommon = useTranslations("common");
  const dispatch = useDispatch();
  const { copied, copyLink, askToLeave, leaveDialog, openPlans, plansDialog } = useRoomHeaderActions();

  return (
    <header className={phoneGameBarClass}>
      {onExit && (
        <button type="button" onClick={onExit} aria-label={tGames("exitGame")} className={`${phoneGameBarButtonClass} w-10 bg-black/40`}>
          <LuX size={18} />
        </button>
      )}
      {cover && (
        // eslint-disable-next-line @next/next/no-img-element -- already small and sized
        <img src={cover} alt="" className={`h-8 w-11 shrink-0 rounded-[10px] object-cover ${onExit ? "max-[379px]:hidden" : ""}`} />
      )}
      <b className="min-w-0 flex-1 truncate text-[15px] font-semibold text-white">{name}</b>
      {onExit && (
        <button type="button" onClick={() => dispatch(setContentModal({ open: true }))} aria-label={tRoom("addContentLabel")} className={phoneGameBarButtonClass}>
          <LuLayoutGrid size={18} />
        </button>
      )}
      <button type="button" onClick={copyLink} aria-label={tCommon(copied ? "linkCopied" : "copyLink")} className={phoneGameBarButtonClass}>
        {copied ? <LuCheck size={18} className="text-emerald-300" /> : <LuLink size={18} />}
      </button>
      <button type="button" onClick={askToLeave} aria-label={tPanel("leave")} className={`${phoneGameBarButtonClass} text-rose-300`}>
        <LuLogOut size={18} />
      </button>
      <AvatarDropdown size={30} onOpenPlans={openPlans} />
      {leaveDialog}
      {plansDialog}
    </header>
  );
}

const SHOWN_MS = 12000;

/** What the others write while the chat is down: the last two messages, low over the game, then gone. */
export function PhoneGameMessages() {
  const { messages } = useChatContext();
  const userId = useSelector((state: RootState) => state.auth.user?.id);
  const hidden = useSelector((state: RootState) => state.room.settings.panelCollapsed);
  const [shown, setShown] = useState<ChatMessage[]>([]);
  const seen = useRef<Set<string> | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    const before = seen.current;
    seen.current = new Set(messages.map((message) => message.id));
    if (!before || !hidden) return setShown([]);
    const fresh = messages.filter((message) => !before.has(message.id) && message.type !== "system" && message.userId !== userId);
    if (fresh.length === 0) return;
    const ids = new Set(fresh.map((message) => message.id));
    setShown((now) => [...now, ...fresh].slice(-2));
    timers.current.push(setTimeout(() => setShown((now) => now.filter((message) => !ids.has(message.id))), SHOWN_MS));
  }, [messages, hidden, userId]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  if (shown.length === 0) return null;
  return (
    <div className="pointer-events-none absolute inset-x-3 bottom-1 z-20 flex flex-col items-start gap-1.5" aria-live="polite">
      {shown.map((message) => (
        <div key={message.id} className="flex max-w-[85%] animate-fade-in items-end gap-2">
          <OurSpaceAvatar name={message.userName} photoUrl={message.userProfile} size={26} />
          {message.gif ? (
            <div className="rounded-[18px] rounded-es-md bg-[rgba(38,30,42,0.94)] p-1.5">
              <GifImage gif={message.gif} max={110} />
            </div>
          ) : (
            <p dir="auto" className="line-clamp-2 rounded-2xl rounded-es-md bg-[rgba(38,30,42,0.94)] px-3.5 py-2 text-sm text-white [overflow-wrap:anywhere]">
              {message.message}
            </p>
          )}
        </div>
      ))}
    </div>
  );
}

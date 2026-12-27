"use client";

import type { ReactNode } from "react";
import { LuCheck, LuLink } from "react-icons/lu";
import { useRoomContext } from "@/context/RoomContext";
import { useSocket } from "@/context/SocketContext";
import { useTranslations } from "@/i18n/I18nProvider";
import { useCopyRoomLink } from "./useCopyRoomLink";

/**
 * The middle of the chat while you are the only one here and nobody has written
 * anything (ChatTab checks that). It goes as soon as someone joins.
 * `underText`: in its place in a group, instead of floating over the lines. `seats`: the faces over the button.
 */
export default function RoomInviteCard({ underText = false, seats }: { underText?: boolean; seats?: ReactNode }) {
  const tCommon = useTranslations("common");
  const { participants, isJoined, isHost, roomId } = useRoomContext();
  const { socket } = useSocket();
  const { copied, copyLink } = useCopyRoomLink();

  // Only for the host: a guest left alone has a room nobody can start.
  if (!isHost || !isJoined || !roomId || participants.some((person) => person.socketId !== socket?.id)) return null;

  const button = (
    <button
      type="button"
      onClick={copyLink}
      className="pointer-events-auto inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-[#211e25] px-6 text-sm font-semibold text-white shadow-[0_10px_30px_rgba(0,0,0,0.45)] transition-colors duration-150 hover:bg-[#2c2831] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-300/70"
    >
      {copied ? <LuCheck size={15} aria-hidden="true" /> : <LuLink size={15} aria-hidden="true" />}
      <span aria-live="polite">{tCommon(copied ? "linkCopied" : "copyLink")}</span>
    </button>
  );
  if (underText) return button;

  return (
    // Always the middle of the chat you see, however many lines there are and wherever they are
    // scrolled to: it takes no height of its own, and sticks to the half from above and from below.
    <div className="pointer-events-none sticky bottom-1/2 top-1/2 z-10 flex h-0 shrink-0 flex-col items-center justify-center gap-4">
      {seats}
      {button}
    </div>
  );
}

"use client";

import { useState } from "react";
import { useRoomContext } from "@/context/RoomContext";
import { trackRoomLinkCopied } from "@/lib/analytics";

export function useCopyRoomLink() {
  const { roomId } = useRoomContext();
  const [copied, setCopied] = useState(false);

  const copyLink = () => {
    if (!roomId) return;
    navigator.clipboard.writeText(`${window.location.origin}/room/${roomId}`);
    setCopied(true);
    trackRoomLinkCopied(roomId);
    setTimeout(() => setCopied(false), 1500);
  };

  return { copied, copyLink };
}

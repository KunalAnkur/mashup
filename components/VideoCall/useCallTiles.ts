"use client";

import { useSelector } from "react-redux";
import type { RootState } from "@/lib/store";
import { useCallStream } from "@/context/CallStreamContext";
import { useRoomContext } from "@/context/RoomContext";
import { useSocket } from "@/context/SocketContext";
import { useTranslations } from "@/i18n/I18nProvider";

export interface CallTileData {
  key: string;
  stream: MediaStream | null;
  username: string;
  /** What to call them on a small tile: "Theo". */
  shortName: string;
  avatarUrl?: string;
  isLocal: boolean;
  isInCall: boolean;
  isMuted: boolean;
  isCameraOff: boolean;
}

const firstWord = (name: string) => name.trim().split(/\s+/)[0] || name;

/** Everyone with a mic or a camera on, you first, and the two buttons that change yours. */
export function useCallTiles() {
  const {
    isInCall, isJoining, isMicOn, isCameraOn,
    localStream, remoteParticipants,
    joinCall, toggleMic, toggleCamera, leaveCall,
  } = useCallStream();
  const { participants } = useRoomContext();
  const { socket } = useSocket();
  const user = useSelector((state: RootState) => state.auth.user);
  const t = useTranslations("room.call");

  const mySocketId = socket?.id;
  const localUsername = user?.username ?? user?.name ?? t("you");
  const participantBySocketId = new Map(participants.map((participant) => [participant.socketId, participant]));

  const me: CallTileData = {
    key: "local",
    stream: localStream,
    username: localUsername,
    shortName: t("you"),
    avatarUrl: user?.profile || undefined,
    isLocal: true,
    isInCall: isInCall || !!localStream,
    // The context says "on" by default before you join: outside a call yours are off.
    isMuted: !(isInCall && isMicOn),
    isCameraOff: !(isInCall && isCameraOn),
  };
  const iAmOn = isInCall || !!localStream;

  const others: CallTileData[] = Array.from(remoteParticipants.values())
    .filter((callState) => callState.socketId !== mySocketId)
    .map((callState) => {
      const participant = participantBySocketId.get(callState.socketId);
      const username = participant?.username ?? callState.username;
      return {
        key: callState.socketId,
        stream: callState.stream ?? null,
        username,
        shortName: firstWord(participant?.name || username),
        avatarUrl: participant?.profile || callState.profile || undefined,
        isLocal: false,
        isInCall: true,
        isMuted: !callState.isMicOn,
        isCameraOff: !callState.isCameraOn,
      };
    });

  /** Turning off the last of the two ends your side: there is no separate "hang up". */
  const pressMic = () => {
    if (!isInCall) return void joinCall({ micOn: true, cameraOn: false });
    if (isMicOn && !isCameraOn) return leaveCall();
    toggleMic();
  };
  const pressCamera = () => {
    if (!isInCall) return void joinCall({ micOn: true, cameraOn: true });
    if (isCameraOn && !isMicOn) return leaveCall();
    toggleCamera();
  };

  return {
    mySocketId,
    me,
    others,
    iAmOn,
    /** Someone's camera is on, mine included. */
    anyCamera: !me.isCameraOff || others.some((tile) => !tile.isCameraOff),
    isJoining,
    pressMic,
    pressCamera,
  };
}

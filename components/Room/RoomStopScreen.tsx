"use client";

import Link from "next/link";
import { useState } from "react";
import { LuPlus, LuRotateCcw } from "react-icons/lu";
import { useRoomContext } from "@/context/RoomContext";
import { useTranslations } from "@/i18n/I18nProvider";
import {
  roomEmptyButtonRowClass,
  roomEmptyPrimaryButtonClass,
  roomEmptySecondaryButtonClass,
} from "@/components/UI/classTokens";
import { RoomEmptyScreen } from "./RoomEmptyScreen";

/** In place of the film on a computer: the connection is gone for good, or the room was full. */
export default function RoomStopScreen() {
  const t = useTranslations("room.goodbye");
  const { connectionFailed, retryJoin, isLoading } = useRoomContext();
  const [tried, setTried] = useState(false);

  if (connectionFailed) {
    return (
      <div className="h-full w-full" role="alert">
        <RoomEmptyScreen art="plug" title={t("offlineTitle")} accent={t("offlineAccent")} body={t("offlineBody")}>
          <button type="button" onClick={() => window.location.reload()} className={`${roomEmptyPrimaryButtonClass} mt-6`}>
            <LuRotateCcw size={18} aria-hidden="true" />
            {t("tryAgain")}
          </button>
        </RoomEmptyScreen>
      </div>
    );
  }

  return (
    <div className="h-full w-full" role="alert">
      <RoomEmptyScreen
        art="door"
        title={t("fullTitle")}
        accent={t("fullAccent")}
        body={t(tried && !isLoading ? "stillFull" : "fullBody")}
      >
        <div className={roomEmptyButtonRowClass}>
          <button
            type="button"
            disabled={isLoading}
            onClick={() => {
              setTried(true);
              void retryJoin();
            }}
            className={roomEmptyPrimaryButtonClass}
          >
            <LuRotateCcw size={18} aria-hidden="true" />
            {t("tryAgain")}
          </button>
          <Link href="/" className={roomEmptySecondaryButtonClass}>
            <LuPlus size={18} aria-hidden="true" />
            {t("ownRoom")}
          </Link>
        </div>
      </RoomEmptyScreen>
    </div>
  );
}

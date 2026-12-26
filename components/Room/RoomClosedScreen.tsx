"use client";

import Image from "next/image";
import Link from "next/link";
import { LuPlus } from "react-icons/lu";
import * as constants from "@/constants";
import { useTranslations } from "@/i18n/I18nProvider";
import { roomEmptyPrimaryButtonClass } from "@/components/UI/classTokens";
import { RoomEmptyScreen } from "./RoomEmptyScreen";

/** Behind an old or wrong room link, where there is no room to show. */
export default function RoomClosedScreen() {
  const t = useTranslations("room.goodbye");
  return (
    <main className="fixed inset-0 flex flex-col bg-[#09090c] text-white">
      <Link href="/" className="flex shrink-0 items-center gap-2.5 self-start p-5 text-lg font-bold max-md:self-center">
        <Image src={constants.assets.logo} alt="" width={34} height={34} className="rounded-[10px]" />
        Movmash
      </Link>
      <div className="min-h-0 flex-1 pb-[74px] [container-type:size]">
        <RoomEmptyScreen art="door" title={t("closedTitle")} accent={t("closedAccent")} body={t("closedBody")}>
          <Link href="/" className={`${roomEmptyPrimaryButtonClass} mt-6 max-md:mt-5`}>
            <LuPlus size={18} aria-hidden="true" />
            {t("ownRoom")}
          </Link>
        </RoomEmptyScreen>
      </div>
    </main>
  );
}

"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { LuPlay } from "react-icons/lu";
import { useTranslations } from "@/i18n/I18nProvider";
import { trackOurSpace } from "@/lib/analytics";
import { useGetLiveQuery } from "@/lib/store/api/ourSpaceApi";
import { dashMobileWatchCircleClass, dashMobileWatchTabClass } from "@/components/UI/classTokens";
import { SourcePicker, roomPath, usePhone } from "./OurSpaceTogether";
import s from "./ourSpace.module.css";

/**
 * The big Watch button in the middle of the phone tabs, for linked people only. It opens the same
 * "Watch together" sheet as Our space. With the partner in a room it turns red, says LIVE and joins them.
 */
export default function OurSpaceWatchTab({ onTap }: { onTap: () => void }) {
  const t = useTranslations("ourSpace.together");
  const tNav = useTranslations("sidebar");
  const router = useRouter();
  const anchorRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  // The bar is in the page on desktop too, only hidden: don't ask who is in a room from there.
  const visible = usePhone(760);
  // Slower than Our space's own 10 s; on that page both share its answer.
  const { data: live } = useGetLiveQuery(undefined, {
    skip: !visible,
    pollingInterval: 30000,
    skipPollingIfUnfocused: true,
    refetchOnFocus: true,
  });

  const isLive = Boolean(live?.partner || live?.together);
  const room = live?.together ? live.me : (live?.partner ?? live?.me);
  const label = isLive ? t("live") : room ? tNav("yourRoom") : tNav("watch");
  const action = live?.together ? t("backToTheRoom") : live?.partner ? t("join") : room ? null : t("watchTogether");

  const tap = () => {
    onTap();
    if (!room) return setOpen(true);
    if (live?.partner && !live.together) trackOurSpace("our_space_partner_joined", { via: "tabbar" });
    router.push(roomPath(room.room_id));
  };

  return (
    <>
      <button
        ref={anchorRef}
        type="button"
        data-watch-tab
        aria-label={action ? `${label} · ${action}` : label}
        aria-haspopup={room ? undefined : "menu"}
        aria-expanded={room ? undefined : open}
        onClick={tap}
        className={dashMobileWatchTabClass}
      >
        <span
          className={`${dashMobileWatchCircleClass} ${
            isLive
              ? "bg-[#e11d48] shadow-[0_0_0_4px_#09090c,0_0_24px_rgba(244,63,94,0.6)]"
              : "bg-[linear-gradient(135deg,#e11d48,#db2777_50%,#c026d3)] shadow-[0_0_0_4px_#09090c,0_0_24px_rgba(219,39,119,0.5)]"
          }`}
        >
          <LuPlay size={20} className="ms-0.5 fill-current rtl:me-0.5 rtl:ms-0" aria-hidden="true" />
        </span>
        <span className="flex items-center gap-1 whitespace-nowrap">
          {isLive ? <span className={`${s.liveDot} h-1.5 w-1.5`} aria-hidden="true" /> : null}
          {label}
        </span>
      </button>
      <SourcePicker open={open} onClose={() => setOpen(false)} anchorRef={anchorRef} sheet />
    </>
  );
}

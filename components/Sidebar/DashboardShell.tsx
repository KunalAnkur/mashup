"use client";

import { type ReactNode, type UIEvent, useCallback, useState } from "react";
import { usePathname } from "next/navigation";
import DashboardSidebar from "./DashboardSidebar";
import MobileDashboardBars from "./MobileDashboardBars";
import PromoBanner from "../Promo/PromoBanner";
import { dashShellFrameClass, dashShellFullBleedClass, dashShellGridClass } from "../UI/classTokens";

type DashboardShellProps = {
  children: ReactNode;
  mainClassName?: string;
};

/** Pages that open with a picture from edge to edge and keep their own padding below it. */
const FULL_BLEED = new Set(["/", "/games", "/our-space"]);
/** Of those, the ones with the offer bar on top. Our space has none: it is free. */
const OFFER_BAR = new Set(["/", "/games"]);
/** Past this the phone's top bar stops being see-through. */
const SCROLLED_PX = 40;

const DashboardShell = ({ children, mainClassName }: DashboardShellProps) => {
  const pathname = usePathname();
  const fullBleed = FULL_BLEED.has(pathname ?? "");
  // The path it was scrolled on, so the next page starts see-through again.
  const [scrolledOn, setScrolledOn] = useState<string | null>(null);
  const onScroll = useCallback(
    (event: UIEvent<HTMLElement>) =>
      setScrolledOn(event.currentTarget.scrollTop > SCROLLED_PX ? pathname : null),
    [pathname],
  );

  return (
  // flex-1 with min-h-0 on the grid caps it at what is left of the outer h-[100dvh] instead of
  // growing to fit tall page content — items-stretch then holds the sidebar to that
  // same fixed height instead of stretching past the viewport with it. <main> is the
  // one that scrolls internally (overflow-y-auto + min-h-0) when its content is tall;
  // the sidebar stays put.
  <div className={dashShellFrameClass}>
    {OFFER_BAR.has(pathname ?? "") ? <PromoBanner variant="bar" /> : null}
    <MobileDashboardBars seeThrough={fullBleed && scrolledOn !== pathname} />
    <div className={`min-h-0 flex-1 grid-rows-[minmax(0,1fr)] ${fullBleed ? dashShellFullBleedClass : dashShellGridClass}`}>
      <DashboardSidebar />
      {/* min-[761px]:pt-3 lines every page's content top up with the sidebar logo's
          top edge (aside's own pt-2 + the logo row's pt-1 = 12px = pt-3), only where
          the sidebar is actually visible (mirrors dashRailLeftClass's 760px cutoff) —
          on mobile the fixed top bar already governs the offset, so this stays off there.
          No horizontal padding here on purpose: dashShellGridClass dropped its old
          right-side gutter so this element's own right border sits flush against the
          real window edge. Whichever descendant actually scrolls (main itself for
          pages with no inner wrapper, or a wrapper like dashPageContentWrapClass /
          dashHomeGridClass for the rest) supplies its own right padding instead, so its
          scrollbar renders at that flush edge rather than short of it. */}
      <main
        onScroll={fullBleed ? onScroll : undefined}
        className={`flex min-h-0 min-w-0 flex-col overflow-y-auto ${fullBleed ? "overflow-x-hidden" : "min-[761px]:pt-3"} ${mainClassName || ""}`}
      >
        {children}
      </main>
    </div>
  </div>
  );
};

export default DashboardShell;

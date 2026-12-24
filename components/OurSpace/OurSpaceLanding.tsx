"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useSelector } from "react-redux";
import type { RootState } from "@/lib/store";
import { ourSpaceEnabled } from "@/constants/common";
import { useGetOurSpaceStatusQuery } from "@/lib/store/api/ourSpaceApi";

/**
 * The landing rule (OUR_SPACE_PLAN.md, Phase 1): linked people open Our space. Only when the app
 * lands on "/", that is when it is opened there or sign-in finishes there; going to Explore
 * ("/") later stays on Explore. A room being made from /stream or /sync is never interrupted.
 * Renders nothing.
 */
export default function OurSpaceLanding() {
  const pathname = usePathname();
  const router = useRouter();
  const auth = useSelector((state: RootState) => state.auth);
  const handingOffRoom = useSelector((state: RootState) =>
    Boolean(state.room.refer && state.room.playlist && state.room.playlist.length > 0),
  );
  const canLink = ourSpaceEnabled && auth.isAuthenticated && !auth.user?.isGuestUser;
  const { data } = useGetOurSpaceStatusQuery(undefined, { skip: !canLink });
  const lastPath = useRef<string | null>(null);
  const landing = useRef(false);

  useEffect(() => {
    if (pathname !== lastPath.current) {
      landing.current = pathname === "/" && (lastPath.current === null || lastPath.current === "/login");
      lastPath.current = pathname;
    }
    if (!landing.current || auth.loading) return;
    if (!canLink) {
      landing.current = false;
      return;
    }
    if (!data) return;
    landing.current = false;
    if (data.linked && !handingOffRoom) router.replace("/our-space");
  }, [pathname, auth.loading, canLink, data, handingOffRoom, router]);

  return null;
}

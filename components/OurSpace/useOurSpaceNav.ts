"use client";

import { usePathname } from "next/navigation";
import { useSelector } from "react-redux";
import type { RootState } from "@/lib/store";
import { ourSpaceEnabled } from "@/constants/common";
import { useGetOurSpaceStatusQuery } from "@/lib/store/api/ourSpaceApi";

/**
 * Where Our space sits in the sidebar and the phone tabs. Shown to everyone while it is switched
 * on (signed-out visitors are sent to sign in, guests get the sign-in prompt there), always
 * after Home. `linked` adds the Watch button on phones and takes the pink dot away.
 */
export function useOurSpaceNav() {
  const pathname = usePathname();
  const { isAuthenticated, user } = useSelector((state: RootState) => state.auth);
  const canLink = ourSpaceEnabled && isAuthenticated && !user?.isGuestUser;
  const { data } = useGetOurSpaceStatusQuery(undefined, { skip: !canLink });
  return {
    shown: ourSpaceEnabled,
    linked: canLink && Boolean(data?.linked),
    active: Boolean(pathname?.startsWith("/our-space")),
  };
}

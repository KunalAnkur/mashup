"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useDispatch, useSelector } from "react-redux";
import { LuChevronRight, LuCircleHelp, LuCrown, LuInfo, LuLogOut, LuReceipt, LuSparkles } from "react-icons/lu";
import { RootState } from "@/lib/store";
import { useGetMySubscriptionQuery } from "@/lib/store/api/userApi";
import { setSubscription } from "@/lib/store/slices/subscriptionSlice";
import { getPromoHref } from "@/lib/promo/promos";
import { useActivePromo } from "@/lib/promo/useActivePromo";
import { useTranslations } from "@/i18n/I18nProvider";
import { getTierDisplayName, hasActivePaidSubscription } from "@/utils/subscription";
import LogoutConfirm from "./LogoutConfirm";
import SidebarAvatarChip from "./SidebarAvatarChip";
import {
  dashPopoverRowClass,
  dashPopoverUpgradeRowClass,
  dashPopoverDangerRowClass,
  dashProfileNameClass,
  dashProfileHandleClass,
} from "../UI/classTokens";

/** The computer's account menu, over the name in the sidebar. A phone has the Profile page instead. */
const SidebarProfileMenu = ({ onNavigate }: { onNavigate?: () => void }) => {
  const dispatch = useDispatch();
  const { user, isAuthenticated } = useSelector((state: RootState) => state.auth);
  const subscription = useSelector((state: RootState) => state.subscription.subscription);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const promo = useActivePromo();
  const tCommon = useTranslations("common");
  const tSidebar = useTranslations("sidebar");

  const { data: subscriptionData } = useGetMySubscriptionQuery(undefined, {
    skip: !isAuthenticated || !!user?.isGuestUser,
  });
  useEffect(() => {
    if (subscriptionData?.data) dispatch(setSubscription(subscriptionData.data));
  }, [subscriptionData, dispatch]);

  const isPaid = hasActivePaidSubscription(subscription);
  const displayName = user?.name || user?.username || tCommon("guest");

  return (
    <>
      <Link href="/profile" className={`${dashPopoverRowClass} mb-1 !px-2 !py-2`} onClick={onNavigate}>
        <SidebarAvatarChip key={user?.profile} name={displayName} photoUrl={user?.profile} large />
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className={dashProfileNameClass}>{displayName}</span>
          {/* A guest's made-up username reads like a real account's, so say what it is. */}
          <span className={dashProfileHandleClass}>
            {user?.isGuestUser ? tCommon("guestAccount") : tSidebar("seeProfile")}
          </span>
        </span>
        <LuChevronRight size={16} className="!text-dashTextMute rtl:rotate-180" />
      </Link>

      <Link
        href={!isPaid && promo ? getPromoHref(promo.promo, "home") : "/pricing"}
        className={`${dashPopoverRowClass} ${dashPopoverUpgradeRowClass}`}
        onClick={onNavigate}
      >
        {isPaid ? <LuCrown size={19} /> : <LuSparkles size={19} />}
        {isPaid
          ? getTierDisplayName(subscription?.tier)
          : promo
            ? tSidebar("upgradeOffer", { percent: promo.promo.percent })
            : tCommon("upgradePlan")}
      </Link>

      <Link href="/subscription" className={dashPopoverRowClass} onClick={onNavigate}>
        <LuReceipt size={19} />
        {tSidebar("purchaseHistory")}
      </Link>
      <a className={dashPopoverRowClass} href="https://movmash.com/contact" target="_blank" rel="noopener noreferrer">
        <LuCircleHelp size={19} />
        {tSidebar("helpSupport")}
      </a>
      <a className={dashPopoverRowClass} href="https://movmash.com/about" target="_blank" rel="noopener noreferrer">
        <LuInfo size={19} />
        {tSidebar("about")}
      </a>
      <button type="button" className={dashPopoverDangerRowClass} onClick={() => setConfirmLogout(true)}>
        <LuLogOut size={19} className="rtl:rotate-180" />
        {tCommon("logout")}
      </button>

      <LogoutConfirm open={confirmLogout} onClose={() => setConfirmLogout(false)} />
    </>
  );
};

export default SidebarProfileMenu;

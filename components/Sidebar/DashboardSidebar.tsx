"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useSelector } from "react-redux";
import {
  LuHouse,
  LuRadio,
  LuChevronDown,
  LuMonitor,
  LuFileUp,
  LuLink2,
  LuYoutube,
  LuGamepad2,
  LuInfo,
  LuChevronRight,
  LuLogIn,
  LuHeart,
} from "react-icons/lu";
import { LuSparkles } from "react-icons/lu";
import { RootState } from "@/lib/store";
import { homeArt } from "@/constants/assets";
import { useTranslations } from "@/i18n/I18nProvider";
import { useScreenShareSupport } from "@/hooks";
import { getPromoHref } from "@/lib/promo/promos";
import { useActivePromo } from "@/lib/promo/useActivePromo";
import { trackCTAClicked } from "@/lib/analytics";
import { useOurSpaceNav } from "@/components/OurSpace/useOurSpaceNav";
import Logo from "../UI/Logo";
import LoginDropdown from "../Header/LoginDropdown";
import SidebarProfileMenu from "./SidebarProfileMenu";
import SidebarAvatarChip from "./SidebarAvatarChip";
import { useDropdownDismiss } from "../UI/useDropdownDismiss";
import {
  dashRailLeftClass,
  dashLogoRowClass,
  dashLogoWordClass,
  dashRailScrollClass,
  dashNavClass,
  dashNavItemBaseClass,
  dashNavItemActiveClass,
  dashNavItemHoverClass,
  dashNavChevClass,
  dashSubmenuOuterClass,
  dashSubmenuListClass,
  dashSubmenuItemClass,
  dashSubmenuItemDefaultClass,
  dashSubmenuItemActiveClass,
  dashCozyCardClass,
  dashCozyImgClass,
  dashCozyCopyClass,
  dashCozyLinkClass,
  dashAccountZoneClass,
  dashProfileTriggerClass,
  dashLoginTriggerClass,
  dashPopoverPanelClass,
  dashPopoverBackdropClass,
  dashLoginPopoverOverrideClass,
} from "../UI/classTokens";

const DashboardSidebar = () => {
  const pathname = usePathname();
  const router = useRouter();
  const { isAuthenticated, user } = useSelector((state: RootState) => state.auth);
  const t = useTranslations("sidebar");
  const tHome = useTranslations("home");
  const tCommon = useTranslations("common");

  const [watchTogetherOpen, setWatchTogetherOpen] = useState(true);
  const promo = useActivePromo();
  const [profileOpen, setProfileOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);
  const loginRef = useRef<HTMLDivElement>(null);

  useDropdownDismiss({
    isOpen: profileOpen,
    onClose: () => setProfileOpen(false),
    refs: [profileRef],
    closeOnEscape: true,
    pointerEvent: "pointerdown",
  });
  useDropdownDismiss({
    isOpen: loginOpen,
    onClose: () => setLoginOpen(false),
    refs: [loginRef],
    closeOnEscape: true,
    pointerEvent: "pointerdown",
  });

  const canScreenShare = useScreenShareSupport();
  const ourSpace = useOurSpaceNav();

  const isHome = pathname === "/";
  const isGames = pathname?.startsWith("/games");
  const isScreenShare = pathname === "/stream/screen";
  const isFileShare = pathname === "/stream";
  const isAddUrl = pathname === "/sync";
  const isYoutube = pathname === "/youtube";

  const go = (path: string, cta: Parameters<typeof trackCTAClicked>[0]) => {
    trackCTAClicked(cta);
    router.push(path);
  };

  return (
    <aside className={dashRailLeftClass}>
      <Link href="/" className={dashLogoRowClass}>
        <Logo height={30} width={30} custom />
        <span className={dashLogoWordClass}>{tHome("brand")}</span>
      </Link>

      <div className={dashRailScrollClass}>
        <nav className={dashNavClass}>
          {/* Linked: Our space comes first and Home becomes "Explore" (OUR_SPACE_PLAN.md, Phase 1). */}
          {ourSpace.linked ? <OurSpaceNavItem active={ourSpace.active} label={t("ourSpace")} /> : null}
          <button
            type="button"
            onClick={() => router.push("/")}
            className={`${dashNavItemBaseClass} ${isHome ? dashNavItemActiveClass : dashNavItemHoverClass}`}
          >
            <LuHouse size={20} className={isHome ? "text-pink-600" : undefined} />
            {ourSpace.linked ? t("explore") : t("home")}
          </button>
          {ourSpace.shown && !ourSpace.linked ? <OurSpaceNavItem active={ourSpace.active} label={t("ourSpace")} /> : null}

          <button
            type="button"
            aria-expanded={watchTogetherOpen}
            onClick={() => setWatchTogetherOpen((open) => !open)}
            className={`${dashNavItemBaseClass} ${dashNavItemHoverClass}`}
          >
            <LuRadio size={20} />
            {t("watchTogether")}
            <LuChevronDown
              size={15}
              className={`${dashNavChevClass} ${watchTogetherOpen ? "rotate-180" : ""}`}
            />
          </button>
          <div
            className={dashSubmenuOuterClass}
            style={{ gridTemplateRows: watchTogetherOpen ? "1fr" : "0fr" }}
          >
            <div className="overflow-hidden" inert={!watchTogetherOpen}>
              <div className={dashSubmenuListClass}>
                {/* The rail is hidden under 760px, but a tablet can be wide enough to show it and
                    still have no getDisplayMedia — so this follows the capability, not the width. */}
                {canScreenShare && (
                  <button
                    type="button"
                    onClick={() => go("/stream/screen", "stream")}
                    className={`${dashSubmenuItemClass} ${isScreenShare ? dashSubmenuItemActiveClass : dashSubmenuItemDefaultClass}`}
                  >
                    <LuMonitor size={17} />
                    {tHome("screenShare")}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => go("/stream", "stream")}
                  className={`${dashSubmenuItemClass} ${isFileShare ? dashSubmenuItemActiveClass : dashSubmenuItemDefaultClass}`}
                >
                  <LuFileUp size={17} />
                  {tHome("fileShare")}
                </button>
                <button
                  type="button"
                  onClick={() => go("/sync", "sync")}
                  className={`${dashSubmenuItemClass} ${isAddUrl ? dashSubmenuItemActiveClass : dashSubmenuItemDefaultClass}`}
                >
                  <LuLink2 size={17} />
                  {tHome("addUrl")}
                </button>
                <button
                  type="button"
                  onClick={() => go("/youtube", "sync")}
                  className={`${dashSubmenuItemClass} ${isYoutube ? dashSubmenuItemActiveClass : dashSubmenuItemDefaultClass}`}
                >
                  <LuYoutube size={17} />
                  {tHome("youtube")}
                </button>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => go("/games", "games")}
            className={`${dashNavItemBaseClass} ${isGames ? dashNavItemActiveClass : dashNavItemHoverClass}`}
          >
            <LuGamepad2 size={20} className={isGames ? "text-pink-600" : undefined} />
            {t("games")}
          </button>

          <a
            href="https://movmash.com/about"
            target="_blank"
            rel="noopener noreferrer"
            className={`${dashNavItemBaseClass} ${dashNavItemHoverClass}`}
          >
            <LuInfo size={20} />
            {t("about")}
          </a>
        </nav>

        <Link href={promo ? getPromoHref(promo.promo, "home") : "/pricing"} className={dashCozyCardClass}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={homeArt.sidebar} alt="" loading="lazy" decoding="async" className={dashCozyImgClass} />
          <span className={dashCozyCopyClass}>
            {t("cozyTitle")}
            <span className={dashCozyLinkClass}>
              <LuSparkles className="shrink-0" size={15} aria-hidden="true" />
              {promo ? t("upgradeOffer", { percent: promo.promo.percent }) : tCommon("upgradePlan")}
            </span>
          </span>
        </Link>
      </div>

      <div className={dashAccountZoneClass}>
        {isAuthenticated ? (
          <div className="relative" ref={profileRef}>
            <button
              type="button"
              onClick={() => setProfileOpen((v) => !v)}
              className={dashProfileTriggerClass}
            >
              <SidebarAvatarChip name={user?.name || user?.username || "?"} photoUrl={user?.profile} compact />
              <SidebarProfileTriggerSummary />
              <LuChevronRight
                size={15}
                className={`ms-auto shrink-0 text-dashTextMute transition-transform ${
                  profileOpen ? "rotate-90" : "rtl:rotate-180"
                }`}
              />
            </button>
            {profileOpen && (
              <>
                <div className={dashPopoverBackdropClass} onClick={() => setProfileOpen(false)} />
                <div className={dashPopoverPanelClass}>
                  <SidebarProfileMenu onNavigate={() => setProfileOpen(false)} />
                </div>
              </>
            )}
          </div>
        ) : (
          <div className="relative" ref={loginRef}>
            <button
              type="button"
              onClick={() => setLoginOpen((v) => !v)}
              className={dashLoginTriggerClass}
            >
              <LuLogIn size={14} />
              {tHome("login")}
            </button>
            {loginOpen && (
              <LoginDropdown
                onClose={() => setLoginOpen(false)}
                panelClassName={`!bottom-[calc(100%+10px)] !top-auto !left-0 !right-0 !w-full ${dashLoginPopoverOverrideClass}`}
                compact
              />
            )}
          </div>
        )}
      </div>
    </aside>
  );
};

const OurSpaceNavItem = ({ active, label }: { active: boolean; label: string }) => (
  <Link
    href="/our-space"
    aria-current={active ? "page" : undefined}
    className={`${dashNavItemBaseClass} ${active ? dashNavItemActiveClass : dashNavItemHoverClass}`}
  >
    <LuHeart size={20} className={active ? "text-pink-600" : undefined} />
    {label}
  </Link>
);

const SidebarProfileTriggerSummary = () => {
  const { user, isAuthenticated } = useSelector((state: RootState) => state.auth);
  const tCommon = useTranslations("common");
  const displayName = isAuthenticated ? user?.name || user?.username || "" : "";
  // Same fix as SidebarProfileMenu/AvatarDropdown — a guest's auto-generated username reads
  // exactly like a real account's handle, so label it explicitly instead.
  const handle = !isAuthenticated
    ? ""
    : user?.isGuestUser
      ? tCommon("guestAccount")
      : user?.username
        ? `@${user.username}`
        : "";
  return (
    <span className="flex min-w-0 flex-1 flex-col items-start leading-tight">
      <span className="w-full truncate text-[13.5px] font-semibold text-dashText">{displayName}</span>
      {handle ? (
        <span className="w-full truncate text-[11.5px] text-dashTextMute"><bdi>{handle}</bdi></span>
      ) : null}
    </span>
  );
};

export default DashboardSidebar;

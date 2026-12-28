"use client";

import { useRef, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useSelector } from "react-redux";
import { LuHouse, LuGamepad2, LuUserRound, LuLogIn, LuHeart, LuCompass } from "react-icons/lu";
import { RootState } from "@/lib/store";
import { useTranslations } from "@/i18n/I18nProvider";
import { trackCTAClicked } from "@/lib/analytics";
import { useOurSpaceNav } from "@/components/OurSpace/useOurSpaceNav";
import Logo from "../UI/Logo";
import LoginDropdown from "../Header/LoginDropdown";
import SidebarAvatarChip from "./SidebarAvatarChip";
import { useDropdownDismiss } from "../UI/useDropdownDismiss";
import {
  dashMobileTopbarClass,
  dashMobileTopbarClearClass,
  dashMobileTopbarLoginClass,
  dashMobileTopbarSolidClass,
  dashMobileBottombarClass,
  dashMobileTabItemClass,
  dashMobileTabItemActiveClass,
  dashMobileTabHalfClass,
  dashMobileProfileSheetClass,
  dashLogoWordClass,
  dashLoginPopoverOverrideClass,
  dashLoginTriggerClass,
} from "../UI/classTokens";

// Loaded only for linked people: it brings Our space's code with it. Its place is held meanwhile.
const OurSpaceWatchTab = dynamic(() => import("@/components/OurSpace/OurSpaceWatchTab"), {
  ssr: false,
  loading: () => <span className="w-[62px] shrink-0" aria-hidden="true" />,
});

/** `seeThrough`: the page under the top bar starts with a picture. */
const MobileDashboardBars = ({ seeThrough = false }: { seeThrough?: boolean }) => {
  const pathname = usePathname();
  const router = useRouter();
  const { isAuthenticated, user } = useSelector((state: RootState) => state.auth);
  const t = useTranslations("sidebar");
  const tHome = useTranslations("home");
  // Signed in, Profile is a page. Signed out, it is this sheet with the login in it, so people
  // stay on the page they were on.
  const [loginSheetOpen, setLoginSheetOpen] = useState(false);
  const profileSheetOpen = loginSheetOpen && !isAuthenticated;
  const [loginOpen, setLoginOpen] = useState(false);
  const loginRef = useRef<HTMLDivElement>(null);

  useDropdownDismiss({
    isOpen: loginOpen,
    onClose: () => setLoginOpen(false),
    refs: [loginRef],
    closeOnEscape: true,
    pointerEvent: "pointerdown",
  });

  const isHome = pathname === "/" && !profileSheetOpen;
  const isGames = pathname?.startsWith("/games");
  const ourSpace = useOurSpaceNav();

  const openProfile = () => {
    if (isAuthenticated) router.push("/profile");
    else setLoginSheetOpen(true);
  };

  const goTab = (path: string, cta: Parameters<typeof trackCTAClicked>[0]) => {
    setLoginSheetOpen(false);
    trackCTAClicked(cta);
    router.push(path);
  };

  const tab = (active: boolean | undefined, icon: ReactNode, label: string, onClick: () => void) => (
    <button
      type="button"
      aria-current={active ? "page" : undefined}
      onClick={onClick}
      className={`${dashMobileTabItemClass} ${active ? dashMobileTabItemActiveClass : ""}`}
    >
      {icon}
      {label}
    </button>
  );

  const onOurSpace = ourSpace.active && !profileSheetOpen;
  const ourSpaceTab = tab(
    onOurSpace,
    <span className="relative">
      <LuHeart size={22} />
      {/* Not linked yet: a small dot points to it. */}
      {!ourSpace.linked && !onOurSpace ? (
        <span aria-hidden="true" className="absolute -end-0.5 -top-0.5 h-2 w-2 rounded-full bg-pink-400 shadow-[0_0_0_2px_#0d0c11]" />
      ) : null}
    </span>,
    t("ourSpace"),
    () => {
      setLoginSheetOpen(false);
      router.push("/our-space");
    },
  );
  const homeTab = tab(
    isHome,
    ourSpace.linked ? <LuCompass size={22} /> : <LuHouse size={22} />,
    ourSpace.linked ? t("explore") : t("home"),
    () => goTab("/", "create_room"),
  );
  const gamesTab = tab(isGames && !profileSheetOpen, <LuGamepad2 size={22} />, t("games"), () => goTab("/games", "games"));
  const profileTab = tab(
    profileSheetOpen || pathname === "/profile",
    <LuUserRound size={22} />,
    t("profile"),
    openProfile,
  );

  return (
    <>
      <div className={`${dashMobileTopbarClass} ${seeThrough && !profileSheetOpen ? dashMobileTopbarClearClass : dashMobileTopbarSolidClass}`}>
        <Link href="/" className="flex items-center gap-2">
          <Logo height={24} width={24} custom />
          <span className={dashLogoWordClass}>{tHome("brand")}</span>
        </Link>
        <button
          type="button"
          onClick={openProfile}
          aria-label={isAuthenticated ? t("profile") : undefined}
          className={isAuthenticated ? "rounded-full" : dashMobileTopbarLoginClass}
        >
          {isAuthenticated ? (
            <SidebarAvatarChip name={user?.name || user?.username || "?"} photoUrl={user?.profile} compact />
          ) : (
            tHome("login")
          )}
        </button>
      </div>

      <nav className={dashMobileBottombarClass}>
        {ourSpace.linked ? (
          <>
            <div className={dashMobileTabHalfClass}>
              {ourSpaceTab}
              {gamesTab}
            </div>
            <OurSpaceWatchTab onTap={() => setLoginSheetOpen(false)} />
            <div className={dashMobileTabHalfClass}>
              {homeTab}
              {profileTab}
            </div>
          </>
        ) : (
          <>
            {homeTab}
            {ourSpace.shown ? ourSpaceTab : null}
            {gamesTab}
            {profileTab}
          </>
        )}
      </nav>

      {profileSheetOpen && (
        <div className={dashMobileProfileSheetClass}>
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
                panelClassName={`!left-0 !right-0 !w-full ${dashLoginPopoverOverrideClass}`}
                compact
              />
            )}
          </div>
        </div>
      )}
    </>
  );
};

export default MobileDashboardBars;

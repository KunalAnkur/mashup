"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useSelector } from "react-redux";
import { LuCamera, LuChevronRight, LuCircleHelp, LuGlobe, LuInfo, LuLogOut, LuReceipt } from "react-icons/lu";
import { RootState } from "@/lib/store";
import { useLocale, useTranslations } from "@/i18n/I18nProvider";
import { languageNames } from "@/i18n/config";
import LoginDropdown from "@/components/Header/LoginDropdown";
import DetailsForm from "@/components/Profile/DetailsForm";
import LanguageDialog from "@/components/Profile/LanguageDialog";
import PlanCard from "@/components/Profile/PlanCard";
import LogoutConfirm from "@/components/Sidebar/LogoutConfirm";
import SidebarAvatarChip from "@/components/Sidebar/SidebarAvatarChip";
import AvatarPicker from "@/components/UI/AvatarPicker";
import { useDropdownDismiss } from "@/components/UI/useDropdownDismiss";
import {
  dashLoginPopoverOverrideClass,
  dashPageContentWrapClass,
  profileCameraClass,
  profileColumnsClass,
  profileHandleClass,
  profileHeadClass,
  profileHeadingClass,
  profileNameClass,
  profilePageClass,
  profileRowClass,
  profileUpgradeButtonClass,
} from "@/components/UI/classTokens";

const chevron = <LuChevronRight aria-hidden="true" size={18} className="text-dashTextMute rtl:rotate-180" />;
const iconClass = "text-pink-300";

const ProfilePage = () => {
  const { user, isAuthenticated } = useSelector((state: RootState) => state.auth);
  const t = useTranslations("panel.settings");
  const tCommon = useTranslations("common");
  const tSidebar = useTranslations("sidebar");
  const tHome = useTranslations("home");
  const locale = useLocale();
  const [open, setOpen] = useState<"avatar" | "language" | "logout" | "login" | null>(null);
  const close = () => setOpen(null);
  const loginRef = useRef<HTMLDivElement>(null);
  useDropdownDismiss({ isOpen: open === "login", onClose: close, refs: [loginRef] });

  const isGuest = !!user?.isGuestUser;
  const displayName = (isAuthenticated && (user?.name || user?.username)) || tCommon("guest");
  const handle = !isAuthenticated ? "" : isGuest ? tCommon("guestAccount") : user?.username ? `@${user.username}` : "";
  const avatar = (
    <SidebarAvatarChip
      key={user?.profile}
      name={displayName}
      photoUrl={isAuthenticated ? user?.profile : null}
      profile
    />
  );

  return (
    <div className={dashPageContentWrapClass}>
      <div className={profilePageClass}>
        <header className={profileHeadClass}>
          {isAuthenticated && !isGuest ? (
            <button
              type="button"
              aria-haspopup="dialog"
              aria-label={t("changePicture")}
              onClick={() => setOpen("avatar")}
              className="group relative shrink-0 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
            >
              {avatar}
              <span className={profileCameraClass}>
                <LuCamera aria-hidden="true" size={19} />
              </span>
            </button>
          ) : (
            avatar
          )}
          <div className="min-w-0">
            <h1 className={profileNameClass}>{displayName}</h1>
            {handle ? <p className={profileHandleClass}><bdi>{handle}</bdi></p> : null}
          </div>
        </header>

        <div className={profileColumnsClass}>
          {/* On a phone the plan comes first, then the details, then the links. */}
          <div className="min-w-0 max-[960px]:order-2">
            {isAuthenticated ? (
              <DetailsForm />
            ) : (
              <div className="relative" ref={loginRef}>
                <button
                  type="button"
                  aria-expanded={open === "login"}
                  onClick={() => setOpen(open === "login" ? null : "login")}
                  className={profileUpgradeButtonClass}
                >
                  {tHome("login")}
                </button>
                {open === "login" ? (
                  <LoginDropdown
                    onClose={close}
                    panelClassName={`!left-0 !right-0 !w-full ${dashLoginPopoverOverrideClass}`}
                    compact
                  />
                ) : null}
              </div>
            )}
          </div>

          <div className="flex min-w-0 flex-col gap-[22px] max-[960px]:contents">
            {isAuthenticated ? (
              <section className="max-[960px]:order-1">
                <h2 className={`${profileHeadingClass} max-[960px]:sr-only`}>{t("yourPlan")}</h2>
                <PlanCard />
              </section>
            ) : null}
            <div className="flex flex-col gap-2.5 max-[960px]:order-3">
              <button
                type="button"
                aria-haspopup="dialog"
                onClick={() => setOpen("language")}
                className={profileRowClass}
              >
                <LuGlobe aria-hidden="true" size={21} className={iconClass} />
                <span className="min-w-0 flex-1">{t("language")}</span>
                <span className="font-medium text-dashTextDim">{languageNames[locale].nativeName}</span>
                {chevron}
              </button>
              {isAuthenticated ? (
                <Link href="/subscription" className={profileRowClass}>
                  <LuReceipt aria-hidden="true" size={21} className={iconClass} />
                  <span className="min-w-0 flex-1">{tSidebar("purchaseHistory")}</span>
                  {chevron}
                </Link>
              ) : null}
              <a href="https://movmash.com/contact" target="_blank" rel="noopener noreferrer" className={profileRowClass}>
                <LuCircleHelp aria-hidden="true" size={21} className={iconClass} />
                <span className="min-w-0 flex-1">{tSidebar("helpSupport")}</span>
                {chevron}
              </a>
              {/* The sidebar has About; a phone has no sidebar. */}
              <a
                href="https://movmash.com/about"
                target="_blank"
                rel="noopener noreferrer"
                className={`${profileRowClass} min-[761px]:hidden`}
              >
                <LuInfo aria-hidden="true" size={21} className={iconClass} />
                <span className="min-w-0 flex-1">{tSidebar("about")}</span>
                {chevron}
              </a>
              {isAuthenticated ? (
                <button
                  type="button"
                  aria-haspopup="dialog"
                  onClick={() => setOpen("logout")}
                  className={`${profileRowClass} !text-rose-300`}
                >
                  <LuLogOut aria-hidden="true" size={21} className="rtl:rotate-180" />
                  {tCommon("logout")}
                </button>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      <AvatarPicker open={open === "avatar"} onClose={close} />
      <LanguageDialog open={open === "language"} onClose={close} />
      <LogoutConfirm open={open === "logout"} onClose={close} />
    </div>
  );
};

export default ProfilePage;

"use client";

import Link from "next/link";
import { useState } from "react";
import { useSelector } from "react-redux";
import { LuArrowLeft, LuLogIn } from "react-icons/lu";
import { RootState } from "@/lib/store";
import { useTranslations } from "@/i18n/I18nProvider";
import { LanguageSelector } from "@/components/LanguageSelector";
import LoginWindow from "@/components/Auth/LoginWindow";
import {
  appEntryPageBrandClass,
  appEntryPageBrandTextClass,
  appEntryPageHeaderControlsClass,
  appEntryPageHeaderFixedShellClass,
  appEntryPageHeaderFlowShellClass,
  appEntryPageHeaderLeftSectionClass,
  appEntryPageHeaderNavClusterClass,
  appEntryPageHeaderRightSectionClass,
  appEntryPageHeaderRowClass,
  appEntryPageHeaderTitleOverlayClass,
  appEntryPageLoginTriggerClass,
  appPageHeaderBackButtonClass,
  appPageHeaderBackIconClass,
  appPageHeaderTitleClass,
} from "@/components/UI/classTokens";
import AvatarDropdown from "./AvatarDropdown";
import Logo from "./Logo";

type EntryPageHeaderProps = {
  title?: string;
  onBack?: () => void;
  fixed?: boolean;
  showLanguage?: boolean;
  showBrandOnSubpage?: boolean;
  showBackButton?: boolean;
};

const entryHeaderAvatarSize = 28;

const EntryPageHeader = ({
  title,
  onBack,
  fixed = false,
  showLanguage = true,
  showBrandOnSubpage = false,
  showBackButton = Boolean(onBack),
}: EntryPageHeaderProps) => {
  const { isAuthenticated } = useSelector((state: RootState) => state.auth);
  const [loginOpen, setLoginOpen] = useState(false);
  const t = useTranslations("home");
  const tCommon = useTranslations("common");
  const shellClass = fixed
    ? appEntryPageHeaderFixedShellClass
    : appEntryPageHeaderFlowShellClass;
  const hasCenteredTitle = Boolean(title);
  const isSubpage = hasCenteredTitle || Boolean(onBack);

  const shouldShowBackButton = Boolean(onBack) && showBackButton;

  const brand = (
    <Link href="/" className={appEntryPageBrandClass}>
      <Logo height={28} width={28} custom={true} />
      <h3
        className={`${appEntryPageBrandTextClass} ${
          isSubpage ? "hidden sm:block" : ""
        }`}
      >
        {t("brand")}
      </h3>
    </Link>
  );

  const left = isSubpage ? (
    showBrandOnSubpage ? (
      brand
    ) : (
      <div className={appEntryPageHeaderNavClusterClass}>
        {shouldShowBackButton ? (
          <button
            type="button"
            onClick={onBack}
            className={appPageHeaderBackButtonClass}
            aria-label={tCommon("back")}
          >
            <LuArrowLeft
              size={19}
              strokeWidth={2.6}
              className={appPageHeaderBackIconClass}
            />
          </button>
        ) : null}
      </div>
    )
  ) : (
    brand
  );

  const right = (
    <div className={appEntryPageHeaderControlsClass}>
      {showLanguage ? <LanguageSelector /> : null}
      {isAuthenticated ? (
        <div className="flex h-full items-center">
          <AvatarDropdown size={entryHeaderAvatarSize} />
        </div>
      ) : (
        <>
          <button
            type="button"
            onClick={() => setLoginOpen(true)}
            aria-haspopup="dialog"
            aria-label={t("login")}
            className={appEntryPageLoginTriggerClass}
          >
            <span className="flex h-5 w-5 items-center justify-center text-white/80">
              <LuLogIn size={13} />
            </span>
            <span className="hidden sm:inline">{t("login")}</span>
          </button>
          <LoginWindow open={loginOpen} onClose={() => setLoginOpen(false)} />
        </>
      )}
    </div>
  );

  return (
    <div
      className={shellClass}
      style={{ direction: "ltr" }}
    >
      <div className={appEntryPageHeaderRowClass}>
        {hasCenteredTitle ? (
          <div className={appEntryPageHeaderTitleOverlayClass}>
            <h2 className={appPageHeaderTitleClass}>{title}</h2>
          </div>
        ) : null}

        <div className={`${appEntryPageHeaderLeftSectionClass} relative z-10`}>
          {left}
        </div>
        <div className={`${appEntryPageHeaderRightSectionClass} relative z-10`}>
          {right}
        </div>
      </div>
    </div>
  );
};

export default EntryPageHeader;

"use client";

import { useState } from "react";
import { ImSpinner2 } from "react-icons/im";
import { LuCheck } from "react-icons/lu";
import { useLocale, useTranslations } from "@/i18n/I18nProvider";
import { languageNames, locales, type Locale } from "@/i18n/config";
import { PictureModal } from "@/components/UI/PictureModal";
import { languageOptionActiveClass, languageOptionClass } from "@/components/UI/classTokens";

/** The list of languages. One tap saves the choice and reloads the page in it. */
export default function LanguageDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useTranslations("panel.settings");
  const current = useLocale();
  const [changingTo, setChangingTo] = useState<Locale | null>(null);

  const choose = (locale: Locale) => {
    if (changingTo) return;
    if (locale === current) return onClose();
    setChangingTo(locale);
    document.cookie = `NEXT_LOCALE=${locale};path=/;max-age=31536000;SameSite=Lax`;
    setTimeout(() => window.location.reload(), 100);
  };

  return (
    <PictureModal open={open} onClose={onClose} look="plain" title={t("language")} align="start">
      <div role="radiogroup" aria-label={t("language")} className="-mx-2 mt-4 flex flex-col gap-1">
        {locales.map((locale) => {
          const active = locale === current;
          return (
            <button
              key={locale}
              type="button"
              role="radio"
              aria-checked={active}
              disabled={Boolean(changingTo)}
              onClick={() => choose(locale)}
              className={`${languageOptionClass} ${active ? languageOptionActiveClass : ""} ${
                changingTo && changingTo !== locale ? "opacity-50" : ""
              }`}
            >
              <span aria-hidden="true" className="text-xl leading-none">
                {languageNames[locale].flag}
              </span>
              <span lang={locale} className="min-w-0 flex-1 truncate">
                {languageNames[locale].nativeName}
              </span>
              {changingTo === locale ? (
                <ImSpinner2 className="animate-spin" />
              ) : active ? (
                <LuCheck size={19} strokeWidth={2.6} className="text-pink-300" />
              ) : null}
            </button>
          );
        })}
      </div>
    </PictureModal>
  );
}

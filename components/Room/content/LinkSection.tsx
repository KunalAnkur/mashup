"use client";

import { useCallback, useState } from "react";
import { isMobile } from "react-device-detect";
import { ImSpinner2 } from "react-icons/im";
import { LuFolderOpen, LuLink } from "react-icons/lu";
import { useLocale, useTranslations } from "@/i18n/I18nProvider";
import { CopyLinkArt, PasteArt, SiteIcon, SiteRow, SitesThatWork, TogetherArt } from "@/components/LinkShare/LinkShareArt";
import { LinkField } from "@/components/LinkShare/LinkField";
import { LinkPreview } from "@/components/LinkShare/LinkPreview";
import type { useSharedLinks } from "@/components/LinkShare/useSharedLinks";
import { ReadyTile } from "@/components/UI/ReadyStage";
import { appStreamScreenPrimaryButtonClass, appStreamScreenQuietButtonClass } from "@/components/UI/classTokens";
import { urlName } from "@/types/ModalTypes/urlUtils";
import type { Playlist } from "@/types/storeTypes";
import { ContentGuide } from "./ContentGuide";
import { AddOrPlay, ContentReady } from "./ContentReady";

/** From this many on the title counts them: a whole YouTube playlist came in. */
const COUNT_FROM = 6;

interface LinkSectionProps {
  /** Held by the window, so nothing is lost when another section is looked at. */
  shared: ReturnType<typeof useSharedLinks>;
  hasContent: boolean;
  onUseFile: () => void;
  onCommit: (content: Playlist[], playNow: boolean) => void;
}

/** Add URL (/sync), inside a room. */
export const LinkSection = ({ shared, hasContent, onUseFile, onCommit }: LinkSectionProps) => {
  const { links, selected, selectLink, addLink, removeLink } = shared;
  const locale = useLocale();
  const t = useTranslations("sync");
  const tStream = useTranslations("stream");
  const [isWrong, setIsWrong] = useState(false);
  const [showSites, setShowSites] = useState(false);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [brokenIds, setBrokenIds] = useState<string[]>([]);

  const handleWrongLink = useCallback((wrong: boolean) => {
    setIsWrong(wrong);
    setShowSites(wrong);
  }, []);

  if (!links || !selected) {
    return (
      <ContentGuide
        title={t("linkGuideTitle")}
        steps={[
          { label: t("linkStepCopy"), picture: <CopyLinkArt onPhone={isMobile} /> },
          { label: t("linkStepPaste"), picture: <PasteArt /> },
          { label: tStream("guideStepWatch"), picture: <TogetherArt /> },
        ]}
        still={showSites ? { step: 1, picture: <SitesThatWork />, onLeave: () => setShowSites(false) } : undefined}
      >
        <LinkField onAdd={addLink} onWrongLink={handleWrongLink} />
        {isWrong ? (
          <button type="button" onClick={onUseFile} className={`${appStreamScreenQuietButtonClass} w-full`}>
            <LuFolderOpen className="text-lg" />
            {t("linkUseFile")}
          </button>
        ) : (
          <div className="flex justify-center pt-1">
            <SiteRow />
          </div>
        )}
      </ContentGuide>
    );
  }

  const isBroken = brokenIds.includes(selected.id);
  const isLoading = links.some((l) => l.loading);
  const plural = new Intl.PluralRules(locale).select(links.length);

  return (
    <ContentReady
      title={
        selected.loading
          ? t("linkGettingTitle")
          : isBroken
            ? tStream("almostReady")
            : links.length >= COUNT_FROM
              ? t(`linkCount.${plural}`, { count: new Intl.NumberFormat(locale).format(links.length) })
              : t("linkReadyTitle")
      }
      tiles={links.map((l) => (
        <ReadyTile
          key={l.id}
          compact
          name={l.metadata?.title || urlName(l.url)}
          thumbnail={l.metadata?.thumbnail}
          icon={l.loading ? <ImSpinner2 className="animate-spin" /> : <SiteIcon platformId={l.platformId} />}
          active={l.id === selected.id}
          onSelect={() => selectLink(l.id)}
          onRemove={() => removeLink(l.id)}
        />
      ))}
      add={{ onClick: () => setIsAddOpen((open) => !open) }}
      addPanel={
        isAddOpen
          ? {
              onClose: () => setIsAddOpen(false),
              content: (
                <div className="flex animate-fade-in flex-col gap-4 rounded-[20px] bg-[#25202a] p-4 shadow-2xl">
                  <LinkField
                    autoFocus={!isMobile}
                    onAdd={(url) => {
                      setIsAddOpen(false);
                      addLink(url);
                    }}
                  />
                  <SiteRow />
                </div>
              ),
            }
          : undefined
      }
      buttons={
        <AddOrPlay
          hasContent={hasContent}
          disabled={isBroken || isLoading}
          onCommit={(playNow) =>
            onCommit(
              links
                .filter((l) => !brokenIds.includes(l.id))
                .map((l) => ({
                  id: crypto.randomUUID(),
                  type: "sync",
                  source: "url",
                  link: l.url,
                  selected: playNow && l.id === selected.id,
                  onlyAudio: false,
                  metadata: l.metadata ?? {},
                })),
              playNow
            )
          }
        />
      }
    >
      {selected.loading ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-[linear-gradient(160deg,#2c1a2e,#120d15)] p-4 text-center">
          <span aria-hidden className="text-5xl lg:text-6xl">
            <SiteIcon platformId={selected.platformId} />
          </span>
          <p role="status" className="flex items-center gap-3 text-lg font-bold text-dashText lg:text-2xl">
            <ImSpinner2 className="animate-spin text-pink-400" />
            {t("linkGetting")}
          </p>
          <p dir="ltr" className="-mt-2 max-w-full truncate text-sm text-dashTextDim">
            {urlName(selected.url)}
          </p>
        </div>
      ) : isBroken ? (
        <div className="absolute inset-0 flex overflow-y-auto bg-[linear-gradient(160deg,#2c1a2e,#120d15)] p-3">
          <div className="m-auto flex max-w-[380px] animate-fade-in flex-col items-center gap-1.5 text-center lg:gap-2.5">
            <h3 className="text-lg font-bold text-dashText lg:text-2xl">{t("linkBrokenTitle")}</h3>
            <p className="text-sm text-dashTextDim lg:text-base">{t("linkBrokenHint")}</p>
            <button
              type="button"
              onClick={() => {
                removeLink(selected.id);
                // With nothing left the first screen has its own field.
                setIsAddOpen(links.length > 1);
              }}
              className={`${appStreamScreenPrimaryButtonClass} mt-2`}
            >
              <LuLink className="text-base" />
              {t("linkTryAnother")}
            </button>
          </div>
        </div>
      ) : (
        <LinkPreview key={selected.id} link={selected} onBroken={() => setBrokenIds((ids) => [...ids, selected.id])} />
      )}
    </ContentReady>
  );
};

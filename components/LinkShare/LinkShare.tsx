"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useDispatch, useSelector } from "react-redux";
import { isMobile } from "react-device-detect";
import { FaYoutube } from "react-icons/fa";
import { ImSpinner2 } from "react-icons/im";
import { LuFileUp, LuLink } from "react-icons/lu";
import { PictureGuide } from "@/components/UI/PictureGuide";
import { ReadyStage, ReadyTile } from "@/components/UI/ReadyStage";
import { useLocale, useTranslations } from "@/i18n/I18nProvider";
import { RootState } from "@/lib/store";
import { setPlaylist, setRefers } from "@/lib/store/slices/roomSlice";
import { urlName } from "@/types/ModalTypes/urlUtils";
import {
  appStreamScreenArtSurfaceClass,
  appStreamScreenPrimaryButtonClass,
  appStreamScreenQuietButtonClass,
} from "@/components/UI/classTokens";
import { LinkField } from "./LinkField";
import { LinkPreview } from "./LinkPreview";
import { CopyLinkArt, PasteArt, SiteIcon, SiteRow, SitesThatWork, TogetherArt } from "./LinkShareArt";
import { useSharedLinks } from "./useSharedLinks";

/** From here the tiles run off the screen, so the title says how many videos there are. */
const COUNT_FROM = 6;

export const LinkShare = () => {
  const router = useRouter();
  const dispatch = useDispatch();
  const locale = useLocale();
  const t = useTranslations("sync");
  const tStream = useTranslations("stream");
  const isAuthenticated = useSelector((state: RootState) => state.auth.isAuthenticated);
  const { links, selected, selectLink, addLink, removeLink } = useSharedLinks();

  const [hasWrongLink, setHasWrongLink] = useState(false);
  const [showSites, setShowSites] = useState(false);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [brokenIds, setBrokenIds] = useState<string[]>([]);
  const [isStarting, setIsStarting] = useState(false);

  const handleWrongLink = useCallback((wrong: boolean) => {
    setHasWrongLink(wrong);
    setShowSites(wrong);
  }, []);

  // Which screen to show depends on the links this browser remembers: wait for those instead
  // of flashing the start screen first.
  if (!links) return null;

  const isBroken = !!selected && brokenIds.includes(selected.id);
  const isLoading = links.some((l) => l.loading);

  const handleStart = () => {
    if (isStarting || !selected || isBroken || isLoading) return;
    setIsStarting(true);
    dispatch(setRefers({ refer: true }));
    dispatch(
      setPlaylist(
        links
          .filter((l) => !brokenIds.includes(l.id))
          .map((l) => ({
            id: crypto.randomUUID(),
            type: "sync" as const,
            source: "url" as const,
            link: l.url,
            selected: l.id === selected.id,
            onlyAudio: false,
            metadata: l.metadata ?? {},
          }))
      )
    );
    // Signed in: AuthGuard sees the playlist and opens the room.
    if (!isAuthenticated) router.push("/login");
    setTimeout(() => setIsStarting(false), 1000);
  };

  const searchYouTube = (
    <span className="text-sm text-dashTextDim">
      {t("linkNoLink")}{" "}
      <Link href="/youtube" className="font-semibold text-dashText underline-offset-4 hover:underline">
        {t("linkSearchYouTube")}
      </Link>
    </span>
  );

  if (!selected) {
    return (
      <div className="mx-auto flex w-full flex-1 flex-col items-center justify-center py-2 lg:px-4">
        <PictureGuide
          title={t("linkGuideTitle")}
          steps={[
            { label: t("linkStepCopy"), picture: <CopyLinkArt onPhone={isMobile} /> },
            { label: t("linkStepPaste"), picture: <PasteArt /> },
            { label: tStream("guideStepWatch"), picture: <TogetherArt /> },
          ]}
          still={showSites ? { step: 1, picture: <SitesThatWork />, onLeave: () => setShowSites(false) } : undefined}
        >
          {/* A small phone cannot fit the steps and the field: the field stays in sight. */}
          <div className="sticky bottom-0 z-10 bg-primaryDark pb-1 lg:static lg:pb-0">
            <LinkField onAdd={addLink} onWrongLink={handleWrongLink} />
          </div>
          {hasWrongLink ? (
            <div className="flex flex-wrap gap-2">
              <Link href="/youtube" className={`${appStreamScreenQuietButtonClass} flex-1 whitespace-nowrap`}>
                <FaYoutube className="text-lg" />
                {t("linkSearchYouTube")}
              </Link>
              <Link href="/stream" className={`${appStreamScreenQuietButtonClass} flex-1 whitespace-nowrap`}>
                <LuFileUp className="text-lg" />
                {t("linkUseFile")}
              </Link>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-4 pt-1">
              <SiteRow />
              {searchYouTube}
            </div>
          )}
        </PictureGuide>
      </div>
    );
  }

  const plural = new Intl.PluralRules(locale).select(links.length);
  const title = selected.loading
    ? t("linkGettingTitle")
    : isBroken
      ? tStream("almostReady")
      : links.length >= COUNT_FROM
        ? t(`linkCount.${plural}`, { count: new Intl.NumberFormat(locale).format(links.length) })
        : t("linkReadyTitle");

  return (
    <ReadyStage
      title={title}
      tiles={links.map((l) => (
        <ReadyTile
          key={l.id}
          name={l.metadata?.title || urlName(l.url)}
          thumbnail={l.metadata?.thumbnail}
          icon={l.loading ? <ImSpinner2 className="animate-spin" /> : <SiteIcon platformId={l.platformId} />}
          badge={<SiteIcon platformId={l.platformId} />}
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
                <div className="flex animate-fade-in flex-col gap-4 rounded-dashLg bg-[#25202a] p-4 shadow-2xl sm:p-5">
                  <LinkField
                    autoFocus={!isMobile}
                    onAdd={(url) => {
                      setIsAddOpen(false);
                      addLink(url);
                    }}
                  />
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <SiteRow />
                    {searchYouTube}
                  </div>
                </div>
              ),
            }
          : undefined
      }
      start={{ onClick: handleStart, disabled: isBroken || isLoading, busy: isStarting }}
    >
      {selected.loading ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-5 bg-[linear-gradient(160deg,#2c1a2e,#120d15)] p-4 text-center">
          <span aria-hidden className="flex h-28 w-48 items-center justify-center rounded-dashLg bg-white/[0.07] text-5xl sm:h-40 sm:w-72 sm:text-6xl">
            <SiteIcon platformId={selected.platformId} />
          </span>
          <p role="status" className="flex items-center gap-3 text-lg font-bold text-dashText sm:text-2xl">
            <ImSpinner2 className="animate-spin text-pink-400" />
            {t("linkGetting")}
          </p>
          <p dir="ltr" className="-mt-3 max-w-full truncate text-sm text-dashTextDim sm:text-base">
            {urlName(selected.url)}
          </p>
        </div>
      ) : isBroken ? (
        <div className="absolute inset-0 flex overflow-y-auto bg-[linear-gradient(160deg,#2c1a2e,#120d15)] p-3">
          <div className="m-auto w-full max-w-[440px] animate-fade-in overflow-hidden rounded-dashLg bg-dashSurfaceAlt text-center shadow-2xl">
            <div aria-hidden className={`hidden h-32 items-center justify-center text-6xl sm:flex ${appStreamScreenArtSurfaceClass}`}>
              <SiteIcon platformId={selected.platformId} />
            </div>
            <div className="flex flex-col items-center gap-2 p-4 sm:p-6">
              <h2 className="text-lg font-bold text-dashText sm:text-2xl">{t("linkBrokenTitle")}</h2>
              <p className="text-sm text-dashTextDim sm:text-base">{t("linkBrokenHint")}</p>
              <button
                type="button"
                onClick={() => {
                  removeLink(selected.id);
                  // With nothing left the start screen has its own field.
                  setIsAddOpen(links.length > 1);
                }}
                className={`${appStreamScreenPrimaryButtonClass} mt-2 w-full`}
              >
                <LuLink className="text-base" />
                {t("linkTryAnother")}
              </button>
            </div>
          </div>
        </div>
      ) : (
        <LinkPreview key={selected.id} link={selected} onBroken={() => setBrokenIds((ids) => [...ids, selected.id])} />
      )}
    </ReadyStage>
  );
};

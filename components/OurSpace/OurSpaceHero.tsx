"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { LuCamera, LuImage, LuLink2, LuMail, LuPlus, LuSettings, LuUnlink } from "react-icons/lu";
import { useLocale, useTranslations } from "@/i18n/I18nProvider";
import { coverArt, coverFor, type CoverKey } from "@/constants/assets";
import { Modal } from "@/components/UI";
import { useDropdownDismiss } from "@/components/UI/useDropdownDismiss";
import { useUnlinkMutation, type OurSpaceInvite, type OurSpaceMember } from "@/lib/store/api/ourSpaceApi";
import { showError, showSuccess } from "@/utils/toast";
import OurSpaceAvatar from "./OurSpaceAvatar";
import OurSpaceAvatarPicker from "./OurSpaceAvatarPicker";
import OurSpaceCoverPicker from "./OurSpaceCoverPicker";
import { browserTimeZone, clockIn, countryName, daysSince, firstName, shortEmail } from "./format";
import s from "./ourSpace.module.css";

export const HEART_PATH =
  "M12 20s-7-4.4-9.2-8.6C1.4 8.6 3 5 6.5 5c2 0 3.5 1.2 5.5 3.2C14 6.2 15.5 5 17.5 5 21 5 22.6 8.6 21.2 11.4 19 15.6 12 20 12 20z";

/** The current time, refreshed every 20 seconds so the clocks move. */
function useNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 20_000);
    return () => window.clearInterval(id);
  }, []);
  return now;
}

/** The time where someone is, and the country, under their face. */
function Clock({ timeZone, country, now }: { timeZone: string | null; country?: string | null; now: Date }) {
  const locale = useLocale();
  const place = countryName(country, locale);
  return (
    <span className="flex max-w-full flex-wrap items-baseline justify-center gap-x-2 text-center leading-snug">
      <b className="whitespace-nowrap text-[18px] sm:text-[clamp(17px,1.9dvh,20px)]">{clockIn(timeZone, locale, now)}</b>
      {place ? <span className="min-w-0 break-words text-[15px] text-[#e2d8e0] sm:text-[clamp(15px,1.6dvh,16px)]">{place}</span> : null}
    </span>
  );
}

/** Both faces are `--face` wide (set on .hero, it follows the window), the initial without a photo too. */
const FACE = 136;
const FACE_SIZE = "!h-[var(--face)] !w-[var(--face)] [&>span]:!text-[calc(var(--face)*.4)]";
const CIRCLE = "flex h-[var(--face)] w-[var(--face)] items-center justify-center rounded-full";
const PERSON = "flex min-w-0 flex-col items-center gap-[clamp(9px,1.2dvh,13px)]";

/** Your picture in the linked hero, with a badge that opens the avatar window. */
function MyPhoto({ me }: { me: OurSpaceMember }) {
  const t = useTranslations("ourSpace");
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <span className={`block rounded-full ${s.faceRing}`}>
        <OurSpaceAvatar name={me.name} photoUrl={me.photo_url} size={FACE} className={FACE_SIZE} />
      </span>
      <button
        type="button"
        aria-label={t("hero.changePhoto")}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className="absolute -bottom-1 end-[-4px] flex h-9 w-9 items-center justify-center rounded-full bg-[#f6f4f2] text-[#1a1216] before:absolute before:-inset-2 max-sm:h-8 max-sm:w-8"
      >
        <LuCamera size={18} className="max-sm:h-4 max-sm:w-4" />
      </button>
      <OurSpaceAvatarPicker open={open} onClose={() => setOpen(false)} me={me} />
    </div>
  );
}

/** The gear on the linked hero: change the cover, or unlink (with a short "are you sure?"). */
function CoupleMenu({ partnerName, cover }: { partnerName: string; cover: CoverKey | null }) {
  const t = useTranslations("ourSpace");
  const tSet = useTranslations("ourSpace.settings");
  const tErr = useTranslations("ourSpace.errors");
  const [unlink, { isLoading: unlinking }] = useUnlinkMutation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [coverOpen, setCoverOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useDropdownDismiss({
    isOpen: menuOpen,
    onClose: () => setMenuOpen(false),
    refs: [wrapRef],
    closeOnEscape: true,
    pointerEvent: "pointerdown",
  });

  const doUnlink = async () => {
    try {
      await unlink().unwrap();
      setConfirmOpen(false);
      showSuccess(tSet("unlinked", { name: partnerName }));
    } catch {
      showError(tErr("generic"));
    }
  };

  return (
    <div ref={wrapRef} className="relative shrink-0">
      <button
        type="button"
        aria-label={t("hero.settings")}
        title={t("hero.settings")}
        aria-haspopup="menu"
        aria-expanded={menuOpen}
        onClick={() => setMenuOpen((v) => !v)}
        className={s.roundBtn}
      >
        <LuSettings size={20} />
      </button>
      {menuOpen ? (
        <div
          role="menu"
          className="absolute end-0 top-[calc(100%+8px)] z-20 flex w-max flex-col overflow-hidden rounded-[18px] bg-[#17131b] p-1.5 text-[16px] shadow-2xl"
        >
          {cover ? (
            <button
              type="button"
              role="menuitem"
              className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-start font-semibold hover:bg-[#2a2430]"
              onClick={() => {
                setMenuOpen(false);
                setCoverOpen(true);
              }}
            >
              <LuImage size={18} aria-hidden="true" />
              {t("cover.change")}
            </button>
          ) : null}
          <button
            type="button"
            role="menuitem"
            className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-start font-semibold text-rose-300 hover:bg-[#2a2430]"
            onClick={() => {
              setMenuOpen(false);
              setConfirmOpen(true);
            }}
          >
            <LuUnlink size={18} aria-hidden="true" />
            {tSet("unlink")}
          </button>
        </div>
      ) : null}
      {cover ? <OurSpaceCoverPicker open={coverOpen} onClose={() => setCoverOpen(false)} current={cover} /> : null}
      <Modal
        open={confirmOpen}
        onClose={() => !unlinking && setConfirmOpen(false)}
        closeOnBackdropClick={!unlinking}
        closeOnEscape={!unlinking}
        overlayClassName="!bg-[rgba(9,8,12,.72)] !backdrop-blur-none"
        panelClassName="max-w-[380px]"
      >
        <div className={`${s.window} !gap-4 text-center`}>
          <b>{tSet("confirmTitle", { name: partnerName })}</b>
          <span className="text-[15.5px] text-[#cfc6d2]">{tSet("confirmBody")}</span>
          <div className="mt-1 flex gap-3">
            <button type="button" className={`${s.ghostBtn} flex-1`} onClick={() => setConfirmOpen(false)} disabled={unlinking}>
              {tSet("keep")}
            </button>
            <button
              type="button"
              className={`${s.ghostBtn} flex-1 !bg-rose-600 !text-white hover:!bg-rose-500`}
              onClick={doUnlink}
              disabled={unlinking}
            >
              {unlinking ? <span className={s.spinner} /> : null}
              {tSet("unlink")}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

type HeroProps =
  | { mode: "empty"; myName: string; myPhoto: string | null; myCountry?: string | null; onLink: () => void }
  | {
      mode: "waiting";
      myName: string;
      myPhoto: string | null;
      myCountry?: string | null;
      invite: OurSpaceInvite;
      onOpen: () => void;
      onCancel: () => void;
    }
  | {
      mode: "linked";
      me: OurSpaceMember;
      partner: OurSpaceMember;
      linkedAt: string | null;
      /** The painting they picked; undefined from an older guardian, which can't save one. */
      coverKey?: string | null;
      /** The bell, top right next to the gear. */
      bell?: ReactNode;
      /** Under the two photos: Watch together, or the live bar. */
      action?: ReactNode;
      /** Your person is in a room right now: a red dot on their photo. */
      partnerLive?: boolean;
    };

/**
 * The top of Our space: the painting from edge to edge, both of you in the middle with your
 * clocks, and what to do next. Before linking the second circle is empty (tap → invite); while an
 * invite is open it shows who you're waiting for; once linked it shows your person.
 */
export default function OurSpaceHero(props: HeroProps) {
  const t = useTranslations("ourSpace");
  const tInv = useTranslations("ourSpace.invite");
  const now = useNow();
  const myTimeZone = props.mode === "linked" ? props.me.timezone || browserTimeZone() : browserTimeZone();

  const savedCover = props.mode === "linked" ? props.coverKey : null;
  const cover = coverFor(savedCover);
  const art = coverArt(cover);

  let title = t("hero.homeForTwo");
  let line = t("hero.linkToStart");
  if (props.mode === "linked") {
    const days = daysSince(props.linkedAt, now);
    title = t("hero.couple", { me: firstName(props.me.name), partner: firstName(props.partner.name) });
    line = days === 0 ? t("hero.today") : days === 1 ? t("hero.oneDay") : t("hero.days", { count: days });
  } else if (props.mode === "waiting") {
    line = props.invite.email ? t("hero.sent") : t("hero.linkReady");
  }

  const copyInviteLink = async (url: string | null) => {
    if (!url) return props.mode === "waiting" && props.onOpen();
    try {
      await navigator.clipboard.writeText(url);
      showSuccess(tInv("copiedTitle"));
    } catch {
      if (props.mode === "waiting") props.onOpen();
    }
  };

  return (
    <header
      data-our-space-top=""
      className={`${s.hero} flex flex-col`}
      style={{ "--cover": `url(${art.wide})`, "--cover-phone": `url(${art.phone})` } as CSSProperties}
    >
      <div className={s.heroShade} aria-hidden="true" />

      {/* On phones the see-through top bar lies over the picture's first 60px. */}
      <div className="relative z-20 flex min-h-[46px] justify-end gap-2.5 px-10 pt-6 min-[761px]:absolute min-[761px]:end-0 min-[761px]:top-0 max-[1080px]:px-6 max-[760px]:px-4 max-[760px]:pt-[74px]">
        {props.mode === "linked" ? (
          <>
            {props.bell}
            <CoupleMenu partnerName={firstName(props.partner.name)} cover={savedCover === undefined ? null : cover} />
          </>
        ) : null}
      </div>

      <div className="relative mt-auto flex flex-col items-center px-4 pb-[clamp(16px,2.4dvh,30px)] pt-[clamp(22px,3dvh,40px)] text-center max-[760px]:pt-10 max-sm:pb-[22px]">
        {/* Two columns as wide as the wider clock, so the heart stays in the middle of the page. */}
        <div className="grid w-fit max-w-full grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] gap-x-11 [text-shadow:0_1px_12px_rgba(0,0,0,.75)] max-sm:gap-x-4">
          <div className={PERSON}>
            {props.mode === "linked" ? (
              <MyPhoto me={props.me} />
            ) : (
              <span className={`block rounded-full ${s.faceRing}`}>
                <OurSpaceAvatar name={props.myName} photoUrl={props.myPhoto} size={FACE} className={FACE_SIZE} />
              </span>
            )}
            <Clock timeZone={myTimeZone} country={props.mode === "linked" ? props.me.country : props.myCountry} now={now} />
          </div>

          <span className="flex h-[var(--face)] items-center" aria-hidden="true">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="#fb7185">
              <path d={HEART_PATH} />
            </svg>
          </span>

          <div className={PERSON}>
            {props.mode === "linked" ? (
              <>
                <span className={`relative block rounded-full ${s.faceRing}`}>
                  <OurSpaceAvatar name={props.partner.name} photoUrl={props.partner.photo_url} size={FACE} className={FACE_SIZE} />
                  {props.partnerLive ? (
                    <span
                      className={`${s.liveDot} absolute bottom-1.5 end-1.5 h-5 w-5 shadow-[0_0_0_3px_#09090c] max-sm:bottom-0.5 max-sm:end-0.5 max-sm:h-4 max-sm:w-4`}
                      aria-hidden="true"
                    />
                  ) : null}
                </span>
                <Clock timeZone={props.partner.timezone} country={props.partner.country} now={now} />
              </>
            ) : props.mode === "waiting" ? (
              <>
                <button type="button" onClick={props.onOpen} aria-label={tInv("waitingTitle")} className={`${CIRCLE} ${s.emptyCircle}`}>
                  <LuMail size={44} strokeWidth={1.6} className="max-sm:h-8 max-sm:w-8" />
                </button>
                <span className="line-clamp-2 max-w-[240px] break-words text-[17px] font-semibold max-sm:text-[15.5px]">
                  {props.invite.email
                    ? t("hero.waitingFor", { who: shortEmail(props.invite.email) })
                    : t("hero.waitingForThem")}
                </span>
              </>
            ) : (
              <>
                <button type="button" onClick={props.onLink} aria-label={t("linkCta")} className={`${CIRCLE} ${s.emptyCircle}`}>
                  <LuPlus size={48} strokeWidth={1.6} className="max-sm:h-9 max-sm:w-9" />
                </button>
                <span className="text-[17px] font-semibold">{t("yourPerson")}</span>
              </>
            )}
          </div>
        </div>

        <h1
          className="m-0 mt-[clamp(12px,1.8dvh,26px)] max-w-full break-words text-[clamp(30px,3.6dvh,44px)] font-bold leading-[1.12] tracking-[-0.015em] [text-shadow:0_1px_14px_rgba(0,0,0,.6)] max-sm:mt-[22px] max-sm:text-[31px]"
        >
          {title}
        </h1>
        <p className="m-0 mt-[clamp(2px,.5dvh,6px)] text-[clamp(16px,1.8dvh,19px)] text-[#eadfe6] [text-shadow:0_1px_14px_rgba(0,0,0,.6)] max-sm:text-[16.5px]">{line}</p>

        <div className="mt-[clamp(12px,1.7dvh,24px)] flex w-full flex-col items-center gap-[clamp(6px,.9dvh,10px)] max-sm:mt-5 max-sm:gap-2.5">
          {props.mode === "linked" ? props.action : null}
          {props.mode === "empty" ? (
            <button type="button" className={`${s.cta} max-sm:w-full`} onClick={props.onLink}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d={HEART_PATH} />
              </svg>
              {t("linkCta")}
            </button>
          ) : null}
          {props.mode === "waiting" ? (
            <>
              <button type="button" className={`${s.cta} max-sm:w-full`} onClick={() => copyInviteLink(props.invite.url)}>
                <LuLink2 size={18} aria-hidden="true" />
                {t("hero.copyLink")}
              </button>
              <button type="button" className={s.link} onClick={props.onCancel}>
                {t("hero.cancelInvite")}
              </button>
            </>
          ) : null}
        </div>
      </div>
    </header>
  );
}

"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { LuClock3, LuMail, LuPencil, LuPlus, LuSettings } from "react-icons/lu";
import { useLocale, useTranslations } from "@/i18n/I18nProvider";
import { ourSpaceArt } from "@/constants/assets";
import { Modal } from "@/components/UI";
import { useDropdownDismiss } from "@/components/UI/useDropdownDismiss";
import { useUnlinkMutation, type OurSpaceInvite, type OurSpaceMember } from "@/lib/store/api/ourSpaceApi";
import { showError, showSuccess } from "@/utils/toast";
import OurSpaceAvatar from "./OurSpaceAvatar";
import OurSpaceAvatarPicker from "./OurSpaceAvatarPicker";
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

function ClockChip({ timeZone, country, now }: { timeZone: string | null; country?: string | null; now: Date }) {
  const locale = useLocale();
  const place = countryName(country, locale);
  return (
    <span className={`${s.glass} inline-flex max-w-[44vw] items-center gap-1.5 rounded-full px-3 py-1.5 sm:gap-2.5 sm:pe-4 sm:ps-3`}>
      <LuClock3 size={15} className="shrink-0 max-sm:hidden" aria-hidden="true" />
      <b className="whitespace-nowrap text-[14px] sm:text-[15px]">{clockIn(timeZone, locale, now)}</b>
      {place ? <span className="min-w-0 truncate text-[12.5px] text-[#e7e1ea] sm:text-[13px]">{place}</span> : null}
    </span>
  );
}

/** Both photos on a phone: 60px (96px from sm up), and the initial shown without a photo to match. */
const PHONE_PHOTO = "max-sm:!h-[60px] max-sm:!w-[60px] max-sm:[&>span]:!text-[24px]";

/** Your picture in the linked hero, with a badge that opens the avatar window. */
function MyPhoto({ me }: { me: OurSpaceMember }) {
  const t = useTranslations("ourSpace");
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <span className={`block rounded-full ${s.myRing}`}>
        <OurSpaceAvatar name={me.name} photoUrl={me.photo_url} size={96} className={PHONE_PHOTO} />
      </span>
      <button
        type="button"
        aria-label={t("hero.changePhoto")}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className="absolute -bottom-1 end-[-4px] flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#1d1220] shadow-lg before:absolute before:-inset-2.5 max-sm:h-6 max-sm:w-6"
      >
        <LuPencil size={14} className="max-sm:h-3 max-sm:w-3" />
      </button>
      <OurSpaceAvatarPicker open={open} onClose={() => setOpen(false)} me={me} />
    </div>
  );
}

/** The gear on the linked hero: a one-item menu (Unlink) and a short "are you sure?". */
function CoupleMenu({ partnerName }: { partnerName: string }) {
  const t = useTranslations("ourSpace");
  const tSet = useTranslations("ourSpace.settings");
  const tErr = useTranslations("ourSpace.errors");
  const [unlink, { isLoading: unlinking }] = useUnlinkMutation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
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
        className={`${s.glass} flex h-10 w-10 items-center justify-center rounded-full text-white transition-colors hover:bg-white/20`}
      >
        <LuSettings size={18} />
      </button>
      {menuOpen ? (
        <div
          role="menu"
          className="absolute end-0 top-[calc(100%+8px)] z-20 flex w-max flex-col overflow-hidden rounded-2xl bg-[#1d1922] p-1.5 text-[14px] shadow-2xl ring-1 ring-white/10"
        >
          <button
            type="button"
            role="menuitem"
            className="rounded-xl px-3.5 py-2.5 text-start font-semibold text-rose-300 hover:bg-white/[0.07]"
            onClick={() => {
              setMenuOpen(false);
              setConfirmOpen(true);
            }}
          >
            {tSet("unlink")}
          </button>
        </div>
      ) : null}
      <Modal
        open={confirmOpen}
        onClose={() => !unlinking && setConfirmOpen(false)}
        closeOnBackdropClick={!unlinking}
        closeOnEscape={!unlinking}
        panelClassName="max-w-[380px]"
      >
        <div className={`${s.window} !gap-4 text-center`}>
          <b className="text-xl">{tSet("confirmTitle", { name: partnerName })}</b>
          <span className="text-[14px] text-[#b7b2ba]">{tSet("confirmBody")}</span>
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
      /** The bell, top right next to the gear. */
      bell?: ReactNode;
      /** Under the two photos: Watch together, or the live bar. */
      action?: ReactNode;
      /** Your person is in a room right now: a red dot on their photo. */
      partnerLive?: boolean;
    };

/**
 * The top of Our space: the painting, both of you with your clocks, and what to do next.
 * Before linking the second circle is empty (tap → invite); while an invite is open it shows who
 * you're waiting for; once linked it shows your person.
 */
export default function OurSpaceHero(props: HeroProps) {
  const t = useTranslations("ourSpace");
  const tInv = useTranslations("ourSpace.invite");
  const now = useNow();
  const myTimeZone = props.mode === "linked" ? props.me.timezone || browserTimeZone() : browserTimeZone();

  let subtitle = t("tagline");
  if (props.mode === "linked") {
    const days = daysSince(props.linkedAt, now);
    const couple = t("hero.couple", { me: firstName(props.me.name), partner: firstName(props.partner.name) });
    const age = days === 0 ? t("hero.today") : days === 1 ? t("hero.oneDay") : t("hero.days", { count: days });
    subtitle = `${couple} · ${age}`;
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
      className={`${s.hero} flex flex-col max-sm:!min-h-0`}
      style={{ backgroundImage: `url(${ourSpaceArt.hero})` }}
    >
      <div className={s.heroShade} aria-hidden="true" />

      {/* The line under the title has the whole width, so it stays one line on small phones. */}
      <div className="relative px-5 pt-5 [text-shadow:0_2px_16px_rgba(0,0,0,.45)] sm:px-10 sm:pt-7">
        <div className="flex items-start justify-between gap-3">
          <h1 className={`${s.serif} m-0 min-w-0 text-[28px] font-bold max-[400px]:text-[24px] max-sm:leading-10 sm:text-[32px]`}>{t("title")}</h1>
          {props.mode === "linked" ? (
            <div className="flex shrink-0 items-center gap-2 [text-shadow:none]">
              {props.bell}
              <CoupleMenu partnerName={firstName(props.partner.name)} />
            </div>
          ) : null}
        </div>
        <p className="mt-0.5 text-[13px] text-[#f1ebf3]">{subtitle}</p>
      </div>

      {/* Both of you, with the dotted arc and the heart between. flex + justify-around puts the
          two at about a quarter and three quarters, and mirrors itself in right-to-left pages. */}
      <div className="relative mt-6 flex justify-around px-4 pb-4 sm:mt-8">
        <svg
          aria-hidden="true"
          viewBox="0 0 1000 200"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-x-0 -top-8 h-[150px] w-full"
        >
          <path
            d="M 250 120 Q 500 -40 750 120"
            fill="none"
            stroke="rgba(255,255,255,.45)"
            strokeWidth="1.5"
            strokeDasharray="1 8"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        <span
          aria-hidden="true"
          className="absolute start-1/2 top-[-12px] flex h-[34px] w-[34px] -translate-x-1/2 items-center justify-center rounded-full bg-rose-500/20 rtl:translate-x-1/2"
        >
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#fb7185" strokeWidth="1.8">
            <path d={HEART_PATH} />
          </svg>
        </span>

        <div className="relative flex w-[44%] flex-col items-center gap-3 max-sm:gap-2.5">
          {props.mode === "linked" ? (
            <MyPhoto me={props.me} />
          ) : (
            <span className={`block rounded-full ${s.myRing}`}>
              <OurSpaceAvatar
                name={props.myName}
                photoUrl={props.myPhoto}
                size={96}
                className={PHONE_PHOTO}
              />
            </span>
          )}
          <ClockChip timeZone={myTimeZone} country={props.mode === "linked" ? props.me.country : props.myCountry} now={now} />
        </div>

        <div className="relative flex w-[44%] flex-col items-center gap-3 max-sm:gap-2.5">
          {props.mode === "linked" ? (
            <>
              <span className={`relative block rounded-full ${s.theirRing}`}>
                <OurSpaceAvatar
                  name={props.partner.name}
                  photoUrl={props.partner.photo_url}
                  size={96}
                  className={PHONE_PHOTO}
                />
                {props.partnerLive ? (
                  <span
                    className={`${s.liveDot} absolute bottom-0.5 end-0 h-[18px] w-[18px] shadow-[0_0_0_3px_#09090c] max-sm:h-[13px] max-sm:w-[13px]`}
                    aria-hidden="true"
                  />
                ) : null}
              </span>
              <ClockChip timeZone={props.partner.timezone} country={props.partner.country} now={now} />
            </>
          ) : props.mode === "waiting" ? (
            <>
              <button
                type="button"
                onClick={props.onOpen}
                aria-label={tInv("waitingTitle")}
                className={`flex h-24 w-24 items-center justify-center rounded-full max-sm:h-[60px] max-sm:w-[60px] ${s.waitCircle}`}
              >
                <LuMail size={30} className="max-sm:h-6 max-sm:w-6" />
              </button>
              <span
                className={`${s.glass} max-w-[44vw] truncate rounded-full px-4 py-1.5 text-[13px] font-semibold sm:text-[14px]`}
              >
                {props.invite.email
                  ? t("hero.waitingFor", { who: shortEmail(props.invite.email) })
                  : t("hero.waitingForThem")}
              </span>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={props.onLink}
                aria-label={t("linkCta")}
                className={`flex h-24 w-24 items-center justify-center rounded-full max-sm:h-[60px] max-sm:w-[60px] ${s.emptyCircle}`}
              >
                <LuPlus size={30} className="max-sm:h-6 max-sm:w-6" />
              </button>
              <span className={`${s.glass} rounded-full px-4 py-1.5 text-[13px] font-semibold sm:text-[14px]`}>
                {t("yourPerson")}
              </span>
            </>
          )}
        </div>
      </div>

      {props.mode === "linked" && props.action ? (
        <div className="relative mt-auto flex flex-col items-center gap-2.5 px-2 pb-5 pt-4 text-center sm:px-4 sm:pb-[18px]">
          {props.action}
        </div>
      ) : null}

      {props.mode !== "linked" ? (
        <div className="relative mt-auto flex flex-col items-center gap-2.5 px-5 pb-5 pt-4 text-center">
          {props.mode === "empty" ? (
            <>
              <button type="button" className={`${s.cta} max-sm:w-full`} onClick={props.onLink}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <path d={HEART_PATH} />
                </svg>
                {t("linkCta")}
              </button>
            </>
          ) : (
            <>
              <span
                className={`${s.glass} inline-flex min-h-[48px] items-center rounded-full px-6 text-[14px] font-semibold sm:text-[15px]`}
              >
                {props.invite.email ? t("hero.sent") : t("hero.linkReady")}
              </span>
              <span className="flex gap-5">
                <button type="button" className={s.link} onClick={() => copyInviteLink(props.invite.url)}>
                  {t("hero.copyLink")}
                </button>
                <button type="button" className={s.link} onClick={props.onCancel}>
                  {t("hero.cancelInvite")}
                </button>
              </span>
            </>
          )}
        </div>
      ) : null}
    </header>
  );
}

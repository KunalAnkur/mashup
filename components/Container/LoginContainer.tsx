"use client";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useDispatch } from "react-redux";
import { LuCheck, LuX } from "react-icons/lu";
import SignInButtons from "@/components/Auth/SignInButtons";
import { useSignIn } from "@/components/Auth/useSignIn";
import { MARKETING_POPUP_SNOOZE_KEY } from "@/components/Modals/WelcomeMarketingModal";
import { firstName } from "@/components/OurSpace/format";
import SidebarAvatarChip from "@/components/Sidebar/SidebarAvatarChip";
import {
  dashLogoWordClass,
  loginPageAvatarClass,
  loginPageBrandClass,
  loginPageCardBodyClass,
  loginPageCardClass,
  loginPageCheckboxClass,
  loginPageClass,
  loginPageCloseClass,
  loginPageOptInClass,
  loginPagePictureClass,
  pictureModalFadeClass,
  pictureModalTitleClass,
} from "@/components/UI/classTokens";
import { homeArt } from "@/constants/assets";
import { useTranslations } from "@/i18n/I18nProvider";
import { useGetPublicRoomInfoQuery } from "@/lib/store/api/roomApi";
import { setRefers } from "@/lib/store/slices/roomSlice";
import Logo from "../UI/Logo";

/**
 * The room this sign-in exists to get someone into, if that is why they are here.
 *
 * The redirect is the only signal available here, and it is enough: a room is the one
 * destination reached by being invited to it. Everything else that sends a signed-out
 * visitor to this page — `/stream/screen`, `/sync`, `/pricing`, `/subscription` — is
 * something they are starting themselves.
 *
 * Anchored rather than a substring search, so a query string that merely mentions a room
 * (`/pricing?from=/room/x`) is not mistaken for one.
 */
const invitedRoomId = (redirect: string | null | undefined): string | null =>
  redirect?.match(/^\/room\/([^/?#]+)/)?.[1] ?? null;

const LoginContainer = () => {
  const roomId = invitedRoomId(useSearchParams()?.get("redirect"));
  const router = useRouter();
  const dispatch = useDispatch();
  const t = useTranslations("auth.login");
  const tCommon = useTranslations("common");
  const tHome = useTranslations("home");
  const { busy, signInWithGoogle, signInAsGuest } = useSignIn();
  // GDPR requires opt-in, so this must default to false and never be pre-checked.
  const [marketingOptIn, setMarketingOptIn] = useState(false);

  // Who sent the link. The link's own preview picture already shows it, so it is no secret here.
  const { data: host, isLoading: isHostLoading } = useGetPublicRoomInfoQuery(roomId ?? "", { skip: !roomId });
  const hostName = firstName(host?.name) || host?.username || "";

  const title = !roomId ? t("title") : hostName ? t("hostWaiting", { name: hostName }) : t("roomWaiting");

  const leave = () => {
    // Leaving also drops the film or game they had picked, or signing in later would open a room with it.
    dispatch(setRefers({ refer: false }));
    router.push("/");
  };

  return (
    <main className={loginPageClass} style={{ backgroundImage: `linear-gradient(rgba(12,6,12,0.12),rgba(12,6,12,0.12)),url(${homeArt.town})` }}>
      <div className={loginPageBrandClass}>
        <Logo height={36} width={36} custom />
        <span className={`${dashLogoWordClass} max-md:hidden`}>{tHome("brand")}</span>
      </div>
      <button type="button" onClick={leave} aria-label={tCommon("close")} className={loginPageCloseClass}>
        <LuX aria-hidden="true" />
      </button>

      <div className={loginPageCardClass}>
        <div className={loginPagePictureClass}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={homeArt.sidebar} alt="" className="absolute inset-0 h-full w-full object-cover object-[50%_50%]" />
          <span className={pictureModalFadeClass} aria-hidden="true" />
        </div>
        <div className={loginPageCardBodyClass}>
          {/* Their place is held while the host's name loads, so nothing under it jumps. */}
          {isHostLoading || hostName ? (
            <div className={loginPageAvatarClass}>
              {hostName ? <SidebarAvatarChip name={hostName} photoUrl={host?.picture} profile /> : null}
            </div>
          ) : null}
          <h1
            className={`${pictureModalTitleClass} line-clamp-3 [overflow-wrap:anywhere] ${isHostLoading ? "invisible" : ""}`}
          >
            {title}
          </h1>
          <p className="mt-1.5 text-balance text-[15px] leading-snug text-dashTextDim">
            {roomId ? t("inviteText") : t("text")}
          </p>

          {/* Unticked by default (GDPR), and above the buttons, so it is seen before the click that
              creates the account. Only recorded for new accounts. */}
          <label className={loginPageOptInClass}>
            <span className="relative flex shrink-0">
              <input
                type="checkbox"
                checked={marketingOptIn}
                onChange={(event) => setMarketingOptIn(event.target.checked)}
                className={loginPageCheckboxClass}
              />
              <LuCheck
                aria-hidden="true"
                strokeWidth={3}
                className="pointer-events-none absolute inset-[3px] h-4 w-4 text-white opacity-0 peer-checked:opacity-100"
              />
            </span>
            <span>{t("marketingOptIn")}</span>
          </label>

          {/* Guest accounts are for joining, never for hosting: guardian refuses a guest's room
              (MOVMASH.md §4.3). Offered to somebody starting one, it is a door that does not open. */}
          <SignInButtons
            busy={busy}
            onGoogle={(info) => {
              // An unticked box means "not asked yet", not "no": the email window asks again, but
              // on a later visit, not seconds after they left the box empty.
              if (!marketingOptIn) {
                try { sessionStorage.setItem(MARKETING_POPUP_SNOOZE_KEY, "1"); } catch {}
              }
              return signInWithGoogle(info, marketingOptIn || undefined);
            }}
            onGuest={roomId ? () => signInAsGuest("room_join") : undefined}
          />
        </div>
      </div>
    </main>
  );
};

export default LoginContainer;

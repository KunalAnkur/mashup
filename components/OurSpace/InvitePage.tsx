"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import { LuCheck, LuCopy } from "react-icons/lu";
import { useLocale, useTranslations } from "@/i18n/I18nProvider";
import type { RootState } from "@/lib/store";
import { useAuthProviderMutation, useLogoutMutation } from "@/lib/store/api/authApi";
import { logout, setGoogleUser, setUser } from "@/lib/store/slices/authSlice";
import { clearSubscription } from "@/lib/store/slices/subscriptionSlice";
import { ourSpaceErrorType, useAcceptInviteMutation, usePreviewInviteQuery } from "@/lib/store/api/ourSpaceApi";
import GoogleButton, { type GoogleAuthUserInfo } from "@/components/GoogleAuth/GoogleButton";
import { Logo } from "@/components/UI";
import { trackLogin } from "@/lib/analytics";
import { MARKETING_POPUP_SNOOZE_KEY } from "@/components/Modals/WelcomeMarketingModal";
import { showError, showSuccess } from "@/utils/toast";
import { ourSpaceFontVars } from "./fonts";
import OurSpaceAvatar from "./OurSpaceAvatar";
import { HEART_PATH } from "./OurSpaceHero";
import { firstName, shortDay } from "./format";
import s from "./ourSpace.module.css";

type Outcome = { kind: "linked"; restored: boolean; name: string } | { kind: "later" } | null;

function Card({ children }: { children: ReactNode }) {
  return <div className={`${s.window} items-center text-center`}>{children}</div>;
}

function Title({ children }: { children: ReactNode }) {
  return <h1 className={`${s.serif} m-0 text-[26px] font-bold leading-tight`}>{children}</h1>;
}

function Body({ children }: { children: ReactNode }) {
  return <p className="m-0 text-[15px] leading-relaxed text-[#b7b2ba]">{children}</p>;
}

function Heart() {
  return (
    <span className="flex h-[34px] w-[34px] items-center justify-center rounded-full bg-rose-500/20" aria-hidden="true">
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#fb7185" strokeWidth="1.8">
        <path d={HEART_PATH} />
      </svg>
    </span>
  );
}

function ShareList({ withPhoto }: { withPhoto: boolean }) {
  const t = useTranslations("ourSpace.invite");
  const tPage = useTranslations("ourSpace.page");
  const yes = [t("shareNights"), t("shareStreak"), ...(withPhoto ? [tPage("sharePhoto")] : [])];
  return (
    <div className={`${s.shareList} w-full text-start`}>
      {yes.map((line) => (
        <span key={line} className="flex items-start gap-2">
          <span className={s.shareYes}>✓</span>
          {line}
        </span>
      ))}
      <span className="flex items-start gap-2">
        <span className={s.shareNo}>–</span>
        {t("shareNot")}
      </span>
    </div>
  );
}

/**
 * What your person sees when they open the invite link (app.movmash.com/link#<token>). The
 * token is after the #, so it never reaches a server log or a Referer header; it is sent to
 * guardian in a request body. Works signed out: Google sign-in happens right here.
 */
export default function InvitePage() {
  const t = useTranslations("ourSpace.page");
  const tErr = useTranslations("ourSpace.errors");
  const tInv = useTranslations("ourSpace.invite");
  const locale = useLocale();
  const router = useRouter();
  const dispatch = useDispatch();
  const auth = useSelector((state: RootState) => state.auth);
  const [token, setToken] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<Outcome>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [copied, setCopied] = useState(false);
  const [authProvider] = useAuthProviderMutation();
  const [logoutApi, { isLoading: signingOut }] = useLogoutMutation();
  const [acceptInvite, { isLoading: accepting }] = useAcceptInviteMutation();

  useEffect(() => {
    const read = () => setToken(decodeURIComponent(window.location.hash.replace(/^#/, "")).trim());
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);

  const viewer = auth.isAuthenticated ? auth.user?.id ?? null : null;
  const isGuest = Boolean(auth.user?.isGuestUser);
  const ready = token !== null && !auth.loading;
  const {
    data: preview,
    isFetching,
    isError,
    refetch,
  } = usePreviewInviteQuery({ token: token || "", viewer }, { skip: !ready || !token });

  const inviterName = firstName(preview?.inviter?.name) || t("someone");
  const until = preview?.expires_at ? shortDay(preview.expires_at, locale) : "";

  const signIn = async (info: GoogleAuthUserInfo) => {
    setSigningIn(true);
    // Same as the login page: no marketing-email popup on top of the Accept button.
    try {
      sessionStorage.setItem(MARKETING_POPUP_SNOOZE_KEY, "1");
    } catch {}
    try {
      const response = await authProvider({
        email: info.email,
        name: info.name,
        picture: info.picture,
        sub: info.sub,
        provider_name: "google",
      }).unwrap();
      dispatch(setUser(response));
      dispatch(setGoogleUser({ profilePicture: info.picture, name: info.name, email: info.email }));
      trackLogin("google");
    } catch {
      showError(t("signInFailed"));
    } finally {
      setSigningIn(false);
    }
  };

  const accept = async () => {
    if (!token) return;
    try {
      const result = await acceptInvite(token).unwrap();
      setOutcome({ kind: "linked", restored: result.restored, name: firstName(result.partner.name) });
    } catch (e) {
      // Something changed since the page opened (expired, used, linked elsewhere): ask again and
      // the card switches to the matching state.
      if (ourSpaceErrorType(e) === "NETWORK") showError(tErr("network"));
      refetch();
    }
  };

  const googleButton = (
    <GoogleButton
      name={t("continueGoogle")}
      onSuccess={signIn}
      onError={() => showError(t("signInFailed"))}
      disabled={signingIn}
      className="!rounded-full !bg-white !py-3.5 !text-[15px] !font-semibold !text-[#1d1220] hover:!bg-white/90"
    />
  );

  const goHome = (
    <Link href="/" className={`${s.ghostBtn} w-full`}>
      {t("goMovmash")}
    </Link>
  );
  const openOurSpace = (
    <button type="button" className={`${s.cta} w-full`} onClick={() => router.push("/our-space")}>
      {t("openOurSpace")}
    </button>
  );

  let card: ReactNode;
  if (outcome?.kind === "linked") {
    card = (
      <Card>
        <span className="text-4xl" aria-hidden="true">
          {outcome.restored ? "🏡" : "🎉"}
        </span>
        <Title>{outcome.restored ? t("welcomeBack") : t("linkedTitle")}</Title>
        <Body>
          {outcome.restored ? t("welcomeBackBody", { name: outcome.name }) : t("linkedBody", { name: outcome.name })}
        </Body>
        {openOurSpace}
      </Card>
    );
  } else if (outcome?.kind === "later") {
    card = (
      <Card>
        <Title>{t("laterTitle")}</Title>
        <Body>{t("laterBody", { name: inviterName, date: until })}</Body>
        {goHome}
      </Card>
    );
  } else if (!ready || (isFetching && !preview)) {
    card = (
      <Card>
        <span className={s.spinner} aria-hidden="true" />
        <Body>{t("loading")}</Body>
      </Card>
    );
  } else if (isError && !preview) {
    card = (
      <Card>
        <Title>{t("errorTitle")}</Title>
        <Body>{t("errorBody")}</Body>
        <button type="button" className={`${s.cta} w-full`} onClick={() => refetch()}>
          {t("tryAgain")}
        </button>
      </Card>
    );
  } else if (!token || !preview || preview.state === "unavailable") {
    card = (
      <Card>
        <Title>{t("unavailableTitle")}</Title>
        <Body>{t("unavailableBody")}</Body>
        {goHome}
      </Card>
    );
  } else if (preview.state === "expired") {
    card = (
      <Card>
        <Title>{t("expiredTitle")}</Title>
        <Body>{t("expiredBody", { date: until, name: inviterName })}</Body>
        {goHome}
      </Card>
    );
  } else if (preview.state === "own") {
    card = (
      <Card>
        <Title>{t("ownTitle")}</Title>
        <Body>{t("ownBody")}</Body>
        <button
          type="button"
          className={`${s.cta} w-full`}
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(window.location.href);
              setCopied(true);
              showSuccess(tInv("copiedTitle"));
            } catch {
              showError(tErr("generic"));
            }
          }}
        >
          {copied ? <LuCheck size={17} /> : <LuCopy size={17} />}
          {t("copyLink")}
        </button>
        <Link href="/our-space" className={`${s.ghostBtn} w-full`}>
          {t("goOurSpace")}
        </Link>
      </Card>
    );
  } else if (preview.state === "already_together") {
    card = (
      <Card>
        <Title>{t("togetherTitle", { name: inviterName })}</Title>
        <Body>{t("togetherBody")}</Body>
        {openOurSpace}
      </Card>
    );
  } else if (preview.state === "you_are_linked") {
    card = (
      <Card>
        <Title>{t("otherTitle")}</Title>
        <Body>{t("otherBody", { partner: firstName(preview.partner_name) || t("someone"), name: inviterName })}</Body>
        {openOurSpace}
      </Card>
    );
  } else if (!viewer) {
    card = (
      <Card>
        <span className={`block rounded-full ${s.theirRing}`}>
          <OurSpaceAvatar name={inviterName} photoUrl={preview.inviter?.photo_url} size={84} />
        </span>
        <Title>{t("wantsToLink", { name: inviterName })}</Title>
        <Body>{t("pitch")}</Body>
        <ShareList withPhoto={false} />
        {googleButton}
        <span className="text-[12.5px] text-[#9a949e]">{t("freeUnlink")}</span>
      </Card>
    );
  } else if (isGuest) {
    card = (
      <Card>
        <Title>{t("guestTitle")}</Title>
        <Body>{t("guestBody", { name: inviterName })}</Body>
        {googleButton}
      </Card>
    );
  } else {
    card = (
      <Card>
        <div className="flex items-center gap-4">
          <span className={`block rounded-full ${s.theirRing}`}>
            <OurSpaceAvatar name={inviterName} photoUrl={preview.inviter?.photo_url} size={76} />
          </span>
          <Heart />
          <span className={`block rounded-full ${s.myRing}`}>
            <OurSpaceAvatar name={auth.user?.name || ""} photoUrl={auth.user?.profile || null} size={76} />
          </span>
        </div>
        <Title>{t("linkWith", { name: inviterName })}</Title>
        <ShareList withPhoto />
        <button type="button" className={`${s.cta} w-full`} onClick={accept} disabled={accepting}>
          {accepting ? <span className={s.spinner} /> : null}
          {t("accept")}
        </button>
        <button type="button" className={`${s.ghostBtn} w-full`} onClick={() => setOutcome({ kind: "later" })} disabled={accepting}>
          {t("notNow")}
        </button>
        <span className="text-[12.5px] text-[#9a949e]">
          {t("signedInAs", { email: auth.user?.email || "" })} ·{" "}
          <button
            type="button"
            className="font-semibold text-[#d6cfda] underline underline-offset-4"
            disabled={signingOut}
            onClick={() => {
              // End the session on the server too, like the sidebar's sign out; sign out here even if that fails.
              logoutApi()
                .unwrap()
                .catch(() => undefined)
                .finally(() => {
                  dispatch(logout());
                  dispatch(clearSubscription());
                });
            }}
          >
            {t("notYou")}
          </button>
        </span>
      </Card>
    );
  }

  return (
    <main className={`${ourSpaceFontVars} ${s.invitePage}`}>
      <Link href="/" className="mb-7 flex items-center gap-2 text-[19px] font-bold text-white">
        <Logo height={28} width={28} custom />
        Movmash
      </Link>
      <div className="flex w-full justify-center" aria-live="polite">
        {card}
      </div>
    </main>
  );
}

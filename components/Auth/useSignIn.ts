"use client";

import { useState } from "react";
import { useDispatch } from "react-redux";
import type { GoogleAuthUserInfo } from "@/components/GoogleAuth/GoogleButton";
import { useTranslations } from "@/i18n/I18nProvider";
import { trackLogin, trackSignup } from "@/lib/analytics";
import { useAuthProviderMutation, useContinueAsGuestMutation } from "@/lib/store/api/authApi";
import { setGoogleUser, setUser } from "@/lib/store/slices/authSlice";
import { showError, showSuccess } from "@/utils/toast";

type GuestSource = Parameters<typeof trackSignup>[1];

/** The two ways in, Google and guest, for the login window and the login page. Both answer true when it worked. */
export function useSignIn() {
  const dispatch = useDispatch();
  const [authProvider] = useAuthProviderMutation();
  const [continueAsGuest] = useContinueAsGuestMutation();
  const [busy, setBusy] = useState<"google" | "guest" | null>(null);
  const tToast = useTranslations("toast");

  const signInWithGoogle = async (info: GoogleAuthUserInfo, marketingOptIn?: true) => {
    setBusy("google");
    try {
      const response = await authProvider({
        email: info.email,
        name: info.name,
        picture: info.picture,
        sub: info.sub,
        provider_name: "google",
        // Guardian only records this when the account is created. Left out, it is stored as null
        // (never asked), so the email window can still ask.
        marketing_emails_opt_in: marketingOptIn,
      }).unwrap();
      dispatch(setUser(response));
      dispatch(setGoogleUser({ profilePicture: info.picture, name: info.name, email: info.email }));
      trackLogin("google");
      return true;
    } catch (error) {
      console.error("Google authentication failed", error);
      showError(tToast("googleAuthFailed"), tToast("tryAgain"));
      return false;
    } finally {
      setBusy(null);
    }
  };

  const signInAsGuest = async (source: GuestSource) => {
    setBusy("guest");
    try {
      dispatch(setUser(await continueAsGuest().unwrap()));
      trackSignup("guest", source);
      showSuccess(tToast("welcomeGuest"));
      return true;
    } catch (error) {
      console.error("Guest signup failed:", error);
      showError(tToast("guestSignupFailed"), tToast("unableToContinueAsGuest"));
      return false;
    } finally {
      setBusy(null);
    }
  };

  return { busy, signInWithGoogle, signInAsGuest };
}

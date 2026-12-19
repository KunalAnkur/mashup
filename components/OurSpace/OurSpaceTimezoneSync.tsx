"use client";

import { useEffect, useRef } from "react";
import { useSelector } from "react-redux";
import { useLocale } from "@/i18n/I18nProvider";
import type { RootState } from "@/lib/store";
import { useUpdateTimezoneMutation } from "@/lib/store/api/ourSpaceApi";
import { ourSpaceEnabled } from "@/constants/common";

/** The device's IANA timezone, e.g. "Europe/Istanbul", or null if the browser won't say. */
function browserTimezone(): string | null {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || null;
  } catch {
    return null;
  }
}

/**
 * Tells guardian the signed-in person's timezone (and the app language), on sign-in and on every visit. Our space uses
 * it for the partner's clock, the streak day and reminders.
 *
 * Sent once per page load per account (and again if the device's timezone changes, e.g. after
 * travel, which shows up on the next visit). guardian answers `changed: false` when nothing
 * changed, so repeats are cheap. Guests are skipped: they can't link with anyone.
 * Renders nothing; failures are ignored, the next visit tries again.
 */
export default function OurSpaceTimezoneSync() {
  const token = useSelector((state: RootState) => state.auth.token);
  const isGuest = useSelector((state: RootState) => Boolean(state.auth.user?.isGuestUser));
  // The app language goes along: the movie-night email is written in it.
  const locale = useLocale();
  const [updateTimezone] = useUpdateTimezoneMutation();
  const lastSent = useRef<string | null>(null);

  useEffect(() => {
    if (!ourSpaceEnabled || !token || isGuest) return;
    const timezone = browserTimezone();
    if (!timezone) return;

    const sentFor = `${token}|${timezone}|${locale}`;
    if (lastSent.current === sentFor) return;
    lastSent.current = sentFor;

    updateTimezone({ timezone, locale })
      .unwrap()
      .catch(() => {
        // Not worth bothering the user. Forget it, so the next sign-in or visit sends it again.
        lastSent.current = null;
      });
  }, [token, isGuest, locale, updateTimezone]);

  return null;
}

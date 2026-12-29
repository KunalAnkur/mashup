"use client";

import posthog, { type CaptureResult } from "posthog-js";
import { PostHogProvider as PHProvider, usePostHog } from "posthog-js/react";
import { useEffect, Suspense } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useSelector } from "react-redux";
import { RootState } from "@/lib/store";
import { firstTouchProperties, persistFirstTouchAttribution, registerGlobalProperties } from "@/lib/analytics";

// ============ INITIALIZE POSTHOG ============

/**
 * Drops "Script error." exceptions. That is all a browser reveals about an error thrown in a
 * cross-origin script (Google sign-in on /login, in practice): no message, no stack, nothing to
 * act on. Left in, they bury real issues in Error tracking.
 */
function dropOpaqueScriptErrors(event: CaptureResult | null): CaptureResult | null {
  if (!event || event.event !== "$exception") return event;
  const list = event.properties?.$exception_list as Array<{ value?: string }> | undefined;
  const message = list?.[0]?.value ?? event.properties?.$exception_message;
  return typeof message === "string" && message.trim() === "Script error." ? null : event;
}

if (typeof window !== "undefined") {
  const posthogKey = process.env.NEXT_PUBLIC_POSTHOG_KEY;
  const posthogHost = process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://us.i.posthog.com";

  if (posthogKey) {
    posthog.init(posthogKey, {
      api_host: posthogHost,
      capture_pageview: false, // Manual capture for SPA
      capture_pageleave: true,
      persistence: "localStorage",
      // Error Tracking: uncaught errors and unhandled promise rejections become `$exception`
      // events. Errors React catches in app/error.tsx or app/global-error.tsx don't reach
      // these handlers; those boundaries report them through lib/analytics/errorReporting.ts.
      capture_exceptions: true,
      before_send: dropOpaqueScriptErrors,
      loaded: () => {
        // On every event: which app this is, and where the person first came from
        registerGlobalProperties();

        if (process.env.NODE_ENV === "development") {
          console.log("✅ PostHog initialized with global properties");
        }
      },
    });
  } else if (process.env.NODE_ENV === "development") {
    console.warn("⚠️ PostHog key not set. Add NEXT_PUBLIC_POSTHOG_KEY to .env.local");
  }
}

// ============ PAGE VIEW TRACKER ============

function PostHogPageView() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const ph = usePostHog();

  useEffect(() => {
    if (pathname && ph) {
      const firstTouchAttribution = persistFirstTouchAttribution();
      let url = window.origin + pathname;
      if (searchParams?.toString()) {
        url = url + `?${searchParams.toString()}`;
      }
      
      // Determine page name from pathname
      const pageName = getPageName(pathname);
      
      ph.capture("$pageview", { 
        $current_url: url,
        page: pageName,
        first_touch_source: firstTouchAttribution?.detected_source || undefined,
        first_touch_referring_domain: firstTouchAttribution?.referring_domain || undefined,
        first_touch_is_movmash_landing: firstTouchAttribution?.is_movmash_landing,
      });
      
      if (process.env.NODE_ENV === "development") {
        console.log("📊 [Analytics] $pageview", { page: pageName, url });
      }
    }
  }, [pathname, searchParams, ph]);

  return null;
}

// Helper to get page name from pathname
function getPageName(pathname: string): string {
  if (pathname === "/") return "home";
  if (pathname.startsWith("/room/")) return "room";
  if (pathname.startsWith("/stream")) return "stream";
  if (pathname.startsWith("/sync")) return "sync";
  if (pathname === "/login") return "login";
  if (pathname === "/signup") return "signup";
  return pathname.slice(1) || "unknown";
}

// ============ USER IDENTIFICATION ============

function PostHogUserIdentify() {
  const ph = usePostHog();
  const user = useSelector((state: RootState) => state.auth.user);

  useEffect(() => {
    if (user?.id && ph) {
      ph.identify(user.id, {
        email: user.email,
        name: user.name,
        // Kept from the first time only, so a payment months later still knows its source.
      }, firstTouchProperties());
      
      if (process.env.NODE_ENV === "development") {
        console.log("📊 [Analytics] User identified:", user.id);
      }
    } else if (!user && ph?.get_property("$user_state") === "identified") {
      // Only after somebody signed out. A visitor without an account must stay the same person
      // from one visit to the next, or nobody ever seems to come back.
      ph.reset();
      registerGlobalProperties();
    }
  }, [user, ph]);

  return null;
}

// ============ PROVIDER COMPONENT ============

export function PostHogProvider({ children }: { children: React.ReactNode }) {
  const posthogKey = process.env.NEXT_PUBLIC_POSTHOG_KEY;

  if (!posthogKey) {
    return <>{children}</>;
  }

  return (
    <PHProvider client={posthog}>
      <Suspense fallback={null}>
        <PostHogPageView />
      </Suspense>
      <PostHogUserIdentify />
      {children}
    </PHProvider>
  );
}

// Export posthog instance for direct access if needed
export { posthog };

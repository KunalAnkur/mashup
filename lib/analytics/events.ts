/**
 * 📘 MOVMASH – POSTHOG ANALYTICS EVENTS
 * 
 * Naming rules:
 * - snake_case
 * - past tense (created, started, joined)
 * - result-oriented (not "click")
 */

import posthog from "posthog-js";

// ============ TYPES ============

type PageName = "landing" | "home" | "room" | "stream" | "sync" | "login" | "signup";
type CTAName = "create_room" | "join_room" | "stream" | "sync" | "games" | "play_invite" | "games_start" | "games_setup" | "login" | "signup" | "copy_link";
type RoomType = "stream" | "sync" | "activity";
type VideoSource = "file" | "url" | "screen" | "game";
type UserRole = "host" | "guest";
type InviteMethod = "copy_link" | "whatsapp" | "telegram" | "share_api";
type ErrorArea = "room" | "video_sync" | "upload" | "network" | "auth";
type AuthMethod = "google" | "google_one_tap" | "guest" | "email";
type ProductSurface = "carousel" | "bottom_sheet";
export type UpgradePromptContext =
  | "daily_limit"
  | "room_full"
  | "watch_time_session"
  | "calls"
  | "watch_limit"
  // A locked game picked from inside a room, via the in-room game picker.
  | "games"
  // The crown button in the room.
  | "plans"
  // The free-rooms line on Our space's movie-night ticket (no modal either).
  | "movie_night"
  // Locked resolution on the /stream/screen quality picker. Unlike the others this one has
  // no modal in front of it, so only `upgrade_clicked` ever fires for it.
  | "screen_share_quality";

// In-app sources (where in the app they signed up)
type InAppSource = "landing" | "home" | "room_join" | "stream" | "sync" | "direct" | "invite_link";

// External traffic sources (where they came from)
type ExternalSource = 
  | "reddit" 
  | "tiktok" 
  | "instagram" 
  | "twitter" 
  | "facebook" 
  | "youtube" 
  | "linkedin"
  | "discord"
  | "producthunt"
  | "hackernews"
  | "google_ads"
  | "google_organic"
  | "referral"
  | "email_campaign"
  | "blog"
  | "movmash_landing";

export type SignupSource = InAppSource | ExternalSource | "unknown";

export type AttributionSnapshot = {
  detected_source: SignupSource | null;
  referrer: string;
  referring_domain: string;
  is_internal_referrer?: boolean;
  is_movmash_landing: boolean;
  captured_at: string;
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_content?: string;
  utm_term?: string;
  /** The first page they opened here, without its query. */
  landing_path?: string;
};

const ATTRIBUTION_STORAGE_KEY = "movmash:first_touch_attribution:v1";

// ============ SAFETY CHECK ============

/** Check if PostHog is initialized and ready */
const isPostHogReady = (): boolean => {
  try {
    return typeof window !== "undefined" && 
           !!process.env.NEXT_PUBLIC_POSTHOG_KEY &&
           posthog.__loaded === true;
  } catch {
    return false;
  }
};

/** Safe capture wrapper - won't throw if PostHog isn't ready */
const safeCapture = (event: string, props?: Record<string, any>) => {
  try {
    if (isPostHogReady()) {
      posthog.capture(event, props);
    }
  } catch (e) {
    // Silently fail - analytics should never break the app
    if (process.env.NODE_ENV === "development") {
      console.warn(`[Analytics] Failed to capture ${event}:`, e);
    }
  }
};

// ============ DEV LOGGER ============

const isDev = process.env.NODE_ENV === "development";

const logEvent = (event: string, props?: Record<string, any>) => {
  if (isDev) {
    console.log(`📊 [Analytics] ${event}`, props || "");
  }
};

// ============ GLOBAL PROPERTIES ============

/**
 * Register global properties that will be sent with every event
 * Call this once on app initialization
 */
export const registerGlobalProperties = () => {
  try {
    if (isPostHogReady()) {
      posthog.register({
        app: "movmash",
        platform: "web",
        env: process.env.NODE_ENV,
        ...firstTouchProperties(),
      });
      logEvent("Global properties registered");
    }
  } catch {
    // Silently fail
  }
};

// ============ AUTH EVENTS ============

/** 
 * Get UTM parameters from URL
 * These are automatically captured but we can also grab them manually
 */
const getUTMParams = () => {
  if (typeof window === "undefined") return {};
  
  const params = new URLSearchParams(window.location.search);
  const utm: Record<string, string> = {};
  
  const utmKeys = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"];
  utmKeys.forEach(key => {
    const value = params.get(key);
    if (value) utm[key] = value;
  });
  
  return utm;
};

const getHostnameFromUrl = (url: string): string => {
  try {
    return new URL(url).hostname.toLowerCase();
  } catch {
    return "";
  }
};

const isMovmashLandingReferrer = (referrer: string): boolean => {
  const hostname = getHostnameFromUrl(referrer);
  return hostname === "movmash.com" || hostname === "www.movmash.com";
};

const isInternalReferrer = (referrer: string): boolean => {
  if (typeof window === "undefined" || !referrer) return false;
  const referrerHost = getHostnameFromUrl(referrer);
  const currentHost = window.location.hostname.toLowerCase();
  return !!referrerHost && referrerHost === currentHost;
};

const mapUtmSourceToSignupSource = (utmSource?: string | null): SignupSource | null => {
  if (!utmSource) return null;

  const sourceMap: Record<string, SignupSource> = {
    "reddit": "reddit",
    "tiktok": "tiktok",
    "instagram": "instagram",
    "twitter": "twitter",
    "x": "twitter",
    "facebook": "facebook",
    "fb": "facebook",
    "youtube": "youtube",
    "yt": "youtube",
    "linkedin": "linkedin",
    "discord": "discord",
    "producthunt": "producthunt",
    "product_hunt": "producthunt",
    "hackernews": "hackernews",
    "hn": "hackernews",
    "google": "google_ads",
    "email": "email_campaign",
    "newsletter": "email_campaign",
    "blog": "blog",
    "referral": "referral",
    "movmash": "movmash_landing",
    "movmash_landing": "movmash_landing",
    "landing": "movmash_landing",
  };

  return sourceMap[utmSource.toLowerCase()] || null;
};

const mapReferrerToSignupSource = (referrer: string): SignupSource | null => {
  if (!referrer) return null;

  if (isMovmashLandingReferrer(referrer)) return "movmash_landing";
  if (referrer.includes("reddit.com")) return "reddit";
  if (referrer.includes("tiktok.com")) return "tiktok";
  if (referrer.includes("instagram.com")) return "instagram";
  // t.co is what X puts around every link. Whole names only: "reddit.com" has "t.co" in it, "netflix.com" has "x.com".
  if (/(^|[/.])(twitter\.com|x\.com|t\.co)([/:?]|$)/.test(referrer)) return "twitter";
  if (referrer.includes("facebook.com") || referrer.includes("fb.com")) return "facebook";
  if (referrer.includes("youtube.com") || referrer.includes("youtu.be")) return "youtube";
  if (referrer.includes("linkedin.com")) return "linkedin";
  if (referrer.includes("discord.com") || referrer.includes("discord.gg")) return "discord";
  if (referrer.includes("producthunt.com")) return "producthunt";
  if (referrer.includes("news.ycombinator.com")) return "hackernews";
  // Also google.co.in, google.com.tr and the rest, as an address or as a bare host name.
  if (/(^|[/.])google\.[a-z]{2,3}(\.[a-z]{2})?([/:?]|$)/.test(referrer)) return "google_organic";

  return null;
};

const readStoredAttribution = (): AttributionSnapshot | null => {
  if (typeof window === "undefined") return null;

  try {
    const raw = window.localStorage.getItem(ATTRIBUTION_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as AttributionSnapshot;
  } catch {
    return null;
  }
};

const hasUsefulAttributionSignal = (snapshot: AttributionSnapshot | null): boolean => {
  if (!snapshot) return false;
  const hasUtmSource = !!snapshot.utm_source;
  const hasExternalReferrer = !!snapshot.referrer && !snapshot.is_internal_referrer;
  return !!snapshot.detected_source || hasUtmSource || hasExternalReferrer;
};

/**
 * Persist first-touch attribution once per browser profile.
 * This prevents losing attribution after internal route changes (e.g. / -> /login).
 */
export const persistFirstTouchAttribution = (): AttributionSnapshot | null => {
  if (typeof window === "undefined") return null;

  const params = new URLSearchParams(window.location.search);
  const utmSource = params.get("utm_source")?.toLowerCase() || "";
  const utmMedium = params.get("utm_medium") || undefined;
  const utmCampaign = params.get("utm_campaign") || undefined;
  const utmContent = params.get("utm_content") || undefined;
  const utmTerm = params.get("utm_term") || undefined;
  const referrer = document.referrer || "";
  const internalReferrer = isInternalReferrer(referrer);
  // movmash.com adds `via` to its links into the app: the site people came to it from, which
  // the browser forgets on the way here (spotlight, AppLinkTracking).
  const via = params.get("via")?.toLowerCase().slice(0, 100) || "";
  const referringDomain = via || getHostnameFromUrl(referrer);
  const detectedSource =
    mapUtmSourceToSignupSource(utmSource) ||
    mapReferrerToSignupSource(via) ||
    mapReferrerToSignupSource(referrer);

  const candidateSnapshot: AttributionSnapshot = {
    detected_source: detectedSource,
    referrer,
    referring_domain: referringDomain,
    is_internal_referrer: internalReferrer,
    is_movmash_landing: isMovmashLandingReferrer(referrer),
    captured_at: new Date().toISOString(),
    utm_source: utmSource || undefined,
    utm_medium: utmMedium,
    utm_campaign: utmCampaign,
    utm_content: utmContent,
    utm_term: utmTerm,
    landing_path: window.location.pathname,
  };

  const existing = readStoredAttribution();
  const shouldReplace =
    !existing ||
    (!hasUsefulAttributionSignal(existing) && hasUsefulAttributionSignal(candidateSnapshot));

  if (!shouldReplace) return existing;

  try {
    window.localStorage.setItem(ATTRIBUTION_STORAGE_KEY, JSON.stringify(candidateSnapshot));
  } catch {
    // Ignore storage write failures (private mode, quota, etc.)
  }

  return candidateSnapshot;
};

/** Where this person first came from, in the names every event carries. */
export const firstTouchProperties = (): Record<string, string> => {
  const first = persistFirstTouchAttribution();
  if (!first) return {};
  const all = {
    // Something for everybody, so that a list by source has no unexplained gap.
    first_touch_source: first.detected_source || first.utm_source || first.referring_domain || "direct",
    first_touch_referring_domain: first.referring_domain,
    first_touch_utm_source: first.utm_source,
    first_touch_utm_medium: first.utm_medium,
    first_touch_utm_campaign: first.utm_campaign,
    first_touch_utm_content: first.utm_content,
    first_touch_landing_path: first.landing_path,
  };
  return Object.fromEntries(Object.entries(all).filter((entry): entry is [string, string] => Boolean(entry[1])));
};

/**
 * Automatically detect signup source from UTM params or referrer
 * Use this when you want to auto-detect external traffic source
 * 
 * @example
 * trackSignup("google", detectSignupSource() || "direct")
 */
export const detectSignupSource = (): SignupSource | null => {
  if (typeof window === "undefined") return null;
  
  const params = new URLSearchParams(window.location.search);
  const utmSource = params.get("utm_source")?.toLowerCase();
  const referrer = document.referrer?.toLowerCase() || "";
  
  // Check UTM source first (most reliable)
  const utmDetected = mapUtmSourceToSignupSource(utmSource);
  if (utmDetected) return utmDetected;
  
  // Fallback: check referrer URL
  const referrerDetected = mapReferrerToSignupSource(referrer);
  if (referrerDetected) return referrerDetected;

  // Final fallback: use first-touch snapshot if it was captured earlier
  const storedAttribution = readStoredAttribution();
  if (storedAttribution?.detected_source) return storedAttribution.detected_source;
  
  return null; // Could not detect
};

/** 
 * Track when a user signs up
 * @param method - Authentication method used (google, email, guest, etc.)
 * @param inAppSource - Where in the app they signed up (home, direct, room_join, etc.)
 * 
 * SMART DETECTION:
 * - First checks UTM params and referrer for external source (reddit, tiktok, etc.)
 * - If external source found → uses that as signup_source
 * - If no external source → uses inAppSource as signup_source
 * 
 * PROPERTIES SENT:
 * - signup_source: Final source (external > in-app)
 * - in_app_location: Where in the app they signed up (always sent)
 * - utm_* params: All UTM parameters from URL
 * 
 * @example
 * // User comes from Reddit → signup_source: "reddit", in_app_location: "home"
 * trackSignup("google", "home")
 * 
 * // Direct visit → signup_source: "home", in_app_location: "home"  
 * trackSignup("google", "home")
 * 
 * // Joining a room → signup_source: "room_join", in_app_location: "room_join"
 * trackSignup("guest", "room_join")
 */
export const trackSignup = (
  method: AuthMethod, 
  inAppSource: SignupSource = "unknown"
) => {
  const firstTouchAttribution = persistFirstTouchAttribution();
  const utmParams = getUTMParams();
  const currentReferrer = document.referrer || "";
  const currentReferringDomain = getHostnameFromUrl(currentReferrer);
  
  // Priority: External source (UTM/referrer) > In-app source > "unknown"
  // This way if user comes from Reddit but signs up on home page,
  // we capture "reddit" not "home"
  const externalSource = detectSignupSource();
  const finalSource = externalSource || inAppSource;
  
  safeCapture("user_signed_up", { 
    method,
    signup_source: finalSource,
    in_app_location: inAppSource, // Also track where in app they signed up
    detected_external_source: externalSource || "none",
    current_referrer: currentReferrer || undefined,
    current_referring_domain: currentReferringDomain || undefined,
    first_touch_source: firstTouchAttribution?.detected_source || undefined,
    first_touch_referrer: firstTouchAttribution?.referrer || undefined,
    first_touch_referring_domain: firstTouchAttribution?.referring_domain || undefined,
    first_touch_is_movmash_landing: firstTouchAttribution?.is_movmash_landing,
    ...utmParams, // Include UTM params for attribution
  });
  logEvent("user_signed_up", { 
    method, 
    signup_source: finalSource, 
    in_app_location: inAppSource, 
    detected_external_source: externalSource || "none",
    current_referrer: currentReferrer || undefined,
    current_referring_domain: currentReferringDomain || undefined,
    first_touch_source: firstTouchAttribution?.detected_source || undefined,
    first_touch_referrer: firstTouchAttribution?.referrer || undefined,
    first_touch_referring_domain: firstTouchAttribution?.referring_domain || undefined,
    first_touch_is_movmash_landing: firstTouchAttribution?.is_movmash_landing,
    ...utmParams 
  });
  
  // Debug info in development
  if (isDev) {
    console.group("🔍 [Analytics] Signup Tracking");
    console.log("Method:", method);
    console.log("Signup Source (final):", finalSource);
    console.log("In-App Location:", inAppSource);
    console.log("External Source Detected:", detectSignupSource() || "none");
    console.log("Current Referrer:", currentReferrer || "none");
    console.log("Current Referring Domain:", currentReferringDomain || "none");
    console.log("First-Touch Attribution:", firstTouchAttribution || "none");
    console.log("UTM Params:", utmParams);
    console.log("Full Event Data:", {
      method,
      signup_source: finalSource,
      in_app_location: inAppSource,
      detected_external_source: externalSource || "none",
      current_referrer: currentReferrer || undefined,
      current_referring_domain: currentReferringDomain || undefined,
      first_touch_source: firstTouchAttribution?.detected_source || undefined,
      first_touch_referrer: firstTouchAttribution?.referrer || undefined,
      first_touch_referring_domain: firstTouchAttribution?.referring_domain || undefined,
      first_touch_is_movmash_landing: firstTouchAttribution?.is_movmash_landing,
      ...utmParams
    });
    console.groupEnd();
  }
};

/** Track when a user logs in */
export const trackLogin = (method: AuthMethod) => {
  safeCapture("user_logged_in", { method });
  logEvent("user_logged_in", { method });
};

/** Track returning user */
export const trackUserReturned = (daysSinceLast: number) => {
  safeCapture("user_returned", { days_since_last: daysSinceLast });
  logEvent("user_returned", { days_since_last: daysSinceLast });
};

// ============ PAGE / ENTRY EVENTS ============

/** Track page view with custom page name */
export const trackPageViewed = (page: PageName) => {
  safeCapture("page_viewed", { page });
  logEvent("page_viewed", { page });
};

/** Track CTA button clicks */
export const trackCTAClicked = (cta: CTAName, additionalProps?: Record<string, any>) => {
  safeCapture("cta_clicked", { cta, ...additionalProps });
  logEvent("cta_clicked", { cta, ...additionalProps });
};

// ============ ROOM FLOW EVENTS ⭐⭐⭐ ============

/** Track room creation - CRITICAL */
export const trackRoomCreated = (
  roomId: string,
  roomType: RoomType,
  source: VideoSource,
  entryPoint: string = "home",
  gameId?: string,
) => {
  safeCapture("room_created", {
    game_id: gameId,
    room_id: roomId,
    room_type: roomType,
    source,
    entry_point: entryPoint,
  });
  logEvent("room_created", { room_id: roomId, room_type: roomType, source, entry_point: entryPoint });
};

/** Track room joined */
export const trackRoomJoined = (
  roomId: string,
  role: UserRole,
  participantsCount?: number
) => {
  safeCapture("room_joined", {
    room_id: roomId,
    role,
    participants_count: participantsCount,
  });
  logEvent("room_joined", { room_id: roomId, role, participants_count: participantsCount });
};

/** Track room left */
export const trackRoomLeft = (roomId: string, durationSec: number) => {
  safeCapture("room_left", {
    room_id: roomId,
    duration_sec: durationSec,
  });
  logEvent("room_left", { room_id: roomId, duration_sec: durationSec });
};

// ============ GAME FLOW EVENTS ============

/*
 * Why these live here and not in each game
 * ----------------------------------------
 * A game is a separate package that must stay portable — `check-boundaries.mjs` allows
 * it React, the SDK and the client types, and nothing else. It cannot import PostHog,
 * and it should not: which analytics vendor the platform uses is not a game's business.
 *
 * So the lifecycle below is recorded by the surface that hosts the game, which means a
 * new game is measured the day it is registered, with no analytics work of its own.
 * `trackGameEvent` is the escape hatch for the things only a particular game knows —
 * see `AnalyticsPort` in the SDK.
 *
 * `game_id` is on all of them. Without it every game is one undifferentiated blob and
 * the only question you can answer is "do people play games", which nobody is asking.
 */

interface GameContextProps {
  gameId: string;
  roomId: string | null;
  isHost: boolean;
}

const gameProps = ({ gameId, roomId, isHost }: GameContextProps) => ({
  game_id: gameId,
  room_id: roomId,
  role: isHost ? "host" : ("guest" as UserRole),
  // Alone on the public page (/play), or in a room.
  mode: roomId ? "room" : "alone",
});

/**
 * The game's surface is up.
 *
 * Not the same as playing it: a session can sit waiting for a second player, and a
 * game that needs a file has not been given one yet. The gap between this and
 * `game_started` is the drop-off worth watching.
 */
export const trackGameOpened = (context: GameContextProps) => {
  safeCapture("game_opened", gameProps(context));
  logEvent("game_opened", gameProps(context));
};

/**
 * The host is no longer alone in a room with a game: the invitation worked.
 *
 * Told by the host, not the partner, because the partner is somebody else to PostHog and a
 * funnel follows one person.
 */
export const trackGamePartnerJoined = (context: GameContextProps) => {
  safeCapture("game_partner_joined", gameProps(context));
  logEvent("game_partner_joined", gameProps(context));
};

/** The session went active — people are actually playing. */
export const trackGameStarted = (context: GameContextProps) => {
  safeCapture("game_started", gameProps(context));
  logEvent("game_started", gameProps(context));
};

/**
 * The game is over, or this person has gone.
 *
 * `reason` separates "played it through" from "closed the tab two seconds in", which
 * a duration alone cannot: both can be short.
 */
export const trackGameEnded = (
  context: GameContextProps,
  reason: "finished" | "left",
  durationSec: number,
  /** True when they never got as far as playing. */
  neverStarted: boolean,
) => {
  const props = {
    ...gameProps(context),
    reason,
    duration_sec: durationSec,
    never_started: neverStarted,
  };
  safeCapture("game_ended", props);
  logEvent("game_ended", props);
};

/**
 * Something only this game knows — which cartridge you picked, which difficulty.
 *
 * Deliberately one event name with the game's own name as a property, rather than
 * letting a game mint event names directly. A game inventing `nes_cartridge_loaded`
 * would put a new row in every PostHog list for everyone forever, and nothing here
 * could stop it; this keeps the schema bounded and still lets you break down by
 * `game_id` and `action`.
 */
export const trackGameEvent = (
  context: GameContextProps,
  action: string,
  additionalProps?: Record<string, string | number | boolean | null>,
) => {
  const props = { ...gameProps(context), action, ...additionalProps };
  safeCapture("game_event", props);
  logEvent("game_event", props);
};

// ============ VIDEO FLOW EVENTS ============

/** Track video source selection */
export const trackVideoSourceSelected = (roomId: string, source: VideoSource) => {
  safeCapture("video_source_selected", {
    room_id: roomId,
    source,
  });
  logEvent("video_source_selected", { room_id: roomId, source });
};

/** Track video started playing */
export const trackVideoStarted = (
  roomId: string,
  source: VideoSource,
  isHost: boolean
) => {
  safeCapture("video_started", {
    room_id: roomId,
    source,
    is_host: isHost,
  });
  logEvent("video_started", { room_id: roomId, source, is_host: isHost });
};

/** Track sync started - CRITICAL */
export const trackSyncStarted = (roomId: string, latencyMs?: number) => {
  safeCapture("sync_started", {
    room_id: roomId,
    latency_ms: latencyMs,
  });
  logEvent("sync_started", { room_id: roomId, latency_ms: latencyMs });
};

/** Track sync error */
export const trackSyncError = (
  roomId: string,
  reason: "desync" | "timeout" | "network" | "unknown"
) => {
  safeCapture("sync_error", {
    room_id: roomId,
    reason,
  });
  logEvent("sync_error", { room_id: roomId, reason });
};

/** Track video buffering */
export const trackVideoBuffering = (roomId: string, durationMs: number) => {
  safeCapture("video_buffering", {
    room_id: roomId,
    duration_ms: durationMs,
  });
  logEvent("video_buffering", { room_id: roomId, duration_ms: durationMs });
};

// ============ SHARING / VIRAL EVENTS ============

/** A GIF was sent in a room's chat: one of the popular ones, or found with a word. */
export const trackGifSent = (from: "popular" | "search") => {
  safeCapture("gif_sent", { from });
  logEvent("gif_sent", { from });
};

/** Track room link copied */
export const trackRoomLinkCopied = (roomId: string) => {
  safeCapture("room_link_copied", { room_id: roomId });
  logEvent("room_link_copied", { room_id: roomId });
};

/** Track invite sent */
export const trackInviteSent = (roomId: string, method: InviteMethod) => {
  safeCapture("invite_sent", {
    room_id: roomId,
    method,
  });
  logEvent("invite_sent", { room_id: roomId, method });
};

/**
 * Track the invite prompt opening for a host who is alone in a new room. The denominator
 * for `room_link_copied` and `invite_sent`: without it there is no telling whether hosts
 * ignore the prompt or never saw it.
 */
export const trackInvitePromptShown = (roomId: string) => {
  safeCapture("invite_prompt_shown", { room_id: roomId });
  logEvent("invite_prompt_shown", { room_id: roomId });
};

// ============ PRODUCT EVENTS ============

/** Track when a room-page product link is opened */
export const trackProductOpened = ({
  roomId,
  productId,
  productName,
  productCategory,
  productPrice,
  productBadge,
  productHref,
}: {
  roomId?: string | null;
  productId: string;
  productName: string;
  productCategory?: string;
  productPrice?: string;
  productBadge?: string;
  productHref: string;
}) => {
  const eventProps = {
    page: "room",
    room_id: roomId || undefined,
    product_id: productId,
    product_name: productName,
    product_category: productCategory,
    product_price: productPrice,
    product_badge: productBadge,
    product_href: productHref,
    destination_domain: getHostnameFromUrl(productHref) || undefined,
  };

  safeCapture("product_opened", eventProps);
  logEvent("product_opened", eventProps);
};

// ============ HOME DISCOVER CAROUSEL EVENTS ============

/**
 * The carousel mixes five kinds of content on purpose, and the only way to know whether
 * that mix earns its place is to compare them like for like. Both events carry the same
 * shape so `clicked / viewed` divides cleanly by category, by position, and by slide.
 *
 * `position` is where the slide actually landed after the sort, not the order it was
 * authored in — the interesting question is what the top of the carousel is worth
 * against the fourth slot, and that is what decides whether eight slides is too many.
 */
type DiscoverEventProps = {
  slideId: string;
  category: string;
  /** 0-based, after ordering. */
  position: number;
  /** What pressing it does: game, watch, link. */
  action: string;
  /** True while the slide is inside its boost window. */
  boosted?: boolean;
};

const discoverProps = ({ slideId, category, position, action, boosted }: DiscoverEventProps) => ({
  page: "home",
  surface: "discover_carousel",
  slide_id: slideId,
  slide_category: category,
  slide_position: position,
  slide_action: action,
  boosted: boosted ?? false,
});

/**
 * A slide reached the front of the carousel.
 *
 * Fired once per slide per page view. Autoplay would otherwise report a view every six
 * seconds for as long as a tab is left open, which would bury the click-through rate
 * under whoever walked away from their desk.
 */
export const trackDiscoverSlideViewed = (props: DiscoverEventProps) => {
  const eventProps = discoverProps(props);
  safeCapture("discover_slide_viewed", eventProps);
  logEvent("discover_slide_viewed", eventProps);
};

/** Somebody pressed a slide's button. */
export const trackDiscoverSlideClicked = (props: DiscoverEventProps) => {
  const eventProps = discoverProps(props);
  safeCapture("discover_slide_clicked", eventProps);
  logEvent("discover_slide_clicked", eventProps);
};

// ============ WATCH LIMIT / UPGRADE FUNNEL EVENTS ============

/** Track when a user's daily free watch-time limit actually stops playback */
export const trackDailyLimitReached = (
  roomId: string,
  remainingMinutes: number,
  limit: number
) => {
  safeCapture("daily_limit_reached", {
    room_id: roomId,
    remaining_minutes: remainingMinutes,
    limit,
  });
  logEvent("daily_limit_reached", { room_id: roomId, remaining_minutes: remainingMinutes, limit });
};

/**
 * Track the one-shot low-minutes nudge. Separate from `upgrade_modal_shown` on purpose: this
 * fires before playback is affected, so it is the top of the funnel that `daily_limit_reached`
 * sits at the bottom of — pairing the two is how the threshold gets tuned.
 */
export const trackWatchLimitNudgeShown = (
  roomId: string | null,
  remainingMinutes: number,
  limit: number
) => {
  safeCapture("watch_limit_nudge_shown", {
    room_id: roomId || undefined,
    remaining_minutes: remainingMinutes,
    limit,
  });
  logEvent("watch_limit_nudge_shown", {
    room_id: roomId,
    remaining_minutes: remainingMinutes,
    limit,
  });
};

/** Track any upgrade-prompt modal being shown, tagged by which flow triggered it */
export const trackUpgradeModalShown = (context: UpgradePromptContext, roomId?: string | null) => {
  safeCapture("upgrade_modal_shown", {
    context,
    room_id: roomId || undefined,
  });
  logEvent("upgrade_modal_shown", { context, room_id: roomId });
};

/** Track the upgrade CTA being clicked, tagged by which flow triggered it. Shares
 *  UpgradePromptContext with trackUpgradeModalShown so shown→clicked is a real funnel. */
export const trackUpgradeClicked = (
  context: UpgradePromptContext,
  roomId?: string | null,
  /** The plan the button opened, when the prompt offered one rather than the price list. */
  planSlug?: string
) => {
  safeCapture("upgrade_clicked", {
    context,
    room_id: roomId || undefined,
    plan_slug: planSlug,
  });
  logEvent("upgrade_clicked", { context, room_id: roomId, plan_slug: planSlug });
};

// ============ CANCEL FLOW EVENTS ============

/**
 * The cancel flow, end to end: opened, the reason given, the save offer shown, and what the
 * subscriber did with it. `reason` is one of the flow's fixed keys, so churn can be split by
 * cause; any free text they add travels to guardian with the cancellation, not to PostHog.
 */
export type CancelReason =
  | "together"
  | "not_using"
  | "price"
  | "technical"
  | "missing_feature"
  | "other";
export type RetentionOfferKind = "pause" | "free_month";

export const trackCancelFlowStarted = (planSlug?: string) => {
  safeCapture("cancel_flow_started", { plan_slug: planSlug });
  logEvent("cancel_flow_started", { plan_slug: planSlug });
};

export const trackRetentionOfferShown = (offer: RetentionOfferKind, reason: CancelReason) => {
  safeCapture("retention_offer_shown", { offer, reason });
  logEvent("retention_offer_shown", { offer, reason });
};

export const trackRetentionOfferAccepted = (
  offer: RetentionOfferKind,
  reason: CancelReason,
  months: number
) => {
  safeCapture("retention_offer_accepted", { offer, reason, months });
  logEvent("retention_offer_accepted", { offer, reason, months });
};

export const trackSubscriptionCancelled = (reason: CancelReason | null, planSlug?: string) => {
  safeCapture("subscription_cancelled", { reason: reason ?? undefined, plan_slug: planSlug });
  logEvent("subscription_cancelled", { reason, plan_slug: planSlug });
};

// ============ CHECKOUT EVENTS ============

/**
 * `upgrade_clicked` says someone wanted a plan; these three say what became of it. Without
 * them the only trace of a sale in PostHog was a pageview of /pricing/success, which cannot
 * say which plan was bought or how many people left for Dodo and never came back.
 *
 * The plan is remembered across the trip to Dodo's hosted page in sessionStorage, because
 * the return URL carries a status and nothing about what was in the cart.
 */
const CHECKOUT_PLAN_STORAGE_KEY = "movmash_checkout_plan";

const readCheckoutPlan = (): string | undefined => {
  if (typeof window === "undefined") return undefined;
  try {
    return window.sessionStorage.getItem(CHECKOUT_PLAN_STORAGE_KEY) || undefined;
  } catch {
    return undefined;
  }
};

const clearCheckoutPlan = () => {
  try {
    window.sessionStorage.removeItem(CHECKOUT_PLAN_STORAGE_KEY);
  } catch {
    // Storage unavailable (private mode) — nothing to clear.
  }
};

/**
 * Track a checkout session being opened, just before the redirect to Dodo.
 *
 * `entry` is how the buyer got to the button: `plan_link` when a link that already named
 * the plan started it for them (the landing page's pricing cards), `pricing_page` when
 * they pressed it themselves.
 */
export const trackCheckoutStarted = (
  planSlug: string,
  entry: "pricing_page" | "plan_link" = "pricing_page",
) => {
  try {
    window.sessionStorage.setItem(CHECKOUT_PLAN_STORAGE_KEY, planSlug);
  } catch {
    // The event still fires; only the plan on the return leg is lost.
  }
  safeCapture("checkout_started", { plan_slug: planSlug, entry });
  logEvent("checkout_started", { plan_slug: planSlug, entry });
};

/**
 * Track the buyer landing back on /pricing/success. `status` is Dodo's own word for the
 * payment, so a still-processing return can be told apart from a settled one.
 */
export const trackCheckoutCompleted = (status: string) => {
  const planSlug = readCheckoutPlan();
  // A refresh of the success page must not count as a second sale.
  if (!planSlug) return;
  clearCheckoutPlan();
  safeCapture("checkout_completed", { plan_slug: planSlug, status: status || undefined });
  logEvent("checkout_completed", { plan_slug: planSlug, status });
};

/** Track the buyer landing on /pricing/failure — a declined or abandoned payment. */
export const trackCheckoutFailed = (status?: string) => {
  const planSlug = readCheckoutPlan();
  if (!planSlug) return;
  clearCheckoutPlan();
  safeCapture("checkout_failed", { plan_slug: planSlug, status: status || undefined });
  logEvent("checkout_failed", { plan_slug: planSlug, status });
};

// ============ OUR SPACE EVENTS ============

/**
 * Our space (couples). Most of these fire from lib/store/ourSpaceAnalytics.ts when the server
 * accepts the change, so a refused or failed request is never counted. No titles, answers,
 * names or emails are sent: only what kind of thing happened.
 */
type OurSpaceEventProps = {
  our_space_invite_created: { channel: "email" | "link" };
  our_space_invite_viewed: { state: string; signed_in: boolean };
  /** `via`: the invite page, or a room (the link card, or its Accept on the Our space page). */
  our_space_linked: { restored: boolean; via: "invite" | "room" };
  /** "Link with Theo" in a room's chat or People tab. */
  our_space_room_link_requested: { from: "chat" | "people" };
  /** "Not now" on the first card (`ask`) or on "Maya wants to link with you" (`asked`). */
  our_space_room_link_dismissed: { step: "ask" | "asked" };
  /** "Save moment" in a room: `minute` = read from the player, typed in, or skipped. */
  our_space_moment_saved: { source: string; minute: "player" | "typed" | "skipped" };
  our_space_moment_undone: Record<string, never>;
  /** "Name it" in a room (or the pencil in the closing window). */
  our_space_night_named: { from_list: boolean };
  /** The closing window on Leave: left (called "our_space" until 2026-12-30), or stayed in the room. */
  our_space_night_closed: { choice: "leave" | "stay" };
  our_space_unlinked: Record<string, never>;
  our_space_cover_changed: { cover: string };
  our_space_memory_added: { kind: string; has_photo: boolean };
  our_space_memory_deleted: Record<string, never>;
  our_space_title_added: { source: string };
  our_space_title_picked: Record<string, never>;
  our_space_title_watched: { source: string };
  our_space_date_added: { kind: string };
  our_space_movie_night_planned: { from_list: boolean };
  our_space_movie_night_cancelled: Record<string, never>;
  our_space_question_asked: { from_idea: boolean };
  our_space_question_answered: { completed: boolean };
  /** A room is being started from Our space: the Watch together menu, or a title's Watch now. */
  our_space_watch_started: { via: "menu" | "title"; source: string };
  /** Going into the room the partner is in. */
  our_space_partner_joined: { via: "live" | "bell" | "ticket" | "tabbar" };
};

export type OurSpaceEvent = keyof OurSpaceEventProps;

export const trackOurSpace = <E extends OurSpaceEvent>(event: E, props: OurSpaceEventProps[E]) => {
  safeCapture(event, props);
  logEvent(event, props);
};

// ============ ERROR TRACKING ============

/** Track errors - use this for important errors */
export const trackError = (area: ErrorArea, message: string, additionalProps?: Record<string, any>) => {
  safeCapture("error_occurred", {
    area,
    message,
    ...additionalProps,
  });
  logEvent("error_occurred", { area, message, ...additionalProps });
};

// ============ UTILITY ============

/** Identify user (call after login/signup) */
export const identifyUser = (userId: string, traits?: Record<string, any>) => {
  try {
    if (isPostHogReady()) {
      posthog.identify(userId, traits);
      logEvent("User identified", { userId, ...traits });
    }
  } catch {
    // Silently fail
  }
};

/** Reset user (call on logout) */
export const resetUser = () => {
  try {
    if (isPostHogReady()) {
      posthog.reset();
      logEvent("User reset");
    }
  } catch {
    // Silently fail
  }
};

// ============ TEST UTILITIES ============

/**
 * Test signup tracking with different sources
 * Use this in browser console to test
 * 
 * @example
 * // In browser console:
 * window.testSignup() // Shows current state
 * window.testSignup('reddit') // Shows test URL for reddit
 */
export const testSignupTracking = (source?: string) => {
  if (typeof window === "undefined") {
    console.warn("Test utilities only work in browser");
    return;
  }
  
  console.group("🧪 Testing Signup Tracking");
  
  // Test current URL detection
  const currentSource = detectSignupSource();
  const firstTouchAttribution = persistFirstTouchAttribution();
  const utmParams = getUTMParams();
  
  console.log("📍 Current URL:", window.location.href);
  console.log("🔍 Detected Source:", currentSource || "none (no UTM/referrer)");
  console.log("📊 UTM Params:", Object.keys(utmParams).length > 0 ? utmParams : "none");
  console.log("🔗 Referrer:", document.referrer || "none");
  console.log("💾 First Touch Attribution:", firstTouchAttribution || "none");
  
  // Show all test URLs
  const testSources = ["movmash", "reddit", "tiktok", "instagram", "twitter", "facebook", "youtube"];
  console.log("\n📝 Test URLs (copy & open in new tab, then signup):");
  testSources.forEach(s => {
    const testUrl = `${window.location.origin}${window.location.pathname}?utm_source=${s}`;
    console.log(`  ${s.padEnd(10)} → ${testUrl}`);
  });
  
  if (source) {
    const testUrl = `${window.location.origin}${window.location.pathname}?utm_source=${source}`;
    console.log(`\n✅ Test URL for "${source}":`);
    console.log(`   ${testUrl}`);
    console.log(`\n👉 Copy above URL, open in new tab, then signup!`);
    console.log(`   After signup, check PostHog Live Events for signup_source: "${source}"`);
  } else {
    console.log("\n💡 Tip: Call testSignup('reddit') to get a specific test URL");
  }
  
  console.groupEnd();
  
  return {
    currentSource,
    firstTouchAttribution,
    utmParams,
    referrer: document.referrer,
    testUrls: testSources.reduce((acc, s) => {
      acc[s] = `${window.location.origin}${window.location.pathname}?utm_source=${s}`;
      return acc;
    }, {} as Record<string, string>)
  };
};

/**
 * Simulate signup event (for testing only)
 * WARNING: This creates a test event in PostHog
 * 
 * @example
 * // In browser console:
 * window.simulateSignup('guest', 'reddit')
 */
export const simulateSignup = (method: AuthMethod = "guest", source?: SignupSource) => {
  if (process.env.NODE_ENV === "production") {
    console.warn("⚠️ simulateSignup should not be used in production!");
    return;
  }
  
  console.group("🧪 Simulating Signup Event");
  console.log("Method:", method);
  console.log("Source:", source || "direct");
  
  trackSignup(method, source || "direct");
  
  console.log("✅ Test event sent to PostHog!");
  console.log("\n📊 How to check in PostHog:");
  console.log("1. Go to: https://app.posthog.com/events");
  console.log("2. Look for 'user_signed_up' event");
  console.log("3. Click on the event → Check Properties");
  console.log("4. You should see: signup_source =", source || "direct");
  console.log("\n💡 Or create a Breakdown:");
  console.log("   Insights → New Insight → Trends");
  console.log("   Event: user_signed_up");
  console.log("   Breakdown → Event properties → signup_source");
  console.groupEnd();
};

// ============ EXPORT ALL ============

export const analytics = {
  // Global
  registerGlobalProperties,
  
  // Auth
  trackSignup,
  trackLogin,
  trackUserReturned,
  
  // Pages
  trackPageViewed,
  trackCTAClicked,
  
  // Room
  trackRoomCreated,
  trackRoomJoined,
  trackRoomLeft,
  
  // Video
  trackVideoSourceSelected,
  trackVideoStarted,
  trackSyncStarted,
  trackSyncError,
  trackVideoBuffering,
  
  // Sharing
  trackRoomLinkCopied,
  trackInviteSent,
  trackInvitePromptShown,

  // Products
  trackProductOpened,

  // Home discover carousel
  trackDiscoverSlideViewed,
  trackDiscoverSlideClicked,

  // Checkout
  trackCheckoutStarted,
  trackCheckoutCompleted,
  trackCheckoutFailed,

  // Our space
  trackOurSpace,

  // Error
  trackError,
  
  // User
  identifyUser,
  resetUser,
  
  // Test utilities (dev only)
  testSignupTracking,
  simulateSignup,
  detectSignupSource,
  persistFirstTouchAttribution,
};

export default analytics;

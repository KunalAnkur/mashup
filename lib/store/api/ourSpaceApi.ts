import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

/**
 * Our space (couples) in guardian: /api/v1/our-space.
 *
 * Every route answers 404 while guardian's OUR_SPACE_ENABLED is off, so call these only when
 * `constants.common.ourSpaceEnabled` is on too. Errors come back as
 * `{ message, data: { type, message } }`; switch on `data.type` (e.g. "NOT_LINKED"), never on
 * the English message. `ourSpaceErrorType` reads it.
 */

const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8989";

export interface OurSpaceStatus {
  linked: boolean;
  couple_id: string | null;
  /** The bell's count. */
  unread_count: number;
}

export interface TimezoneResult {
  timezone: string;
  /** False when guardian already had this timezone. */
  changed: boolean;
}

export interface OurSpaceInvite {
  id: string;
  channel: "email" | "link" | "room";
  email: string | null;
  /** The same link every time it is asked for; null only if guardian can't open it any more. */
  url: string | null;
  expires_at: string;
  created_at: string;
}

export interface OurSpaceMember {
  id: string;
  name: string;
  /** Own Our space photo when set, otherwise the Google photo, otherwise null. */
  photo_url: string | null;
  photo_thumb_url: string | null;
  has_own_photo: boolean;
  timezone: string | null;
  is_inviter: boolean;
}

export type TogetherSource = "file" | "screen" | "youtube" | "url" | "game";

/** Who is in a room right now. guardian forgets a room ~2.5 min after its last heartbeat. */
export interface OurSpaceLive {
  partner: { room_id: string; source_type: TogetherSource | null; title: string | null; since: string } | null;
  /** This account in a room (another tab or device). */
  me: { room_id: string } | null;
  /** Both in the same room. */
  together: boolean;
}

export interface OurSpaceStreak {
  current: number;
  best: number;
  /** "YYYY-MM-DD" on the couple's clock (the inviter's timezone). */
  today: string;
  today_seconds: number;
  today_done: boolean;
  goal_seconds: number;
  /** When today ends on the couple's clock. */
  ends_at: string;
  /** Monday to Sunday of this week. */
  week: { day: string; done: boolean }[];
}

export interface OurSpaceMemory {
  id: string;
  kind: "film_night" | "game_night" | "moment_group" | "question" | "day_together" | "other";
  /** What one of them typed; null = not named yet. */
  title: string | null;
  /** What was on: the YouTube or file title, the game. */
  auto_title: string | null;
  source_type: TogetherSource | null;
  seconds: number | null;
  /** "YYYY-MM-DD". */
  happened_on: string;
  /** Who added it by hand; null = a night Movmash saved. Missing from an older guardian. */
  created_by?: string | null;
  /** One of our paintings, when there is no photo. */
  art_key?: MemoryArt | null;
  /** A film night added by hand. */
  place?: MemoryPlace | null;
  /** The added photo, signed links that last about an hour. */
  photo_url?: string | null;
  photo_thumb_url?: string | null;
}

/** What "Add a memory" can make. */
export type AddedMemoryKind = "day_together" | "film_night" | "other";
export type MemoryPlace = "cinema" | "home";
/** Our paintings, in the order the window shows them. */
export const MEMORY_ART = ["visit", "couch", "cinema", "hero", "memory"] as const;
export type MemoryArt = (typeof MEMORY_ART)[number];

export interface AddMemoryInput {
  kind: AddedMemoryKind;
  title: string;
  happened_on: string;
  art_key?: MemoryArt | null;
  photo_upload_id?: string | null;
  place?: MemoryPlace | null;
}

export type OurSpaceNotificationType =
  | "link_accepted"
  | "partner_unlinked"
  | "partner_watching"
  | "streak_at_risk"
  | "partner_added_title"
  | "partner_added_date"
  | "date_soon"
  | "partner_added_memory";

export type ImportantDateKind = "birthday" | "anniversary" | "visit" | "custom";
export type HolidayKey = "new_year" | "valentines";

/** One calendar page ("Coming up for us"). */
export interface ImportantDateView {
  /** "d:<id>" for stored days, the holiday's key for New Year's Eve and Valentine's Day. */
  key: string;
  id: string | null;
  kind: ImportantDateKind | "holiday";
  holiday: HolidayKey | null;
  title: string | null;
  emoji: string | null;
  month: number;
  day: number;
  year: number | null;
  repeats_yearly: boolean;
  /** Birthdays: whose it is. */
  owner_id: string | null;
  created_by: string | null;
  /** "YYYY-MM-DD", the next time it comes on the viewer's clock. */
  occurs_on: string;
  /** Anniversary with a year: "2 years of us". */
  years: number | null;
  /** When the day was set: the visit bar fills from here. */
  set_at: string | null;
  can_edit: boolean;
}

export interface DatesOverview {
  items: ImportantDateView[];
  hidden: Record<HolidayKey, boolean>;
  count: number;
}

export interface DateInput {
  month: number;
  day: number;
  year?: number | null;
  title?: string | null;
  emoji?: string | null;
  repeats_yearly?: boolean;
}

/** How a title will be watched. `none` = "Decide later" ("Needs a source"). */
export type WatchlistSource = "url" | "youtube" | "file" | "screen" | "none";

export interface WatchlistItem {
  id: string;
  title: string;
  source_type: WatchlistSource;
  url: string | null;
  thumbnail_url: string | null;
  /** file only: only the name, size and length are kept; the file never leaves the computer. */
  file_name: string | null;
  file_size: number | null;
  duration_seconds: number | null;
  /** Whose computer has the file. */
  file_owner_id: string | null;
  note: string | null;
  status: "active" | "watched";
  watched_at: string | null;
  added_by: string | null;
  created_at: string;
}

export interface WatchlistCounts {
  active: number;
  ready: number;
  needs_source: number;
  watched: number;
}

export interface WatchlistPage {
  items: WatchlistItem[];
  counts: WatchlistCounts;
}

/** What Add (step 2) and Edit send. A link's `source_type` may be "url"; guardian decides YouTube. */
export interface WatchlistSourceInput {
  source_type: WatchlistSource;
  url?: string | null;
  file_name?: string | null;
  file_size?: number | null;
  duration_seconds?: number | null;
}

export interface OurSpaceNotification {
  id: string;
  /** One of OurSpaceNotificationType; unknown types are skipped by the bell. */
  type: string;
  payload: {
    partner_id?: string;
    room_id?: string;
    source_type?: TogetherSource | null;
    title?: string | null;
    day?: string;
    streak?: number;
    ends_at?: string;
    /** partner_added_title */
    item_id?: string;
    /** partner_added_date, date_soon */
    date_id?: string;
    key?: string;
    kind?: ImportantDateKind | "holiday" | OurSpaceMemory["kind"];
    holiday?: HolidayKey | null;
    emoji?: string | null;
    owner_id?: string | null;
    occurs_on?: string | null;
    years?: number | null;
    days?: number;
    /** partner_added_memory */
    memory_id?: string;
    art_key?: MemoryArt | null;
    photo_thumb_url?: string | null;
  } | null;
  created_at: string;
  read: boolean;
  /** Name of the person the note is about (payload.partner_id). */
  partner_name: string | null;
}

export type OurSpaceOverview =
  | {
      linked: true;
      couple: { id: string; linked_at: string | null };
      me: OurSpaceMember;
      partner: OurSpaceMember;
      /** "Maya accepted your invite", shown to the inviter until closed. */
      accepted_notice: { id: string } | null;
      live: OurSpaceLive;
      streak: OurSpaceStreak;
      hours: { total_seconds: number };
      /** Newest first, at most 8. */
      memories: OurSpaceMemory[];
      memory_count: number;
      /** "Up next for us": the first 20 titles and every tab's count. Missing from an older guardian. */
      watchlist?: WatchlistPage;
      /** The calendar pages and the visit countdown. Missing from an older guardian. */
      dates?: DatesOverview;
    }
  | {
      linked: false;
      invite: OurSpaceInvite | null;
      /** "You're no longer linked with Theo", shown until closed. */
      unlinked_notice: { id: string; partner_name: string } | null;
    };

export type InvitePreviewState =
  | "valid"
  | "expired"
  | "own"
  | "already_together"
  | "you_are_linked"
  | "unavailable";

export interface InvitePreview {
  state: InvitePreviewState;
  inviter: { name: string; photo_url: string | null } | null;
  expires_at: string | null;
  /** For `you_are_linked`: who the viewer is linked with now. */
  partner_name: string | null;
}

export interface AcceptResult {
  couple_id: string;
  /** True when the same two linked again and got their old space back. */
  restored: boolean;
  partner: { id: string; name: string; photo_url: string | null };
}

export interface UploadForm {
  upload_id: string;
  url: string;
  fields: Record<string, string>;
  expires_at: string;
  max_bytes: number;
}

export interface UploadedPhoto {
  id: string;
  url: string;
  thumb_url: string;
}

/** guardian wraps every payload in `{ success, status, message, data }`. */
interface Envelope<T> {
  data: T;
}

const unwrap = <T,>(response: Envelope<T>) => response.data;

/** The `data.type` of a guardian error ("INVITE_LIMIT", …), or "NETWORK" when nothing came back. */
export function ourSpaceErrorType(error: unknown): string {
  const e = error as { status?: unknown; data?: { data?: { type?: unknown } } } | undefined;
  const type = e?.data?.data?.type;
  if (typeof type === "string") return type;
  if (e?.status === "FETCH_ERROR" || e?.status === "TIMEOUT_ERROR") return "NETWORK";
  return typeof e?.status === "number" ? `HTTP_${e.status}` : "NETWORK";
}

export const ourSpaceApi = createApi({
  reducerPath: "ourSpaceApi",
  baseQuery: fetchBaseQuery({
    baseUrl: `${baseUrl}/api/v1/our-space`,
    prepareHeaders: (headers, { getState }) => {
      // Only the token is needed; importing RootState here would be a circular import.
      const token = (getState() as { auth?: { token?: string | null } }).auth?.token;
      if (token) {
        headers.set("Authorization", `Bearer ${token}`);
      }
      headers.set("Content-Type", "application/json");
      return headers;
    },
  }),
  tagTypes: ["OurSpaceStatus", "OurSpace", "OurSpaceBell", "Watchlist"],
  endpoints: (builder) => ({
    getOurSpaceStatus: builder.query<OurSpaceStatus, void>({
      query: () => "/status",
      transformResponse: unwrap<OurSpaceStatus>,
      providesTags: ["OurSpaceStatus"],
    }),

    /** The browser's IANA timezone (e.g. "Europe/Istanbul"); see OurSpaceTimezoneSync. */
    updateTimezone: builder.mutation<TimezoneResult, string>({
      query: (timezone) => ({ url: "/me/timezone", method: "PATCH", body: { timezone } }),
      transformResponse: unwrap<TimezoneResult>,
    }),

    /** The Our space page: both people when linked, otherwise the open invite and any note. */
    getOurSpace: builder.query<OurSpaceOverview, void>({
      query: () => "",
      transformResponse: unwrap<OurSpaceOverview>,
      providesTags: ["OurSpace"],
    }),

    /** A new invite replaces the open one. `locale` picks the email's language. */
    createInvite: builder.mutation<
      { invite: OurSpaceInvite },
      { channel: "email" | "link"; email?: string; locale: string }
    >({
      query: (body) => ({ url: "/invites", method: "POST", body }),
      transformResponse: unwrap<{ invite: OurSpaceInvite }>,
      invalidatesTags: ["OurSpace"],
    }),

    cancelInvite: builder.mutation<void, string>({
      query: (id) => ({ url: `/invites/${id}`, method: "DELETE" }),
      invalidatesTags: ["OurSpace"],
    }),

    /**
     * What the invite page shows. Works signed out too. `viewer` is only part of the cache key,
     * so signing in on the page asks again as that person.
     */
    previewInvite: builder.query<InvitePreview, { token: string; viewer: string | null }>({
      query: ({ token }) => ({ url: "/invites/preview", method: "POST", body: { token } }),
      transformResponse: unwrap<InvitePreview>,
    }),

    acceptInvite: builder.mutation<AcceptResult, string>({
      query: (token) => ({ url: "/invites/accept", method: "POST", body: { token } }),
      transformResponse: unwrap<AcceptResult>,
      invalidatesTags: ["OurSpace", "OurSpaceStatus"],
    }),

    unlink: builder.mutation<{ linked: false }, void>({
      query: () => ({ url: "/unlink", method: "POST" }),
      transformResponse: unwrap<{ linked: false }>,
      invalidatesTags: ["OurSpace", "OurSpaceStatus"],
    }),

    /** Closes notes such as "You're no longer linked with Theo", and the bell's red dot. */
    markNotificationsRead: builder.mutation<{ updated: number }, string[]>({
      query: (ids) => ({ url: "/notifications/read", method: "POST", body: { ids } }),
      transformResponse: unwrap<{ updated: number }>,
      invalidatesTags: ["OurSpace", "OurSpaceStatus", "OurSpaceBell"],
    }),

    /** Who is in a room right now. The page asks every 20 s while it is in view. */
    getLive: builder.query<OurSpaceLive, void>({
      query: () => "/live",
      transformResponse: unwrap<OurSpaceLive>,
    }),

    /** The bell, newest first, 20 a page. Pass the previous page's next_cursor for more. */
    getNotifications: builder.query<{ items: OurSpaceNotification[]; next_cursor: string | null }, string | null>({
      query: (cursor) => (cursor ? `/notifications?cursor=${encodeURIComponent(cursor)}` : "/notifications"),
      transformResponse: unwrap<{ items: OurSpaceNotification[]; next_cursor: string | null }>,
      providesTags: ["OurSpaceBell"],
    }),

    /** Names a memory; an empty title goes back to the automatic one. */
    renameMemory: builder.mutation<OurSpaceMemory, { id: string; title: string }>({
      query: ({ id, title }) => ({ url: `/memories/${id}`, method: "PATCH", body: { title } }),
      transformResponse: unwrap<OurSpaceMemory>,
      invalidatesTags: ["OurSpace"],
    }),

    /** "Add a memory". */
    addMemory: builder.mutation<OurSpaceMemory, AddMemoryInput>({
      query: (body) => ({ url: "/memories", method: "POST", body }),
      transformResponse: unwrap<OurSpaceMemory>,
      invalidatesTags: ["OurSpace"],
    }),

    /** Delete for both; also the Undo right after adding. */
    deleteMemory: builder.mutation<{ id: string }, string>({
      query: (id) => ({ url: `/memories/${id}`, method: "DELETE" }),
      transformResponse: unwrap<{ id: string }>,
      invalidatesTags: ["OurSpace"],
    }),

    /** Step 1 of a photo: a one-time form to post the file straight to the private bucket. */
    startUpload: builder.mutation<
      UploadForm,
      { kind: "avatar" | "memory_photo"; content_type: string; bytes: number }
    >({
      query: (body) => ({ url: "/uploads", method: "POST", body }),
      transformResponse: unwrap<UploadForm>,
    }),

    /** Step 3: guardian checks and shrinks the uploaded file. */
    completeUpload: builder.mutation<UploadedPhoto, string>({
      query: (id) => ({ url: `/uploads/${id}/complete`, method: "POST" }),
      transformResponse: unwrap<UploadedPhoto>,
    }),

    /** Your own Our space photo (`null` goes back to the Google photo). */
    updateMe: builder.mutation<OurSpaceMember, { photo_upload_id: string | null }>({
      query: (body) => ({ url: "/members/me", method: "PATCH", body }),
      transformResponse: unwrap<OurSpaceMember>,
      invalidatesTags: ["OurSpace"],
    }),

    // ── Watchlist ──

    /** One tab of the See all window ("active" covers All, Ready and Needs a source). */
    getWatchlist: builder.query<WatchlistPage, "active" | "watched">({
      query: (status) => `/watchlist?status=${status}`,
      transformResponse: unwrap<WatchlistPage>,
      providesTags: ["Watchlist"],
    }),

    addWatchlistItem: builder.mutation<WatchlistItem, { title: string; note?: string | null } & WatchlistSourceInput>({
      query: (body) => ({ url: "/watchlist", method: "POST", body }),
      transformResponse: unwrap<WatchlistItem>,
      invalidatesTags: ["Watchlist", "OurSpace"],
    }),

    updateWatchlistItem: builder.mutation<
      WatchlistItem,
      { id: string; title?: string; note?: string | null; status?: "active" } & Partial<WatchlistSourceInput>
    >({
      query: ({ id, ...body }) => ({ url: `/watchlist/${id}`, method: "PATCH", body }),
      transformResponse: unwrap<WatchlistItem>,
      invalidatesTags: ["Watchlist", "OurSpace"],
    }),

    removeWatchlistItem: builder.mutation<{ id: string; removed: true }, string>({
      query: (id) => ({ url: `/watchlist/${id}`, method: "DELETE" }),
      transformResponse: unwrap<{ id: string; removed: true }>,
      invalidatesTags: ["Watchlist", "OurSpace"],
    }),

    markWatchlistItemWatched: builder.mutation<WatchlistItem, string>({
      query: (id) => ({ url: `/watchlist/${id}/watched`, method: "POST" }),
      transformResponse: unwrap<WatchlistItem>,
      invalidatesTags: ["Watchlist", "OurSpace"],
    }),

    /** A random ready title. "Pick again" passes the last pick so it doesn't come straight back. */
    pickWatchlistItem: builder.mutation<{ item: WatchlistItem; ready_count: number }, string | null>({
      query: (excludeId) => ({ url: "/watchlist/pick", method: "POST", body: { exclude_id: excludeId } }),
      transformResponse: unwrap<{ item: WatchlistItem; ready_count: number }>,
    }),

    addDate: builder.mutation<ImportantDateView, DateInput & { kind: ImportantDateKind }>({
      query: (body) => ({ url: "/dates", method: "POST", body }),
      transformResponse: unwrap<ImportantDateView>,
      invalidatesTags: ["OurSpace"],
    }),

    updateDate: builder.mutation<ImportantDateView, Partial<DateInput> & { id: string }>({
      query: ({ id, ...body }) => ({ url: `/dates/${id}`, method: "PATCH", body }),
      transformResponse: unwrap<ImportantDateView>,
      invalidatesTags: ["OurSpace"],
    }),

    deleteDate: builder.mutation<{ id: string; deleted: true }, string>({
      query: (id) => ({ url: `/dates/${id}`, method: "DELETE" }),
      transformResponse: unwrap<{ id: string; deleted: true }>,
      invalidatesTags: ["OurSpace"],
    }),

    /** true = shown. Hides or brings back New Year's Eve / Valentine's Day for both. */
    setHolidays: builder.mutation<{ hidden: Record<HolidayKey, boolean> }, Partial<Record<HolidayKey, boolean>>>({
      query: (body) => ({ url: "/dates/holidays", method: "PUT", body }),
      transformResponse: unwrap<{ hidden: Record<HolidayKey, boolean> }>,
      invalidatesTags: ["OurSpace"],
    }),
  }),
});

export const {
  useGetOurSpaceStatusQuery,
  useUpdateTimezoneMutation,
  useGetOurSpaceQuery,
  useCreateInviteMutation,
  useCancelInviteMutation,
  usePreviewInviteQuery,
  useAcceptInviteMutation,
  useUnlinkMutation,
  useMarkNotificationsReadMutation,
  useGetLiveQuery,
  useGetNotificationsQuery,
  useLazyGetNotificationsQuery,
  useRenameMemoryMutation,
  useAddMemoryMutation,
  useDeleteMemoryMutation,
  useStartUploadMutation,
  useCompleteUploadMutation,
  useUpdateMeMutation,
  useGetWatchlistQuery,
  useAddWatchlistItemMutation,
  useUpdateWatchlistItemMutation,
  useRemoveWatchlistItemMutation,
  useMarkWatchlistItemWatchedMutation,
  usePickWatchlistItemMutation,
  useAddDateMutation,
  useUpdateDateMutation,
  useDeleteDateMutation,
  useSetHolidaysMutation,
} = ourSpaceApi;

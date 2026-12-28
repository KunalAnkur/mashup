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
  /** When the couple's memories last changed, by either partner. */
  memories_changed_at?: string | null;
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
  /** The drawn avatar on their account. Missing from an older guardian. */
  avatar_key?: string | null;
  timezone: string | null;
  /** "TR": from the IP of their last visit, otherwise their timezone's. Missing from an older guardian. */
  country?: string | null;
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
  /** A night's saved moments, in film order. Missing from an older guardian. */
  moments?: SavedMoment[];
  /** A question memory: the question and both answers, oldest answer first. */
  question?: {
    id: string;
    text: string;
    suggestion_key: string | null;
    asked_by: string | null;
    answers: { user_id: string; text: string }[];
  } | null;
}

/** The Memories See all window's filters: nights saved from a room, daily questions, ones added by hand. */
export type MemoryFilter = "all" | "nights" | "questions" | "added";

/** One page of the See all window, newest first. `next_cursor` is null on the last page. */
export interface MemoryPage {
  items: OurSpaceMemory[];
  next_cursor: string | null;
  counts: Record<MemoryFilter, number>;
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
    /** partner_planned_movie_night, …changed…, …cancelled…, movie_night_soon */
    movie_night_id?: string;
    starts_at?: string;
    /** partner_asked_question, partner_answered_question */
    question_id?: string;
    text?: string;
    suggestion_key?: string | null;
    /** partner_answered_question: true when you had answered already ("See both answers"). */
    both?: boolean;
    art_key?: MemoryArt | null;
    photo_thumb_url?: string | null;
  } | null;
  created_at: string;
  read: boolean;
  /** Name of the person the note is about (payload.partner_id). */
  partner_name: string | null;
}

/** The ticket's planned night (canvas page "14 Movie night"). Times are moments (ISO). */
export interface MovieNight {
  id: string;
  title: string;
  starts_at: string;
  /** 3 h after the start: the ticket goes back to "Plan a movie night" then. */
  ends_at: string;
  created_by: string | null;
  /** From "Up next": how "Open our room" starts it. null = a title typed in the window. */
  item: {
    id: string;
    source_type: WatchlistSource;
    url: string | null;
    thumbnail_url: string | null;
    file_name: string | null;
    file_size: number | null;
    file_owner_id: string | null;
    duration_seconds: number | null;
  } | null;
}

export interface MovieNightInput {
  starts_at: string;
  watchlist_item_id?: string | null;
  title?: string | null;
}

/** A question of the day (canvas page "15 Daily question"). */
export interface OurSpaceQuestion {
  id: string;
  text: string;
  /** One of our ideas, unchanged: show it in the viewer's language. */
  suggestion_key: string | null;
  asked_by: string | null;
  created_at: string;
  expires_at: string;
  status: "open" | "done";
  mine: { text: string; answered_at: string } | null;
  /** Their text only once you have answered. */
  theirs: { answered: boolean; text: string | null; answered_at: string | null };
}

/** The card: each of them asks one question a day, so at most two, oldest first. */
export interface OurSpaceQuestionsToday {
  questions: OurSpaceQuestion[];
  /** When you can ask again; null when you can ask now. */
  next_ask_at: string | null;
}

export interface QuestionIdea {
  key: string;
  text: string;
  /** This couple asked it before: the card offers it last. */
  asked: boolean;
}

export type OurSpaceOverview =
  | {
      linked: true;
      couple: {
        id: string;
        linked_at: string | null;
        /** The painting at the top, null = the default. Missing from an older guardian. */
        cover_key?: string | null;
      };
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
      /** The planned movie night, or null. Missing from an older guardian. */
      movie_night?: MovieNight | null;
    }
  | {
      linked: false;
      /** Where you are, for your own clock. Missing from an older guardian. */
      my_country?: string | null;
      invite: OurSpaceInvite | null;
      /** "You're no longer linked with Theo", shown until closed. */
      unlinked_notice: { id: string; partner_name: string } | null;
      /** "Maya wants to link with you", asked in a room. Missing from an older guardian. */
      room_request?: RoomRequest | null;
    };

export interface RoomRequest {
  id: string;
  from: { id: string; name: string; photo_url: string | null };
  expires_at: string;
}

export interface RoomLinkPerson {
  id: string;
  name: string;
  /** The room's People tab knows people by username. */
  username: string;
  photo_url: string | null;
}

/** The "link while you watch" card in a room's chat (and the Link button on the People tab). */
/** The streak line in a room: only while both partners are in it. Numbers move once a minute. */
export type RoomTogether =
  | { together: false }
  | {
      together: true;
      streak: { current: number; today_seconds: number; today_done: boolean; goal_seconds: number };
      /** Tonight in this room; null until the first minute together (or a save/name) starts it. */
      night: RoomNight | null;
    };

/** "Save moment" in a room: the name and the minute, never a picture. */
export interface SavedMoment {
  id: string;
  /** Seconds into the film; null when a screen share's minute was skipped. */
  position_seconds: number | null;
  saved_by: string | null;
  created_at: string;
}

export interface RoomNight {
  id: string;
  /** Minutes together tonight, in seconds. */
  seconds: number;
  /** What one of them named it; null = not named. */
  title: string | null;
  auto_title: string | null;
  source_type: TogetherSource;
  /** In Memories already (10 minutes together, or a saved moment). */
  memory_id: string | null;
  moments: SavedMoment[];
}

export type RoomLink =
  | { state: "none" }
  | { state: "ask"; other: RoomLinkPerson }
  | { state: "sent"; request_id: string; other: RoomLinkPerson }
  | { state: "asked"; request_id: string; other: RoomLinkPerson }
  /** `restored` comes only with the answer that linked them: true when they had been linked before. */
  | { state: "linked"; couple_id: string; other: RoomLinkPerson; restored?: boolean };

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

/** Puts a fresh night into the room's cached answer (updateQueryData: an upsert would unwrap twice). */
const setRoomNight = (roomId: string, night: RoomNight) =>
  // eslint-disable-next-line @typescript-eslint/no-use-before-define
  ourSpaceApi.util.updateQueryData("getRoomTogether", roomId, (draft) => {
    if (draft.together) draft.night = night;
  });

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
  tagTypes: ["OurSpaceStatus", "OurSpace", "OurSpaceBell", "Watchlist", "OurSpaceQuestions", "OurSpaceMemories", "RoomLink"],
  endpoints: (builder) => ({
    getOurSpaceStatus: builder.query<OurSpaceStatus, void>({
      query: () => "/status",
      transformResponse: unwrap<OurSpaceStatus>,
      providesTags: ["OurSpaceStatus"],
    }),

    /** The browser's IANA timezone (e.g. "Europe/Istanbul"); see OurSpaceTimezoneSync. */
    updateTimezone: builder.mutation<TimezoneResult, { timezone: string; locale: string }>({
      query: (body) => ({ url: "/me/timezone", method: "PATCH", body }),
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

    /** What the link card shows in this room. Asked every 15 s while two people who aren't linked watch. */
    getRoomLink: builder.query<RoomLink, string>({
      query: (roomId) => `/room-link?room_id=${encodeURIComponent(roomId)}`,
      transformResponse: unwrap<RoomLink>,
      providesTags: ["RoomLink"],
    }),

    /** "Link with Theo". Answers "sent", or "linked" when Theo had asked first. */
    requestRoomLink: builder.mutation<RoomLink, string>({
      query: (roomId) => ({ url: "/room-link/requests", method: "POST", body: { room_id: roomId } }),
      transformResponse: unwrap<RoomLink>,
      async onQueryStarted(roomId, { dispatch, queryFulfilled }): Promise<void> {
        try {
          const { data } = await queryFulfilled;
          // updateQueryData, not upsertQueryData: an upsert runs transformResponse (unwrap) again.
          dispatch(ourSpaceApi.util.updateQueryData("getRoomLink", roomId, () => data));
          if (data.state === "linked") dispatch(ourSpaceApi.util.invalidateTags(["OurSpace", "OurSpaceStatus"]));
        } catch {
          // The card says so (its caller unwraps the result).
        }
      },
    }),

    /** Accept, in the room (`roomId`, so the minutes before count) or from the Our space page (null). */
    acceptRoomLink: builder.mutation<RoomLink, { id: string; roomId: string | null }>({
      query: ({ id, roomId }) => ({ url: `/room-link/requests/${id}/accept`, method: "POST", body: { room_id: roomId } }),
      transformResponse: unwrap<RoomLink>,
      async onQueryStarted({ roomId }, { dispatch, queryFulfilled }): Promise<void> {
        try {
          const { data } = await queryFulfilled;
          if (roomId) dispatch(ourSpaceApi.util.updateQueryData("getRoomLink", roomId, () => data));
        } catch {
          // The card says so (its caller unwraps the result).
        }
      },
      invalidatesTags: ["OurSpace", "OurSpaceStatus"],
    }),

    /** "Cancel" on Request sent. */
    cancelRoomLink: builder.mutation<void, { id: string; roomId: string }>({
      query: ({ id }) => ({ url: `/room-link/requests/${id}`, method: "DELETE" }),
      invalidatesTags: ["RoomLink"],
    }),

    /**
     * "Not now": the first card for 30 days, or one request (`requestId`): in rooms only, or with
     * `place: "page"` on the Our space page too.
     */
    dismissRoomLink: builder.mutation<
      void,
      { userId: string; requestId?: string; roomId: string | null; place?: "room" | "page" }
    >({
      query: ({ userId, requestId, place }) => ({
        url: "/room-link/dismiss",
        method: "POST",
        body: { user_id: userId, request_id: requestId ?? null, place: place ?? "room" },
      }),
      async onQueryStarted({ roomId }, { dispatch, queryFulfilled }) {
        // Gone at once; the server agrees on the next ask.
        const patch = roomId
          ? dispatch(ourSpaceApi.util.updateQueryData("getRoomLink", roomId, () => ({ state: "none" }) as RoomLink))
          : null;
        try {
          await queryFulfilled;
        } catch {
          patch?.undo();
        }
      },
    }),

    /** The streak line in a room. Asked every 30 s by a linked person in a room. */
    getRoomTogether: builder.query<RoomTogether, string>({
      query: (roomId) => `/room-together?room_id=${encodeURIComponent(roomId)}`,
      transformResponse: unwrap<RoomTogether>,
    }),

    /** "Name it" in a room. An empty name clears it. */
    nameNight: builder.mutation<RoomNight, { roomId: string; title: string }>({
      query: ({ roomId, title }) => ({ url: "/room-together/night", method: "PATCH", body: { room_id: roomId, title } }),
      transformResponse: unwrap<RoomNight>,
      invalidatesTags: ["OurSpace", "OurSpaceMemories"],
      async onQueryStarted({ roomId }, { dispatch, queryFulfilled }): Promise<void> {
        try {
          const { data } = await queryFulfilled;
          dispatch(setRoomNight(roomId, data));
        } catch {
          // The chip says so.
        }
      },
    }),

    /** "Save moment": the minute (null = skipped) in tonight's night. */
    saveMoment: builder.mutation<{ moment: SavedMoment; night: RoomNight }, { roomId: string; position: number | null }>({
      query: ({ roomId, position }) => ({
        url: "/room-together/moments",
        method: "POST",
        body: { room_id: roomId, position_seconds: position },
      }),
      transformResponse: unwrap<{ moment: SavedMoment; night: RoomNight }>,
      invalidatesTags: ["OurSpace", "OurSpaceMemories"],
      async onQueryStarted({ roomId }, { dispatch, queryFulfilled }): Promise<void> {
        try {
          const { data } = await queryFulfilled;
          dispatch(setRoomNight(roomId, data.night));
        } catch {
          // The button says so.
        }
      },
    }),

    /** Undo a saved moment (only the one who saved it). */
    removeMoment: builder.mutation<void, { roomId: string; id: string }>({
      query: ({ id }) => ({ url: `/room-together/moments/${id}`, method: "DELETE" }),
      invalidatesTags: ["OurSpace", "OurSpaceMemories"],
      async onQueryStarted({ roomId, id }, { dispatch, queryFulfilled }): Promise<void> {
        try {
          await queryFulfilled;
          dispatch(
            ourSpaceApi.util.updateQueryData("getRoomTogether", roomId, (draft) => {
              if (draft.together && draft.night) draft.night.moments = draft.night.moments.filter((m) => m.id !== id);
            })
          );
        } catch {
          // The toast says so.
        }
      },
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

    /** The See all window: 20 memories a page, one cache per filter. A change to any memory reloads the pages. */
    getMemories: builder.infiniteQuery<MemoryPage, MemoryFilter, string | null>({
      infiniteQueryOptions: {
        initialPageParam: null,
        getNextPageParam: (last) => last.next_cursor,
      },
      query: ({ queryArg, pageParam }) => ({
        url: "/memories",
        params: pageParam ? { filter: queryArg, cursor: pageParam } : { filter: queryArg },
      }),
      transformResponse: unwrap<MemoryPage>,
      providesTags: ["OurSpaceMemories"],
    }),

    /** Names a memory; an empty title goes back to the automatic one. */
    renameMemory: builder.mutation<OurSpaceMemory, { id: string; title: string }>({
      query: ({ id, title }) => ({ url: `/memories/${id}`, method: "PATCH", body: { title } }),
      transformResponse: unwrap<OurSpaceMemory>,
      // Also when it fails: a 404 means the partner deleted it, so the lists are behind.
      invalidatesTags: () => ["OurSpace", "OurSpaceMemories"],
    }),

    /** "Add a memory". */
    addMemory: builder.mutation<OurSpaceMemory, AddMemoryInput>({
      query: (body) => ({ url: "/memories", method: "POST", body }),
      transformResponse: unwrap<OurSpaceMemory>,
      invalidatesTags: ["OurSpace", "OurSpaceMemories"],
    }),

    /** Delete for both; also the Undo right after adding. */
    deleteMemory: builder.mutation<{ id: string }, string>({
      query: (id) => ({ url: `/memories/${id}`, method: "DELETE" }),
      transformResponse: unwrap<{ id: string }>,
      invalidatesTags: () => ["OurSpace", "OurSpaceMemories"],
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

    /** The painting at the top of the page, for both of them. The page changes at once when it is saved. */
    updateCover: builder.mutation<{ cover_key: string | null }, string>({
      query: (cover_key) => ({ url: "/cover", method: "PATCH", body: { cover_key } }),
      transformResponse: unwrap<{ cover_key: string | null }>,
      async onQueryStarted(_key, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(
            ourSpaceApi.util.updateQueryData("getOurSpace", undefined, (draft) => {
              if (draft.linked) draft.couple.cover_key = data.cover_key;
            })
          );
        } catch {
          // The window says so (its caller unwraps the result).
        }
      },
    }),

    // ── Movie night ──

    /** "Plan it": a new night, or a change to the planned one. */
    planMovieNight: builder.mutation<MovieNight, MovieNightInput>({
      query: (body) => ({ url: "/movie-night", method: "PUT", body }),
      transformResponse: (response: { data: { movie_night: MovieNight } }) => response.data.movie_night,
      invalidatesTags: ["OurSpace"],
    }),

    /** "Call it off", for both. */
    cancelMovieNight: builder.mutation<{ id: string; cancelled: true }, void>({
      query: () => ({ url: "/movie-night", method: "DELETE" }),
      transformResponse: unwrap<{ id: string; cancelled: true }>,
      invalidatesTags: ["OurSpace"],
    }),

    // ── Today's question ──

    /** Every idea in the page's language, shuffled, the ones this couple already asked last. */
    getQuestionIdeas: builder.query<QuestionIdea[], string>({
      query: (locale) => ({ url: "/questions/ideas", params: { locale } }),
      // No tag: other changes on the page shouldn't reshuffle the ideas on screen. The ask window refetches.
      transformResponse: (response: { data: { ideas: QuestionIdea[] } }) => response.data.ideas,
    }),

    /** The card. The page asks again every few seconds, so the partner's moves show up on their own. */
    getQuestions: builder.query<OurSpaceQuestionsToday, void>({
      query: () => "/questions/today",
      transformResponse: (response: { data: OurSpaceQuestionsToday }) => response.data,
      providesTags: ["OurSpaceQuestions"],
    }),

    /** The new question goes straight onto the card from the answer; no waiting for the next check. */
    askQuestion: builder.mutation<OurSpaceQuestion, { text: string; suggestion_key?: string | null }>({
      query: (body) => ({ url: "/questions", method: "POST", body }),
      transformResponse: (response: { data: { question: OurSpaceQuestion } }) => response.data.question,
      async onQueryStarted(_, { dispatch, queryFulfilled }): Promise<void> {
        try {
          const { data: question } = await queryFulfilled;
          dispatch(
            ourSpaceApi.util.updateQueryData("getQuestions", undefined, (draft) => {
              if (!draft.questions.some((q) => q.id === question.id)) draft.questions.push(question);
              draft.next_ask_at = question.expires_at;
            })
          );
        } catch {
          // Refused (already asked today, from another tab): the card reloads to show why.
          dispatch(ourSpaceApi.util.invalidateTags(["OurSpaceQuestions"]));
        }
      },
    }),

    /** The answer goes straight onto the card. The second answer makes a memory: the page reloads. */
    answerQuestion: builder.mutation<OurSpaceQuestion, { id: string; text: string }>({
      query: ({ id, text }) => ({ url: `/questions/${id}/answer`, method: "POST", body: { text } }),
      transformResponse: (response: { data: { question: OurSpaceQuestion } }) => response.data.question,
      async onQueryStarted(_, { dispatch, queryFulfilled }): Promise<void> {
        try {
          const { data: question } = await queryFulfilled;
          dispatch(
            ourSpaceApi.util.updateQueryData("getQuestions", undefined, (draft) => {
              const i = draft.questions.findIndex((q) => q.id === question.id);
              if (i >= 0) draft.questions[i] = question;
            })
          );
          if (question.status === "done") dispatch(ourSpaceApi.util.invalidateTags(["OurSpace", "OurSpaceMemories"]));
        } catch {
          // Refused (ran out of time, answered elsewhere): the card reloads to show why.
          dispatch(ourSpaceApi.util.invalidateTags(["OurSpaceQuestions"]));
        }
      },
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
  useGetRoomTogetherQuery,
  useNameNightMutation,
  useSaveMomentMutation,
  useRemoveMomentMutation,
  useGetRoomLinkQuery,
  useRequestRoomLinkMutation,
  useAcceptRoomLinkMutation,
  useCancelRoomLinkMutation,
  useDismissRoomLinkMutation,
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
  useGetMemoriesInfiniteQuery,
  useRenameMemoryMutation,
  useAddMemoryMutation,
  useDeleteMemoryMutation,
  useStartUploadMutation,
  useCompleteUploadMutation,
  useUpdateMeMutation,
  useUpdateCoverMutation,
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
  usePlanMovieNightMutation,
  useCancelMovieNightMutation,
  useGetQuestionIdeasQuery,
  useGetQuestionsQuery,
  useAskQuestionMutation,
  useAnswerQuestionMutation,
} = ourSpaceApi;

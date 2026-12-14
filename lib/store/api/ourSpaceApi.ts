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

export type OurSpaceOverview =
  | {
      linked: true;
      couple: { id: string; linked_at: string | null };
      me: OurSpaceMember;
      partner: OurSpaceMember;
      /** "Maya accepted your invite", shown to the inviter until closed. */
      accepted_notice: { id: string } | null;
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
  tagTypes: ["OurSpaceStatus", "OurSpace"],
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

    /** Closes notes such as "You're no longer linked with Theo". */
    markNotificationsRead: builder.mutation<{ updated: number }, string[]>({
      query: (ids) => ({ url: "/notifications/read", method: "POST", body: { ids } }),
      transformResponse: unwrap<{ updated: number }>,
      invalidatesTags: ["OurSpace", "OurSpaceStatus"],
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
  useStartUploadMutation,
  useCompleteUploadMutation,
  useUpdateMeMutation,
} = ourSpaceApi;

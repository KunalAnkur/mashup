import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { UserSubscription } from "@/types/subscriptionTypes";

const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL;

export interface UpdateProfileRequest {
  id: string;
  name?: string;
  username?: string;
  /** One of our drawn avatars; null = the Google photo. */
  avatar_key?: string | null;
  // Email cannot be updated
}

export interface UpdateProfileResponse {
  success: boolean;
  status: string;
  message: string;
  data: {
    id: string;
    email: string;
    username: string;
    name: string;
    /** The picture everyone sees. */
    picture: string | null;
    avatar_key?: string | null;
    google_picture?: string | null;
    is_email_verified: boolean;
    is_active: boolean;
    created_at: string;
    updated_at: string;
  };
}

export interface GetSubscriptionResponse {
  success: boolean;
  status: string;
  message: string;
  data: UserSubscription;
}

// Postgres DECIMAL columns (plan.price) come back over the wire as strings (e.g. "6.99").
function normalizeSubscriptionResponse(
  response: GetSubscriptionResponse,
): GetSubscriptionResponse {
  if (!response?.data?.plan) return response;

  return {
    ...response,
    data: {
      ...response.data,
      plan: {
        ...response.data.plan,
        price: Number(response.data.plan.price),
      },
      billed_price:
        response.data.billed_price != null ? Number(response.data.billed_price) : null,
    },
  };
}

export const userApi = createApi({
  reducerPath: "userApi",
  baseQuery: fetchBaseQuery({
    baseUrl: `${baseUrl}/api/v1/user`,
    prepareHeaders: (headers, { getState }) => {
      const token = (getState() as any).auth?.token;
      if (token) {
        headers.set("Authorization", `Bearer ${token}`);
      }
      return headers;
    },
  }),
  endpoints: (builder) => ({
    // PUT /api/v1/user/:id - Update user profile (name, username only - email cannot be updated)
    updateProfile: builder.mutation<UpdateProfileResponse, UpdateProfileRequest>({
      query: ({ id, name, username, avatar_key }) => ({
        url: `/${id}`,
        method: "PUT",
        body: {
          name,
          username,
          avatar_key,
        },
      }),
    }),
    // GET /api/v1/user/:id - Get user by ID
    getUserById: builder.query<UpdateProfileResponse, string>({
      query: (id) => ({
        url: `/${id}`,
        method: "GET",
      }),
    }),
    // GET /api/v1/user/subscription/me - Get current user's subscription
    getMySubscription: builder.query<GetSubscriptionResponse, void>({
      query: () => ({
        url: "/subscription/me",
        method: "GET",
      }),
      transformResponse: normalizeSubscriptionResponse,
    }),
    cancelMySubscription: builder.mutation<GetSubscriptionResponse, { reason?: string } | void>({
      query: (body) => ({
        url: "/subscription/cancel",
        method: "POST",
        body: body ?? {},
      }),
      transformResponse: normalizeSubscriptionResponse,
    }),
    // The cancel flow's save offer: move the next payment out by a free month or a 1–3 month
    // pause. The plan stays on; guardian refuses it after the first time.
    applyRetentionOffer: builder.mutation<
      GetSubscriptionResponse,
      { offer: "pause" | "free_month"; months?: number; reason: string }
    >({
      query: (body) => ({
        url: "/subscription/retention-offer",
        method: "POST",
        body,
      }),
      transformResponse: normalizeSubscriptionResponse,
    }),
    reactivateMySubscription: builder.mutation<GetSubscriptionResponse, void>({
      query: () => ({
        url: "/subscription/reactivate",
        method: "POST",
      }),
      transformResponse: normalizeSubscriptionResponse,
    }),
    updateMarketingPreference: builder.mutation<{ success: boolean }, { opt_in: boolean }>({
      query: ({ opt_in }) => ({
        url: "/marketing-preference",
        method: "POST",
        body: { opt_in },
      }),
    }),
  }),
});

export const {
  useUpdateProfileMutation,
  useGetUserByIdQuery,
  useGetMySubscriptionQuery,
  useLazyGetMySubscriptionQuery,
  useCancelMySubscriptionMutation,
  useReactivateMySubscriptionMutation,
  useApplyRetentionOfferMutation,
  useUpdateMarketingPreferenceMutation,
} = userApi;

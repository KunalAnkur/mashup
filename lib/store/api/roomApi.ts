import { RoomCreateResponse } from "@/types/responseTypes";
import { Playlist } from "@/types/storeTypes";
import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL;

type PublicRoomHost = { username?: string; name?: string; picture?: string | null };

export const roomApi = createApi({
  reducerPath: "roomApi",
  baseQuery: fetchBaseQuery({
    baseUrl: `${baseUrl}/api/v1/room`,
    prepareHeaders: (headers, { getState }) => {
      const token = (getState() as any).auth?.token;
      if (token) {
        headers.set("Authorization", `Bearer ${token}`);
      }
      return headers;
    },
  }),
  endpoints: (builder) => ({
    // POST /api/v1/room/
    createRoom: builder.mutation<RoomCreateResponse, { playlist: Playlist[] }>({
      query: (body: { playlist: Playlist[] }) => {
        return {
          url: `/`,
          method: "POST",
          body: {
            playlist: body.playlist,
          },
        };
      },
    }),
    // GET /api/v1/room/my-room
    getMyRoom: builder.mutation<any, void>({
      query: () => ({
        url: `/my-room`,
        method: "GET",
      }),
    }),
    // GET /api/v1/room/
    getRoomsByQuery: builder.query<any, Record<string, any>>({
      query: (params) => ({
        url: `/`,
        method: "GET",
        params,
      }),
    }),
    // GET /api/v1/room/public-room-info/:roomId — whose room it is; needs no sign-in
    getPublicRoomInfo: builder.query<PublicRoomHost | undefined, string>({
      query: (roomId) => `/public-room-info/${encodeURIComponent(roomId)}`,
      transformResponse: (response: { data?: { host?: PublicRoomHost } }) => response?.data?.host,
    }),
    // GET /api/v1/room/:id
    getRoomById: builder.mutation<any, string>({
      query: (id) => ({
        url: `/${id}`,
        method: "GET",
      }),
    }),
    getRoomByRoomId: builder.mutation<any, string>({
      query: (roomId) => ({
        url: `/room-info/${roomId}`,
        method: "GET",
      }),
    }),
    // PUT /api/v1/room/:id
    updateRoom: builder.mutation<any, { id: string; body: any }>({
      query: ({ id, body }) => ({
        url: `/${id}`,
        method: "PUT",
        body,
      }),
    }),
    updateRoomByRoomId: builder.mutation<any, { roomId: string; body: any }>({
      query: ({ roomId, body }) => ({
        url: `/room-info/${roomId}`,
        method: "PUT",
        body,
      }),
    }),
    // PUT /api/v1/room/:id/inactive
    inactiveRoom: builder.mutation<any, string>({
      query: (id) => ({
        url: `/${id}/inactive`,
        method: "PUT",
      }),
    }),

    inactiveMyRoom: builder.mutation<any, void>({
      query: () => ({
        url: `/inactive-my-room`,
        method: "PUT",
      }),
    }),
    // POST /api/v1/room/:roomId/track-playtime
    trackPlaytime: builder.mutation<any, { roomId: string; seconds: number }>({
      query: ({ roomId, seconds }) => ({
        url: `/${roomId}/track-playtime`,
        method: "POST",
        body: { seconds },
      }),
    }),
    // DELETE /api/v1/room/:id
    deleteRoom: builder.mutation<any, string>({
      query: (id) => ({
        url: `/${id}`,
        method: "DELETE",
      }),
    }),
  }),
});

export const {
  useCreateRoomMutation,
  useGetMyRoomMutation,
  useGetRoomsByQueryQuery,
  useGetRoomByIdMutation,
  useGetRoomByRoomIdMutation,
  useGetPublicRoomInfoQuery,
  useUpdateRoomMutation,
  useInactiveRoomMutation,
  useDeleteRoomMutation,
  useInactiveMyRoomMutation,
  useUpdateRoomByRoomIdMutation,
  useTrackPlaytimeMutation,
} = roomApi;

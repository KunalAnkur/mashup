import { createListenerMiddleware } from "@reduxjs/toolkit";
import { trackOurSpace } from "@/lib/analytics";
import { ourSpaceApi } from "./api/ourSpaceApi";

/**
 * Our space events for PostHog, sent only once the server has accepted the change, from
 * whichever window made it. The list of events and what each one carries is in
 * lib/analytics/events.ts (OUR SPACE EVENTS).
 */
export const ourSpaceAnalytics = createListenerMiddleware();
const on = ourSpaceAnalytics.startListening;
const api = ourSpaceApi.endpoints;

on({
  matcher: api.createInvite.matchFulfilled,
  effect: ({ meta }) => trackOurSpace("our_space_invite_created", { channel: meta.arg.originalArgs.channel }),
});

// The invite page asks again when someone signs in on it: count each invite once per visit.
const viewedInvites = new Set<string>();
on({
  matcher: api.previewInvite.matchFulfilled,
  effect: ({ payload, meta }) => {
    const { token, viewer } = meta.arg.originalArgs;
    if (viewedInvites.has(token)) return;
    viewedInvites.add(token);
    trackOurSpace("our_space_invite_viewed", { state: payload.state, signed_in: viewer !== null });
  },
});

on({
  matcher: api.acceptInvite.matchFulfilled,
  effect: ({ payload }) => trackOurSpace("our_space_linked", { restored: payload.restored, via: "invite" }),
});

// A room request, or both pressing Link at once (the second press links them).
on({
  matcher: api.requestRoomLink.matchFulfilled,
  effect: ({ payload }) => {
    if (payload.state === "linked") trackOurSpace("our_space_linked", { restored: Boolean(payload.restored), via: "room" });
  },
});

on({
  matcher: api.acceptRoomLink.matchFulfilled,
  effect: ({ payload }) => {
    // A double click gets the same answer again without `restored`: count the first only.
    if (payload.state === "linked" && payload.restored !== undefined) {
      trackOurSpace("our_space_linked", { restored: payload.restored, via: "room" });
    }
  },
});

on({
  matcher: api.dismissRoomLink.matchFulfilled,
  effect: ({ meta }) =>
    trackOurSpace("our_space_room_link_dismissed", { step: meta.arg.originalArgs.requestId ? "asked" : "ask" }),
});

on({
  matcher: api.unlink.matchFulfilled,
  effect: () => trackOurSpace("our_space_unlinked", {}),
});

on({
  matcher: api.addMemory.matchFulfilled,
  effect: ({ meta }) => {
    const { kind, photo_upload_id } = meta.arg.originalArgs;
    trackOurSpace("our_space_memory_added", { kind, has_photo: Boolean(photo_upload_id) });
  },
});

on({
  matcher: api.deleteMemory.matchFulfilled,
  effect: () => trackOurSpace("our_space_memory_deleted", {}),
});

on({
  matcher: api.addWatchlistItem.matchFulfilled,
  effect: ({ payload }) => trackOurSpace("our_space_title_added", { source: payload.source_type }),
});

on({
  matcher: api.pickWatchlistItem.matchFulfilled,
  effect: () => trackOurSpace("our_space_title_picked", {}),
});

on({
  matcher: api.markWatchlistItemWatched.matchFulfilled,
  effect: ({ payload }) => trackOurSpace("our_space_title_watched", { source: payload.source_type }),
});

on({
  matcher: api.addDate.matchFulfilled,
  effect: ({ payload }) => trackOurSpace("our_space_date_added", { kind: payload.kind }),
});

on({
  matcher: api.planMovieNight.matchFulfilled,
  effect: ({ meta }) =>
    trackOurSpace("our_space_movie_night_planned", { from_list: Boolean(meta.arg.originalArgs.watchlist_item_id) }),
});

on({
  matcher: api.cancelMovieNight.matchFulfilled,
  effect: () => trackOurSpace("our_space_movie_night_cancelled", {}),
});

on({
  matcher: api.askQuestion.matchFulfilled,
  effect: ({ meta }) =>
    trackOurSpace("our_space_question_asked", { from_idea: Boolean(meta.arg.originalArgs.suggestion_key) }),
});

on({
  matcher: api.answerQuestion.matchFulfilled,
  effect: ({ payload }) => trackOurSpace("our_space_question_answered", { completed: payload.status === "done" }),
});

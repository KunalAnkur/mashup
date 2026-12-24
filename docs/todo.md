# To do — costume

Small open items and known bugs, one line each. Remove a line when it is done.
Bigger jobs get a plan in `docs/plans/`.

- Delete dead `components/Panel/SourceTab.tsx` and the stale `[SourceTab]` log text in `context/MediaStreamContext.tsx` (found 2026-08-20).
- Delete dead `components/Container/RoomPreparingSplash.tsx` (imported nowhere, found 2026-08-07).
- Simulcast: `useStream` produces one encoding and communication's `simulcastEncodings` is unused, so
  `setConsumerPreferredLayers` does nothing. Needed before any quality above 1080p (found 2026-08-20).
- Move `hooks/ModalHooks/useDragAndDrop.ts` next to the other hooks: nothing modal uses it any more (deferred 2026-03).
- Delete dead `components/UI/SupportedURLs.tsx` (imported nowhere, found 2026-12-25).
- guardian `src/services/url.service.ts`: a YouTube playlist link and its first video share one cache key, so after one of them the other returns the wrong list (1 video for the playlist). `youtube.com/playlist?list=…` links are not expanded at all (found 2026-12-25).
- Spacing clean-up toward shared layout patterns, and clearer ownership between the stream and sync pages (deferred 2026-03).
- Watch-limit nudge: the 10-minutes-left threshold is a guess; tune it from PostHog `watch_limit_nudge_shown` vs
  `upgrade_clicked` / `daily_limit_reached`.
- `Panel.tsx`, `ProductCarousel.tsx` and `ProductCard.tsx` pass no Embla `direction` and were never checked in Arabic (found 2026-10-08).
- Room, seen while testing Our space (2026-12-22): the same user in two tabs, closing the older tab posts "<name> left" in the chat although they are still in the room.
- Room (2026-12-22): after the host leaves, a guest stays in the room with no "Session ended" message.
- Room (2026-12-22): "You started the video" is posted again on every play after a pause or a content change, so the chat fills with copies.
- Room: after a film ends the player still thinks it is playing, so the host has to click Play twice to watch it again (`onEnded` in `P2PStreamPlayer.tsx` does nothing, found 2026-12-25).
- Our space partner changes reach the other side by polling (15–30 s), not live. A socket event would make them instant (2026-12-22).

## Product backlog (moved from Zümra's MOVMASH.md §7 on 2026-12-22, written 2026-07, not all re-checked)

- Your own chat message should appear at once, without an empty gap or a delayed echo.
- Playlist: delete a URL video (separate delete behaviours) and reorder the URL list.
- A "How to use" button on the home page.
- Feedback sent to the backend should open a GitHub issue.
- Audio files: the visualizer moves but nothing is heard.
- Mobile: when mobile Chrome closes, unmount and rejoin the room cleanly.
- Better tab-only sharing flow.
- App-wide pass for hardcoded copy, tooltips, alt text and helper text (all four languages).
- `UrlModal`: for an unsupported link, disable the main button and show a tooltip instead of helper text.
- Probably done, check and remove: YouTube search (`components/YouTube/YouTubeBrowser.tsx`), `video.captureStream`
  and `window.showOpenFilePicker` support (`utils/streamSource.ts`, `utils/filePersistence.ts`).

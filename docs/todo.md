# To do — costume

Small open items and known bugs, one line each. Remove a line when it is done.
Bigger jobs get a plan in `docs/plans/`.

- Delete dead `components/Panel/SourceTab.tsx` and the stale `[SourceTab]` log text in `context/MediaStreamContext.tsx` (found 2026-08-20).
- Arabic: about 20 arrows and chevrons do not turn (`app/pricing/page.tsx`, `app/(dashboard)/subscription/page.tsx`, `SidebarProfileMenu`,
  `PurchaseHistory`, `DiscoverCarousel`, `UpgradePlanOffer`, the panel toggle in `PlayerOverlay`...). They need `rtl:rotate-180` (found 2026-12-25).
- `/pricing`: the header has no background, so the page title runs through "Pricing" while scrolling (seen 2026-12-25).
- Room panel, in English too: the discount line and the "Special-day discounts, new games, blog posts" switch are cut (seen 2026-12-25).
- Simulcast: `useStream` produces one encoding and communication's `simulcastEncodings` is unused, so
  `setConsumerPreferredLayers` does nothing. Needed before any quality above 1080p (found 2026-08-20).
- Move `hooks/ModalHooks/useDragAndDrop.ts` next to the other hooks: nothing modal uses it any more (deferred 2026-03).
- Delete dead `components/UI/SupportedURLs.tsx` (imported nowhere, found 2026-12-25).
- guardian `src/services/url.service.ts`: a YouTube playlist link and its first video share one cache key, so after one of them the other returns the wrong list (1 video for the playlist). `youtube.com/playlist?list=…` links are not expanded at all (found 2026-12-25).
- Spacing clean-up toward shared layout patterns, and clearer ownership between the stream and sync pages (deferred 2026-03).
- Watch-limit nudge: the 10-minutes-left threshold is a guess; tune it from PostHog `watch_limit_nudge_shown` vs
  `upgrade_clicked` / `daily_limit_reached`.
- `ProductCarousel.tsx` and `ProductCard.tsx` pass no Embla `direction` and were never checked in Arabic (found 2026-10-08).
- Room, seen while testing Our space (2026-12-22): the same user in two tabs, closing the older tab posts "<name> left" in the chat although they are still in the room.
- Room (2026-12-22): after the host leaves, a guest stays in the room with no "Session ended" message.
- Room (2026-12-22): "You started the video" is posted again on every play after a pause or a content change, so the chat fills with copies.
- Room redesign (computers built 2026-12-25, design: canvas "Room redesign, every state"). The phone version was built 2026-12-26 (not yet tried on a real phone: check the keyboard in Safari first).
  Built 2026-12-26 with Ankur's OK: pausing when the last other person leaves, "is back", undo after a change, the closed-room screen (`AuthGuard`).
  Still left out, they change behaviour and need Ankur's OK: waiting a minute for a host whose internet dropped, "Start without them", GIFs, telling the host that someone can't come in.
- Room, old quirk (found 2026-12-26): a guest learns the host's plan only at the moment of joining (`hostIsPremium` in `RoomContext`). A guest who comes in while the host is away sees the mic and camera locked until a refresh, even when the host has a paid plan.
- `components/VideoCall/FloatingCallOverlay.tsx` and `CallTiles.tsx` are not used anymore (phones have the faces under the film since 2026-12-26). Delete them when you like.
- Room chat: in a full chat the typing dots sit just below the visible part. Scrolling to them makes the list jump when they go, so they need a fixed place (2026-12-25).
- Room: the nine pictures in `public/assets/room/` can move to asset.movmash.com like the other artwork (`roomArt` in `constants/assets.ts`).
- Delete dead `utils/playerState.tsx` (its text is now in `room.empty`, found 2026-12-25).
- Delete dead `components/Panel/AddUrlModal.tsx` and `components/Modals/GamePickerModal.tsx` (and the `gamePicker*Class` tokens): Change content replaced both (2026-12-25, waiting for Ankur's OK).
- `upgradeSubscriptionMessage` in `roomSlice` is written but not shown any more: the server's text was English only and spoke of a "Premium" plan (2026-12-25).
- The 9 pictures in `public/assets/room/windows/` can move to asset.movmash.com too (`roomWindowArt`).
- Our space partner changes reach the other side by polling (15–30 s), not live. A socket event would make them instant (2026-12-22).

## Product backlog (moved from Zümra's MOVMASH.md §7 on 2026-12-22, written 2026-07, not all re-checked)

- Your own chat message should appear at once, without an empty gap or a delayed echo.
- Playlist: delete a URL video (separate delete behaviours) and reorder the URL list.
- A "How to use" button on the home page.
- Feedback sent to the backend should open a GitHub issue.
- Audio files: the visualizer moves but nothing is heard.
- Mobile: when mobile Chrome closes, unmount and rejoin the room cleanly.
- Better tab-only sharing flow.
- App-wide pass for hardcoded copy, tooltips, alt text and helper text (every language).
- `UrlModal`: for an unsupported link, disable the main button and show a tooltip instead of helper text.
- Probably done, check and remove: YouTube search (`components/YouTube/YouTubeBrowser.tsx`), `video.captureStream`
  and `window.showOpenFilePicker` support (`utils/streamSource.ts`, `utils/filePersistence.ts`).
- `SettingTab.tsx`: "Give Feedback" is hardcoded in English in all four languages.

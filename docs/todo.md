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
- Rename `components/Modals/DeviceModalComponents`, `UrlModalComponents` and `hooks/ModalHooks` to match what they do (deferred 2026-03).
- Spacing clean-up toward shared layout patterns, and clearer ownership between the stream and sync pages (deferred 2026-03).
- Watch-limit nudge: the 10-minutes-left threshold is a guess; tune it from PostHog `watch_limit_nudge_shown` vs
  `upgrade_clicked` / `daily_limit_reached`.
- `Panel.tsx`, `ProductCarousel.tsx` and `ProductCard.tsx` pass no Embla `direction` and were never checked in Arabic (found 2026-10-08).
- Room, seen while testing Our space (2026-12-22): the same user in two tabs, closing the older tab posts "<name> left" in the chat although they are still in the room.
- Room (2026-12-22): after the host leaves, a guest stays in the room with no "Session ended" message.
- Room (2026-12-22): "You started the video" is posted again on every play after a pause or a content change, so the chat fills with copies.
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

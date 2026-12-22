# To do — costume

Small open items and known bugs, one line each. Remove a line when it is done.
Bigger jobs get a plan in `docs/plans/`.

- Delete dead `components/Panel/SourceTab.tsx` and the stale `[SourceTab]` log text in `context/MediaStreamContext.tsx` (found 2026-08-20).
- Delete dead `components/Container/RoomPreparingSplash.tsx` (imported nowhere, found 2026-08-07).
- Simulcast: `useStream` produces one encoding and communication's `simulcastEncodings` is unused, so
  `setConsumerPreferredLayers` does nothing. Needed before any quality above 1080p (found 2026-08-20).
- Rename `components/Modals/DeviceModalComponents`, `UrlModalComponents` and `hooks/ModalHooks` to match what they do (deferred 2026-03).
- Spacing clean-up toward shared layout patterns, and clearer ownership between the stream and sync pages (deferred 2026-03).
- Watch-limit nudge: the 10-minutes-left threshold is a guess; tune it from PostHog `watch_limit_nudge_shown` vs
  `upgrade_clicked` / `daily_limit_reached`.
- `Panel.tsx`, `ProductCarousel.tsx` and `ProductCard.tsx` pass no Embla `direction` and were never checked in Arabic (found 2026-10-08).

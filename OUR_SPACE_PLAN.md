# Our space — Build Plan

**Goal:** ship "Our space" for linked couples. That means linking, the Our space page, memories, streak, watchlist, movie night, important dates, the daily question, notifications and photos. It is built in guardian (data and API) and costume (pages), with a small hook in communication so that time spent watching together gets recorded.

**Not in this plan:** the room redesign (paused). The only room work here is the **backend hook** that records "watched together". The visible room additions (name chip, Save moment button, link card, leave window) come back as Phase 7, once their designs are final.

## Where we are (updated 2026-12-22)

All work is on branch `our-space` in **costume, guardian and communication**. **Everything is built, tested, committed and pushed** (last commits 2026-12-22: guardian fce8ff8, communication 2664204, costume 398218b). Open PRs: guardian #31, communication #37, costume #115. Nothing is merged and nothing is on the live site yet: the next step is Ankur's launch list below (sent to him 2026-12-22).

| Phase | State |
|---|---|
| 0 · Foundations | ✅ Done: timezone, couples tables, photo upload (S3 + CloudFront signed links), off switch |
| 1 · Linking | ✅ Done: invite (link + email), accept page, unlink/relink, sidebar + phone tabs, landing rule, own photo |
| 2 · Watching together | ✅ Done: presence from rooms, streak, hours, auto memories, live "is watching · Join", source picker, bell, 20:00 nudge |
| 3 · Watchlist | ✅ Done: Up next row, list window (poster shelf), add/edit, Pick for us, Watch now, mark watched |
| 4 · Movie night, dates, visit | ✅ Dates + visit: done, committed and pushed (2026-12-15). Movie night: ✅ built in guardian and costume from canvas page "NEW · 14 Movie night", tested (2026-12-18), her review fixes done (2026-12-19), committed and pushed (2026-12-20) |
| 5 · Daily question | ✅ Built in guardian and costume from canvas page "NEW · 15 Daily question" (boards DQ-1..DQ-5), tested, her review fixes done (one question each a day, live card, slider), committed and pushed (2026-12-20) |
| 6 · Memories | ✅ "Add a memory" and opening a memory: committed and pushed. **See all window** (not a page, her call 2026-12-20): built in guardian and costume from canvas page "NEW · 17 Memories · See all" (boards MS-1..MS-4), tested, committed and pushed (2026-12-20). Page "NEW · 16 Memories page" (MP-1..MP-5) is not used |
| 7 · Room additions | ✅ Built from canvas "Final · 9 Real room + couple bits" (Real-1, Real-3, Real-5): link card + streak line; Name it, Save moment, tonight's time, moment chat lines, couple leave window. All click-tested and pushed 2026-12-22 |
| 8 · Money moments + gift | ✖ Dropped (owner's call 2026-12-20): no gift subscription |

**Agreed order from here:**
1. ~~Dates + visit.~~ Done.
2. ~~Add a memory.~~ Done.
3. ~~Movie night.~~ Done.
4. ~~Daily question.~~ Done.
5. ~~Memories See all window.~~ Done, pushed 2026-12-20. "Watch it again" is dropped (owner's call 2026-12-20): a memory stays as it is.
6. ~~PostHog events.~~ Done, pushed 2026-12-20 with the full click-through fixes (guardian 7e3fe11, costume e29c70f + 54936ea).
7. ~~"Link while you watch" card~~ (pulled forward from Phase 7, owner 2026-12-21; design = canvas page **"NEW · 18 Link in the room"**). Built, tested, pushed 2026-12-22. See "Link in the room" below.
8. ~~Streak in the room~~ (pulled forward from Phase 7, owner 2026-12-21; canvas page **"NEW · 19 Streak in the room"**). Built, tested, pushed 2026-12-22. See "Streak in the room" below.
9. ~~The rest of Phase 7~~ (Name it, Save moment, tonight's time, leave window). Built, click-tested and pushed 2026-12-22. See "Moments in the room" below. Last demo fixes: the name suggestions use Up next's `Art` tile (poster or coloured initial), and the note on the film sits under the name chip so they never overlap.
10. Next: nothing left to build in Our space. Ankur's launch list below. Room bugs found while testing that are not Our space: costume `docs/todo.md`.

**Tests:**
- guardian: `npx jest --runInBand` (needs an empty local database `movmash_test`), 414 passing (23 in `country.test.ts`, 16 in `room-moments.test.ts`) (21 in `questions.test.ts`, 11 in `memories-list.test.ts`).
- communication: `test/our-space-presence.test.ts`, 24 passing.
- Every screen is also checked in the browser in en/tr/es/ar (Arabic right-to-left), on desktop and at 375/360 px phone width.

### Changes made while building (these replace the older text below)

**Home stays Home for linked people (Ankur, 2026-12-30)**
- Opening or refreshing "/" no longer sends linked people to Our space; they go there themselves. The landing rule (`OurSpaceLanding`) is gone.
- Home keeps its name and first place in the sidebar and phone tabs; "Explore" is gone. Leaving a room leads to Home too, and the button after a night together says "Leave the room".

**Phone bottom bar like the design (Ankur, 2026-12-24)**
- Linked: Home · Our space · **Watch** · Games · Profile. Not linked: Home · Our space (pink dot) · Games · Profile, no Watch button (Home already shows the ways to watch).
- Watch opens the same sheet as "Watch together" in Our space. Partner in a room: red, LIVE, a tap joins them. Only you in a room: "Your room", a tap goes back to it.
- It asks `/our-space/live` every 30 s on the other pages (Our space itself asks every 10 s), only at 760 px or narrower and only while the tab is in view.
- `components/OurSpace/OurSpaceWatchTab.tsx`, loaded only for linked people; the bar is `components/Sidebar/MobileDashboardBars.tsx`. The bar is 70 px high: `dashShellGridClass` and the profile sheet keep that space free.
- The play icon no longer flips in Arabic (it stays the same in the design).
- Checked in the browser with sample data: 28 flows for the bar (4 languages at 360 px, live, together, own room, failed check, guests, signed out, desktop). Not checked: a real phone, two real accounts.

**Drawn avatars instead of photo uploads (Ankur, 2026-12-24)**
- 10 drawn avatars (`w1`–`w5`, `m1`–`m5`, public at `asset.movmash.com/our-space/avatars/`) or the Google photo. One choice per account, shown everywhere: Our space, sidebar, rooms, invites, the movie-night email. Picked on `/profile` or with the pencil on your photo in Our space, in the same window: `components/UI/AvatarPicker.tsx`. Guests have no picker.
- guardian: column `users.avatar_key` (**needs its migration before the deploy**, see below), set with `PUT /user/:id` (`avatar_key`, null = Google photo). `users.picture` stays Google's. `utils/avatar.ts` `shownPicture()` decides what people see: use it instead of `user.picture`.
- Sign-in and verify-token answer `profile` (what people see), `avatar_key` and `google_picture`. The app checks the token on load, so a picture changed on another device shows up there.
- Photo uploads are hidden for launch, for the profile and for "Add a memory" (paintings only, now on phones too). The code stays: costume `NEXT_PUBLIC_OUR_SPACE_PHOTO_UPLOADS=true` brings the buttons back, and then guardian needs the `OUR_SPACE_MEDIA_*` and `CLOUDFRONT_*` values. An uploaded photo wins over the avatar, in Our space only.
- Without those values guardian leaves an uploaded photo out (avatar, Google photo or painting instead) and no longer fails.
- `PUT /user/:id` no longer sends the password hash back.
- New picture for an existing avatar = new file name: the files are cached for a year.
- Checked: guardian 422 tests; in the browser both pages in en/tr/es/ar on phone and desktop, a failed save, a slow double tap, another device, an older guardian, guests, and a build with uploads on. Not checked: two real accounts, a real phone, the avatar inside a live room.

**Covers: pick the painting at the top (Ankur, 2026-12-28)**
- 14 paintings, one per couple, both see the same. Gear on the page → "Change cover": `components/OurSpace/OurSpaceCoverPicker.tsx`. Default (nothing picked, not linked): `homes`, two homes on one planet.
- guardian: column `couples.cover_key` (**needs its migration before the deploy**, see below), saved with `PATCH /our-space/cover` (`cover_key`, null = default). The names are in `utils/cover.ts` and in costume's `COVERS` (`constants/assets.ts`): change both together.
- Files: `asset.movmash.com/our-space/covers/{key}.webp` (2560 wide), `{key}-phone.webp` (1170 × 1680, own framing), `{key}-small.webp` (the window). Cached for a year: a new painting needs a new key.
- With an older guardian the menu shows only "Unlink". No own photos, as with the avatars.

**Full test and fixes (Ankur, 2026-12-24)**
- Photo bucket: uploads were allowed from movmash.com but not from `app.movmash.com`, where the app runs. Added to `infrastructure/our-space-media` (`upload_origins`) and applied the same day; the bucket now accepts it.
- Partner unlinks while the page is open: the page now follows `GET /status` even when the bell's count does not change (the "accepted" note was still open).
- The "Added by Maya" tag stays inside the polaroid (small ones: the words alone; long names end in "…").
- guardian: `nameNight`, `saveMoment` and `removeMoment` errors had type and message swapped.
- Checked: guardian 414 tests, communication presence 24, about 140 browser flows with sample data on a production build, and the build with Our space off (`/our-space` and `/link` answer 404). Not checked: two real accounts, a real phone, the room features in this round.

**Phone layout pass (Ankur, 2026-12-23)**
- Phone (under 640 px): the movie ticket stands up, with the stub torn off at the bottom. The "You're together" bar shows its words, with the button across the whole bar. Headings are one size; "Ask a question" is only the plus. The two photos in the banner are 60 px (96 px from 640 px up). Example cards (before linking, or still empty) are the size of the real ones. The Up next and Memories rows fade out at their end (`.rowFade`). The question text is 22 px. The number of titles next to "Up next for us" is hidden.
- Tablet: smaller streak circles (they overlapped) and the plan line's button drops under its text.
- Checked with made-up data at 360, 375, 390, 700, 768, 1280 and 1440 px, all four languages at 360 px. Not checked: real accounts, a real phone, a production build.

**Country next to the clock, not the city (Ankur, 2026-12-23)**
- The banner shows "6:02 PM Türkiye", in the page's language. The country comes from the IP of that person's last visit; if the IP says nothing (localhost, home network) it is their timezone's country, and if that is unknown too only the time shows.
- guardian: `GET /our-space` returns `me.country` / `partner.country` (`my_country` when not linked), a code like "TR". Read on `GET /our-space` and `PATCH /me/timezone`; only the code is kept, in Redis for 90 days, never the address. No migration.
- Fixed on the way: `utils/geolocation.ts` cut IPv6 addresses at the first ":" and never found their country (also used for sign-in sessions and YouTube's region).
- A VPN shows the VPN's country.

**Moments in the room (2026-12-22, not committed)**
- **What** (canvas "Final · 9": Real-1-Room, Real-3-Details, Real-5-End), only for the linked couple while both are in this room:
  - **Name it:** a chip at the top left of the film, for a file or a screen share only (YouTube and links bring their own title). It shows tonight's name, else what is on now. Tap → a small box: type a name, or pick one of 3 titles from Up next; Enter saves, Esc closes, an empty name clears it. The name goes on tonight's memory.
  - **Save moment:** a star button next to volume. It saves the film's name and the minute, never a picture. A note on the film for 6 s: "★ Saved 18:05 · Theo sees it too · Undo". When the player can't know the minute (screen share, a file streamed from the other computer) it asks "Which minute of the film?", guessing from tonight's time; Skip saves it without a minute. On a narrow bar (panel open, 768–1023 px) the button is the star alone.
  - **Chat:** a grey line for each moment saved during this visit, for both ("You saved 18:05 · in Memories" / "Theo saved…"); an undone moment's line goes away. The lines keep their place when the room switches between phone and desktop layouts.
  - **Tonight's time:** "♡ 1h 12m together tonight" under the streak in the desktop panel, a chip on the phone.
  - **Leave:** after 10 min together (and a memory exists) Leave opens "That was 1h 12m together" with the polaroid, a pencil to rename, the streak, "Leave the room" and "Stay in the room", in place of "Leave Party?". Shorter nights and everyone else get "Leave Party?" as before. Like that window, Esc does not close it.
  - **Our space:** the memory window lists the saved minutes ("Saved moments · 0:05 · 2:19 · no minute ×2").
- **guardian:** migration `create-our-space-moments.ts` (`together_sessions.title`, table `saved_moments`). `GET /room-together` now also returns `night` {seconds, title, auto_title, source_type, memory_id, moments}. New: `PATCH /room-together/night` (name), `POST /room-together/moments`, `DELETE /room-together/moments/:id` (only the one who saved it; a memory that existed only because of moments goes with the last one before 10 min). A save makes tonight's memory at once; max 100 moments a night. Memories carry `moments`. Tests: `test/our-space/room-moments.test.ts` (16); all 391 passing.
- **costume:** `components/OurSpace/RoomNight.tsx` (chip, button, minute ask, note on the film, chat line, leave window), `Player`/`ControlBar`/`PlayerControls` take an `extraControl`, wired in the three players, `PlayerOverlay`, `Panel`, `ChatTab`, `RoomStreakBar`, `OurSpaceMemoryView`. Room polls every 15 s while together (was 30). PostHog: `our_space_moment_saved`, `our_space_moment_undone`, `our_space_night_named`, `our_space_night_closed`.
- **Tested 2026-12-22:** Maya (pane) + Theo (second browser) in one room: save, undo, the partner's line within 15 s, YouTube and a file, the minute ask (wrong entry, typed minute, Skip, Esc), Name it (suggestions, typed, focus back), leave window (rename, Stay, Back to Our space), under 10 min → "Leave Party?", partner gone → no button; en/tr/es/ar (Arabic RTL), 1280, 749, 375 and 360 px; tsc, eslint on new files, production build. Not tested: a real screen share (the test browser can't share a screen) and a real phone.

**Streak in the room (2026-12-21, pushed 2026-12-22)**
- **2026-12-25, computers:** the streak is a button in the room's top bar (`RoomTopBar.tsx`, `StreakPill`). A click opens only a progress bar, "3 min → 20 min" (sentences were built and rejected). Phones keep the line below.
- **What:** one line under the call row in the side panel, same box as "45 min left today": 🔥 N day streak · 12/20 min today with a thin bar; "Start your streak" at 0; "✓ Today counts" after 20 min. At the 20-minute moment a grey line drops into the chat for both ("20 min together · today counts for your streak"), only when it happens in this visit. Phone: a slim pill. Arabic mirrored.
- **When:** only for the linked couple, only while the room server says both are in **this** room. Guests and friends see nothing (no request made).
- **guardian:** `GET /our-space/room-together?room_id=` → `{together:false}` or `{together:true, streak:{current, today_seconds, today_done, goal_seconds}}` (`getRoomTogether`). No migration. Tests: `test/our-space/room-together.test.ts` (8), all guardian 375 passing.
- **communication:** join/leave change reports for one room now go to guardian one after another, each built at its turn (`reportChange` chains per room). Before, a reload sent "left" and "joined" at once and guardian could keep "left" last, so the line vanished for up to a minute. Test added; 24 passing in `our-space-presence.test.ts`.
- **costume:** `RoomStreakBar.tsx` (bar + chat line, polls every 10 s until both are seen, then every 30 s), `Panel.tsx`, `ChatTab.tsx` (shared `useChatSpot` for the link card and the line), `ourSpaceApi.ts`, `ourSpace.roomStreak` strings in en/tr/es/ar.
- **Clicked through with real rooms:** alone → nothing; partner joins → both see it; minutes tick; 20 min → streak +1, Today counts and the chat line for both; reload after → no repeat line; partner leaves → gone in seconds, back on return; 0 → Start your streak; reload → back in under 2 s; a guest in the room → couple still sees it and minutes still count, the guest sees nothing; guardian down → no crash, comes back by itself; Leave → Our space shows the same streak; en/tr/es/ar, 1440 px, 375 px, 360 px.

**Link in the room (2026-12-21, pushed 2026-12-22)**
- **When:** exactly 2 people in the room (`people` from communication counts every account once and every signed-out visitor), both signed in, not guests, neither linked, together 2 minutes. Only the room server's beats say who is in a room; the app never does.
- **guardian:** room requests are `couple_invites` rows with channel `room` + `target_user_id` (both already in the linking migration: **no new migration**). Routes: `GET /our-space/room-link?room_id=`, `POST /room-link/requests`, `POST /room-link/requests/:id/accept`, `DELETE /room-link/requests/:id`, `POST /room-link/dismiss` (`place: room | page`). Redis: `room-pair:<room>` (who is together since when), `room-link-no:<user>:<key>` ("Not now").
- **Card states:** ask (Link with Theo / Not now) → sent (Cancel) → the other sees asked (Accept / Not now) → linked ("♡ ostest_theo accepted · You're linked" line + card). Both pressing Link at once links them. People tab: a small Link / Accept on the other person's row.
- **Not now:** on the first card: no card about that person for 30 days. On a request in the room: hidden in rooms, it waits on the Our space page (the bell stands in for that only after linking) until it ends (7 days). On the page: hidden there and in rooms. The asker is never told.
- **D2 decided (owner 2026-12-21):** yes, the night counts. On linking in the room, the minutes they had already watched together (max 240) are credited as one beat: film-night memory at 10 min, streak day at 20 min. Both are marked "in this room" at once, so the asker sees "You're linked" on the next check (≤15 s), and Leave goes to Our space.
- **Events:** `our_space_linked {restored, via: "invite" | "room"}`, `our_space_room_link_requested {from: chat | people}`, `our_space_room_link_dismissed {step: ask | asked}`.
- **Tests:** guardian `test/our-space/room-link.test.ts` (23), all guardian 367 passing; communication `our-space-presence.test.ts` 23 passing (the 10 failures in `room-capacity` and `activity.e2e` are old: they fail on untouched code too).
- **Clicked through with two real browsers:** card after 2 min (not before), Not now on both cards, send, Cancel, both pressing Link at once, Accept in the chat and on the People tab, Accept from the Our space page after leaving, request still there after a reload, 3 people → no card, a guest → no card (and a forced request is refused), credited minutes (25 min → memory + streak day), Leave → Our space, a failed request (error message, card stays), keyboard only (focus stays in the card), en/tr/es/ar (Arabic right to left), 1440 px, 375 px and 360 px.
- **Found and fixed while testing:** the card blinked out after Link (`upsertQueryData` runs `transformResponse` again; now `updateQueryData`); the asker waited up to a minute for "You're linked"; the asker's Leave went home instead of Our space; a failed request left an unhandled error in the console; keyboard focus fell out of the card when its buttons changed; the screen-reader name of "Request sent" was wrong.

**Full click-through, round 1 (2026-12-20, not committed)**
Tested by hand with a fresh couple (Ava + Ben): linking (every invite state), dates, Up next (all sources, bad link,
duplicate link, edit, mark watched, put back, Pick for us), movie night (title not on the list, other day).
Found and fixed:
- guardian: a moved date replaced the partner's "added a date" note only by adding a second one; a deleted date left
  its note. Now the old note goes (`deleteByPayload`), with tests.
- guardian + costume: Remove on a title had no way back. Now "“Title” removed · Undo" for 6 s (PATCH status active
  also finds a just-removed title; a link already back on the list gets 409). The toast lives in WatchlistWindow and
  UpNext, so it survives the list emptying or the window closing.
- costume: the movie night ticket opened only with a mouse. Now focusable, Enter/Space open it.
- costume (asked by Zümra): Up next tiles show ⋯ instead of the pencil, with the same menu as See all. The menu is one
  shared `TitleMenu`; on the row it is portaled (the tile clips) and placed inside the screen. Arrow keys, Home/End,
  Esc (closes only the menu) and Tab work, and focus goes back to the ⋯.
Round 2, same day: today's question (both ask, hidden until answered, saved as a memory), movie night change /
call off / keep, memories (bad photo, open, question memory), live card, bell, streak states, en/tr/es/ar with ar on a
375 px phone (every window fits and closes; chip rows scroll sideways by design), server down / back, unlink and
link again ("Welcome back", everything returns). Found and fixed:
- guardian: "Maya answered · Answer to see it" stayed in his bell after he answered too. Now removed in the same
  transaction (`deleteByPayload` takes a transaction), with a test.
- guardian: "Theo added X to your list" kept the old name after a rename. A rename now updates the note's title
  (`findByPayload`), with a test.
- costume (app-wide, `context/AuthGuard.tsx`): when the server could not be reached at page load (deploy, restart,
  5xx, 429) every user was signed out. Now only a 4xx answer to /verify-token signs out; Our space shows
  "We couldn't load Our space · Try again" and comes back by itself.
Not tested: a real photo upload (the local .env points at the real S3 bucket), the free-plan 45-min line (needs a
long file), a real phone. Both Pick for us and Add a title have no X on phones by design (tap outside closes).
Test accounts Ava and Ben and all their data are deleted; Maya and Theo stay for her own testing.

Round 3, rooms (2026-12-20, real rooms with communication running, Maya in the pane + Theo in a second headless
Chrome): Watch together picker -> /sync -> room; Theo sees "LIVE · Maya is watching · <title> · Join" in ~8 s and the
bell note, which is marked read once they meet; Join from the live card and from the bell; "You're together · N min
today · Back to the room" in a second tab (the room's own stale-socket handling keeps one Maya); minutes counted,
night memory saved at 10 min (named after the video), streak day at 20 min ("1 day streak · Today counts"); Leave
sends both to /our-space, the other sees "Maya is watching · Join"; host leaving clears both live states; Up next
"Watch now together" opens a room with the title's link; a game from Play together shows "Maya is playing".
Room windows checked with the Modal focus change: "Your watch party is ready" (copy link, Esc), Change content
(Esc, focus back), Add video calls (Esc, focus back); "Leave Party?" ignores Esc on purpose (closeOnEscape=false).
Found and fixed: a game opened from Play together, /games or Discover sent no name, so the partner read
"Maya is playing · game" and the night had no title. `useOpenActivityRoom` now sends the catalogue title, as the
room's own game picker already did (not committed).

**PostHog events (2026-12-20)**
- 16 events, all named `our_space_…`, defined with their properties in `lib/analytics/events.ts` (OUR SPACE EVENTS, `trackOurSpace`).
- Most are sent from `lib/store/ourSpaceAnalytics.ts`, a listener on the store: only once the server has accepted the change, from whichever window made it. A refused or failed request sends nothing (tested).
  - Linking: `invite_created` (channel), `invite_viewed` (state, signed_in; once per invite per visit), `linked` (restored), `unlinked`.
  - Memories: `memory_added` (kind, has_photo), `memory_deleted`.
  - Up next: `title_added` (source), `title_picked`, `title_watched` (source).
  - Dates and movie night: `date_added` (kind), `movie_night_planned` (from_list), `movie_night_cancelled`.
  - Daily question: `question_asked` (from_idea), `question_answered` (completed = both answered).
- Three are sent from the buttons, because no request marks them: `watch_started` (via menu or title, source), `partner_joined` (via live, bell or ticket).
- In the room (2026-12-21/22): `room_link_requested` (from), `room_link_dismissed` (step), `moment_saved` (source; minute = player, typed or skipped), `moment_undone`, `night_named` (from_list), `night_closed` (choice = our_space or stay).
- No titles, answers, names or emails are sent.
- Tested in the browser (2026-12-20): every event fired once with the right properties, as Maya and as Theo, including unlink and relink. A failed save sent nothing. Production build OK. Not tested: `has_photo: true` (needs a photo upload) and `signed_in: false` (opening an invite signed out); both are the same one line as the cases that were tested.
- Locally the PostHog key is off, so events only show in the console as `📊 [Analytics] our_space_…`. On the live site they go to PostHog once `NEXT_PUBLIC_OUR_SPACE_ENABLED` is on.

**Memories See all window (2026-12-20)**
- guardian: `GET /our-space/memories?filter=all|nights|questions|added&cursor=<memory id>` gives 20 a page, newest first (date, then time added, then id), plus `next_cursor` and the count for each filter. A deleted memory still works as a cursor; another couple's memory gives 400. No new table or migration.
- costume: `OurSpaceMemoriesWindow.tsx`. "See all" sits next to "+ Add" on the Memories row and shows once there is a memory. Filters with counts, month headings (the year added when it isn't this year), 5 columns (4 under 1024 px, 2 on the phone sheet with Add pinned at the bottom), more loads on scroll, skeletons while loading, "Try again" on an error. Tapping a polaroid opens the same memory window on top; renaming, deleting and adding update the list and the row. A new memory glows in its place; if the filter hides it, the list switches to All.
- Shared fixes: only the top window answers Esc/Tab (`Modal.tsx`), and the "added" toast is portaled to the body so it shows over windows.
- Second test pass (her "every scenario" check, 2026-12-20) found and fixed:
  - Paging lost memories when many were written in the same millisecond: Postgres keeps microseconds, a JavaScript Date doesn't, so the page edge is now compared inside the database (test added).
  - "Theo added a memory" in the bell did nothing when the memory wasn't among the 8 on the row (an older date): See all now opens, loads pages until it finds it, scrolls to it and makes it glow.
  - Keyboard focus fell onto the page after a delete, on "Delete for both?" and after renaming: it now stays in the window ("Keep it" gets the focus, then the button you came from). Tab can no longer leave an open window.
  - After adding a memory, the list jumped back to it each time an older page loaded while scrolling; it scrolls to it once now.
- Third pass (the partner changes memories while the window is open, 2026-12-20):
  - Before: the row caught a partner's new memory (bell count), the open window never did, and a partner's rename or delete reached neither (no bell note).
  - Now `GET /our-space/status` also gives `memories_changed_at` (newest `updated_at` of the couple's memories, deleted ones too). The page already asks every 30 s; when it moves, the row and the window reload. Tested: add, rename, delete by Theo show for Maya within about 15–30 s, counts too; the list doesn't jump when one is added above where you are.
  - An open memory shows the partner's new name; a rename being typed is kept. Saving a rename of a memory the partner just deleted says "This memory was deleted." and closes; deleting it too just closes.
  - Messages (errors, notices) now render in the body above open windows (`app/ClientRoot.tsx`); before, they showed dimmed behind any window in the app.
- Final check (2026-12-20): all 343 guardian tests; communication untouched; costume type-check and lint add no new errors (the old ones in other files stay); production build OK; no console or hydration errors. The shared window changes were also tried outside Memories: "Join with a code" (Tab stays in, Esc closes, focus back on the button) and Up next's list and add windows. A message on a page with no window open shows as before.

**Live status**
- Rooms report a join or a leave **the moment it happens**: a `live_only` report that counts no minutes, and `left_user_ids` clears the person at once.
- The 60 s beat still counts the minutes.
- The page checks `/live` every **10 s** (the plan said 20 s).
- A room whose **host has left counts as over**: it is not reported, and everyone in it is cleared. Joining it would only show "Session ended".

**Leaving a room**
- Everyone goes to **Home** (changed 2026-12-30; `components/Room/useRoomHeaderActions.tsx`).
- The old "Failed to join room" pop-up after Leave is fixed: the room no longer re-joins on its way out (`context/RoomContext.tsx`).

**Linked page**
- Every section always shows. A section stays a faded example card until it has real data, and tapping it starts that feature. No "Example" badge anywhere (her call 2026-12-19); the fading alone says it.
- The visit card stays the example until a visit is added; then it is the real countdown.

**Watchlist**
- No hearts and no ratings; it is a plain shared list.
- The same link can't be added twice (409 `ALREADY_ON_LIST` / `ALREADY_WATCHED`, also on edit and put back).
- `thumbnail_url` holds YouTube/link pictures.
- The list window is the **poster shelf** (canvas page f12, look A):
  - 5 columns on desktop, 4 under 1024 px, 2 on phone.
  - On phone, tapping a poster opens the menu.
  - No subtitle line under the title.
- "Make it movie night's film" waits for Phase 4.

**Bell**
- Polls; notes never go by email (email is only for the invite and the movie-night reminder).
- Items carry the partner's name.

**Streak**
- The day boundary is the inviter's midnight; the nudge comes at 20:00 the couple's time, only when the streak would be lost.

**Our choices inside Phase 2**
- One session can span different sources in one room, but games split by game.
- A night is named after what is on at 10 min.
- Beats under 45 s apart are ignored.
- One "is watching" note per person, per room, every 6 h.

**Dates + visit (Phase 4, first part)**
- Missing screens drawn on canvas page **"NEW · 13 Dates + visit"**: Add a date window (every kind), tap a page (Edit / Delete / Hide), the visit card's states, bell notes, phone, Arabic. Approved 2026-12-15.
- costume (uncommitted): `components/OurSpace/OurSpaceDates.tsx` (pages row, visit card, Add a date / tap / delete windows), `ourSpaceApi` dates endpoints, bell notes in `OurSpaceBell.tsx`, strings under `ourSpace.dates` and `ourSpace.bell` in all 4 languages.
- The visit countdown card (example) opens **"Add your next visit"**: only the visit, no other kinds, in a narrower window (her call 2026-12-19). Beside the calendar page day, month and year stand one under another (birthday, anniversary and visit); "Something else" keeps them in one row under its name. On phones they stay in one row under the page.
- Day 1 (no stored date yet): "Your days, together" with "?" pages for my birthday and our anniversary, plus the holidays. The gold ring goes on the closest page; a bell note's page gets it instead.
- On the day: the title becomes "It's Maya's birthday 🎂" (etc.), confetti, and "Watch together tonight" opens the Watch together picker.
- After a save the row slides to the new or moved page. When the partner adds a date, the bell's new note also refreshes the page, so it shows without a reload. A one-time day (visit, "Every year" off) picked in a month already gone this year moves to next year by itself. Phone pages (150 wide) use a smaller name so two-line names (Turkish) still fit.
- guardian (uncommitted): table `important_dates` (`migrations/create-our-space-dates.ts`), `services/our-space-dates.service.ts`, `jobs/date-reminders.job.ts`. Routes: `GET/POST /dates`, `PATCH/DELETE /dates/:id`, `PUT /dates/holidays`. `GET /` now also returns `dates` {items, hidden, count}.
- Rules: each person adds and changes only their own birthday (day + month); one anniversary per couple (year optional, gives "2 years of us"); a visit is one full date, today or later, and the closest one is the countdown; own days have a name + picture, every year or one day only. New Year's Eve and Valentine's Day are not stored; either partner hides or brings them back for both.
- "Today" is the viewer's own clock (`users.timezone`). The bar on the visit card fills from `set_at` (when the day was set or moved) to the day.
- Bell: `partner_added_date` (on add, and when the day moves; a new name alone sends nothing) and `date_soon` 3 days before, from 09:00 on the couple's clock, once. A birthday's note only goes to the other person. No email.
- Feb 29 falls on Feb 28 in other years. At most 60 days per couple.
- Not in this part: "Plan a movie night" (comes with movie night) and "Give her Couple" (Phase 8) under the pages.

**Add a memory (Phase 6, first part)**
- Built from canvas boards AddMem-Desktop, AddMem-Phone, AddMem-States. Desktop: a 900 px window, live polaroid on the left. Phone: a sheet from the bottom with Take photo / Library and Save pinned at the bottom.
- Kinds: a day together, a film night away from Movmash (place: cinema / home), something else. Name (max 120), a day (today or earlier, the adder's own clock), and either our painting (visit, couch, cinema, hero, memory; each kind has a default) or their own photo. Paintings are picked on desktop only; on phone the kind's default is used.
- The photo uploads as soon as it is picked (kind `memory_photo`), so Save is quick. Only your own ready photo, and not one already on a memory.
- After saving: the polaroid glows with sparkles and comes first in the row (even if older than the eight shown); a cream toast "Added to your memories · Maya can see it" with Undo stays 6 s.
- Tapping any memory opens it (canvas board Memories-v1-Actions, "5 · Open a memory"): the big polaroid (full photo) and its details. Details are When / What / Added by for added memories, and When / Watched together / How for saved nights. Under them: **Rename** (typed right on the polaroid's caption, "Maya sees the new name too", board "2 · Add a name") and **Delete** (board "3 · Delete": "Delete for both of you?", Keep it / Delete for both). On phone it is a sheet from the bottom. Any memory can be deleted; deleting removes the photo from the bucket and takes back the partner's bell note. "Watch it again" from the board is dropped (owner's call 2026-12-20).
- Bell: `partner_added_memory`, "Theo added a memory", the name in handwriting and the photo/painting in a cream frame. Tapping it scrolls to the memory and makes it glow. No email. Added memories never change the streak or hours.
- Ways in: the "+ Add" pill and the empty frame at the end of the Memories row, and the example card before any memory. "After a visit ends" and the See all window's own button come with the See all window.
- Not yet: changing the picture of a saved memory (the boards mention it; not in the See all window either).
- guardian: `services/our-space-memories.service.ts`, `POST /memories`, `DELETE /memories/:id`, memory view now has `created_by`, `art_key`, `place`, `photo_url`, `photo_thumb_url`. New column `memories.place` (`migrations/add-our-space-memory-place.ts`).
- costume: `components/OurSpace/OurSpaceAddMemory.tsx`, `components/OurSpace/OurSpaceMemoryView.tsx` (open a memory), `MemoriesRow` in `OurSpaceTogether.tsx`, bell row, strings under `ourSpace.memories` in all 4 languages. Two new paintings: `cinema.webp`, `couch.webp`.

**Movie night (Phase 4, last part)**
- Built from canvas page **"NEW · 14 Movie night"** (boards MN-1 Plan, MN-2 Ticket, MN-3 Bell, MN-4 Phone, MN-5 Arabic).
- One planned night per couple. Planning again changes it (the window says "Change movie night"). The start is one moment (UTC); each person sees it on their own clock, both times shown in the window and on the ticket.
- The ticket: with nothing planned, the faded example (A). Planned: title, the length chip (files only), DATE / YOU / partner, "STARTS IN 2d 4h" (B). On the day: "ADMIT TWO · TONIGHT", hours and minutes (C). From 15 min before until 3 h after: "ADMIT TWO · NOW", "IT'S TIME"; if the partner is in a room, their face and "Join Maya" (D). A free viewer sees the "Free rooms stop at 45 min a day" line with "Get Couple · price/mo", also when the length is unknown and on the example ticket once linked; only a title known to fit in 45 min hides it (Ankur, 2026-12-23); the price comes from the plan list, so it is right on the live site (E). 3 h after the start the ticket goes back to A, also on a page left open.
- Tap the ticket: Open our room / Change / Call it off ("Call off movie night?", Keep it / Call it off).
- "Open our room": joins the partner's room, or your own if you are in one; otherwise starts the night's title the way Watch now does (link → room with it, screen → screen share, your own file → file picker). A file on the partner's computer, "Decide later" and a typed title open the Watch together picker.
- Ways in: the example ticket, and **"Make it movie night"** in a title's ⋯ menu in the list window (that title comes chosen).
- The plan window (reworked after her review 2026-12-19, quieter than board MN-1): titles as poster rows with no boxes, a pink check on the chosen one; "+ Something not on our list" opens a name and an optional link (YouTube or any page, "youtu.be/…" works without https). Left empty, it folds back to the plain "+" line and the earlier title. A typed title is **added to "Up next"** (with its link, else "Decide later") and planned with it, so "Open our room" can start it; a full list plans it by name only. One "When?" with the day chips and the time; the partner's time is one plain line ("That's 9:30 AM for Maya."), shown only when their clock reads differently. No email switch and no "Maya gets a note" line. Day chips: Tonight, Tomorrow, the next 2 days, and "Other day" (a calendar up to 60 days ahead). Times every 30 min (a planned night keeps its own time). Changing the day keeps the time unless it has passed. After 11:30 PM "Tonight" is greyed out and the window opens on Tomorrow.
- Bell: `partner_planned_movie_night`, `partner_changed_movie_night` (only when the time or title changes), `partner_cancelled_movie_night` go to the other person; `movie_night_soon` goes to both. Tapping one scrolls to the ticket.
- Email "Movie night in 1 hour: {title}", in each person's own language and clock, from the job `jobs/movie-night-reminders.job.ts` (every minute, once per night). A night planned less than an hour ahead gets no reminder. **It always goes, one hour before, to both** (her call 2026-12-19): no switch, no "Turn them off" link. The old Phase 0 setting `couple_members.email_movie_night` (and `email_movie_night` on `PATCH /members/me`) is no longer read; it can be dropped later.
- The email's language: the page now sends the app language with the timezone (`PATCH /me/timezone` gets `locale`), saved in the new column `couple_members.locale`.
- guardian: table `movie_nights` (`migrations/create-our-space-movie-night.ts`, also adds `couple_members.locale`), `services/our-space-movie-night.service.ts`, `repositories/movie-night.repo.ts`, `emails/our-space-movie-night.ts` + template. Routes: `GET/PUT/DELETE /movie-night`. `GET /` now also returns `movie_night` and `movie_night_mail`. "Skip" from the old API list was not needed (calling off covers it).
- costume: `components/OurSpace/OurSpaceMovieNight.tsx` (ticket + windows), wiring in `OurSpaceHome.tsx`, `OurSpaceExamples.tsx`, `OurSpaceBell.tsx`, `OurSpaceWatchlist.tsx` (menu item; `Art` and `toLink` are shared with the plan window), `OurSpaceTimezoneSync.tsx` (sends the language), strings under `ourSpace.movieNight` (+ bell, watchlist) in all 4 languages.

**Daily question**
- Built from canvas page **"NEW · 15 Daily question"** (boards DQ-1 Card, DQ-2 Ask, DQ-3 Bell + memory, DQ-4 Phone, DQ-5 Arabic).
- **Each of them asks one question a day** (her call 2026-12-20): one every 24 h per person, so the card holds at most two, the older first. A question can't be changed or taken back. It stays **24 h** from when it was asked, then goes away quietly (no note); its asker can ask the next one from then. Nothing is asked on its own: with no question on the card it offers 3 of our 40 ideas ("Other ideas" shows 3 more) and "Write your own"; with one on it, "Ask a question" sits in the card's header while you still can, else "Next question in 5h". The window's button says **"Ask now"**.
- **Two questions are a slider, not a taller card** (her call 2026-12-20): one question at a time, swipe or tap a dot for the other; the card takes the height of the one on screen. It opens on the newest question still waiting for your answer, and jumps only when a question comes or goes, never on a routine check.
- **Live:** the card asks guardian every 5 s while the page is in front (and on coming back to it), so the partner's question and answers show up without a reload. Your own question or answer lands on the card the moment guardian takes it. When the partner's answer completes a pair, the Memories row reloads too.
- Tapping an idea opens the Ask window with it in the box; it can be changed. An idea sent as it is keeps its key, so each person reads it in their own language; changed words are sent as typed. Ideas this couple already asked come last.
- Each answers once and cannot edit it. The other's answer is blurred with "Answer to see it" until you answer too ("your turn" shows when they answered first). The blur is not their words: guardian does not send them before you answer.
- When both answer: "Saved to your memories". The answered pair stays on the card until its 24 h are up.
- Memory: a `question` memory is made when the second answer lands, dated on the couple's day. In the Memories row it is a paper card with the question ("Today's question" · date · who asked); opening it shows both answers; "Delete for both" only (no rename). Deleting it does not bring the question back.
- Bell: `partner_asked_question` (the question as the second line) and `partner_answered_question` ("Maya answered · Answer to see it", or "Maya answered too · See both answers"). Tapping one scrolls to the card. No emails.
- A double tap on Ask sends one question; an answer refused (ran out of time, answered from another tab) shows a short message and reloads the card.
- guardian: tables `daily_questions` + `question_answers`, and a foreign key + unique index on `memories.question_id` (`migrations/create-our-space-questions.ts`); `services/our-space-question.service.ts`, `services/our-space-question-ideas.ts` (the 40 ideas in 4 languages), `repositories/question.repo.ts`. Routes: `GET /questions/today` (`{questions, next_ask_at}`; reading never writes), `GET /questions/ideas?locale=`, `POST /questions` (409 `ASKED_TODAY`), `POST /questions/:id/answer`. The database keeps one open question per asker (unique index `daily_questions_one_open_each`). Memories carry `question` with both answers.
- costume: `components/OurSpace/OurSpaceQuestion.tsx` (card, Ask window, paper card), wiring in `OurSpaceHome.tsx`, `OurSpaceExamples.tsx`, `OurSpaceBell.tsx`, `OurSpaceTogether.tsx` (Memories row), `OurSpaceMemoryView.tsx`; strings under `ourSpace.question` (+ bell) in all 4 languages.

**Up next tiles** (her call 2026-12-20)
- A tile on Our space no longer opens the big window. Hover (a tap on phones) shows **Watch now** (or "Add source" for a title with nothing to play) and an **Edit** pencil on the tile itself. Only **See all** opens the window, and it now shows on phones too.

**Plurals**
- The i18n has no ICU, so count labels pick a key with `Intl.PluralRules`. Arabic has six forms.

### Before launch (Ankur, on the live site; one list, at the end)

✅ **Live since 2026-12-25, 00:15.** guardian, communication and costume are deployed and both switches are on. The server's settings file was older than `.env.staging`: `RESEND_API_KEY`, `BILLING_EMAIL_FROM`, `CONTACT_EMAIL_TO`, `APP_URL` and `EMAIL_LOGO_URL` were missing, so invite emails failed and invite links pointed to movmash.com. Added 00:23 (billing and contact emails go out since then too). A new guardian setting must always be added on the server as well. Still to do: the test with two real accounts and a real phone. To hide it: `OUR_SPACE_ENABLED=false` in the server's `env/guardian.env` + `docker compose up -d --no-deps guardian`, then `NEXT_PUBLIC_OUR_SPACE_ENABLED` off in Vercel + redeploy.

**How it goes live:** a push to `dev` deploys guardian and communication by itself, so the database updates must be done **before** the guardian PR is merged. The server reads its own settings file (`env/guardian.env` in the compose folder), not the one in git: changing `.env.staging` alone does nothing there. costume is on Vercel.

✅ **All 10 are on the live database (2026-12-24).** Compared read-only with the test database: 14 tables, 161 columns, 38 indexes, 48 constraints and 12 enums are the same, and the new tables are empty. If a model changes before launch, its new migration still has to run there.

**Run on the live database before the guardian deploy** (in order, skip any already run):

`.env.staging` says `DB_HOST=localhost`, which is the server's own database. Started from a laptop, the same command would touch the laptop's database, so go through an SSH tunnel and check the database name the script prints.

1. `migrations/create-our-space-foundation.ts`
2. `migrations/create-our-space-linking.ts`
3. `migrations/create-our-space-together.ts`
4. `migrations/create-our-space-watchlist.ts`
5. `migrations/create-our-space-dates.ts`
6. `migrations/add-our-space-memory-place.ts`
7. `migrations/create-our-space-movie-night.ts`
8. `migrations/create-our-space-questions.ts`
9. `migrations/create-our-space-moments.ts` (Name it + Save moment: `together_sessions.title`, table `saved_moments`)
10. `migrations/add-user-avatar-key.ts` (`users.avatar_key`; every sign-in reads it, so sign-in breaks without it)
11. `migrations/add-couple-cover-key.ts` (`couples.cover_key`, 2026-12-28; Our space breaks without it)

**Upload the art:** the 6 webp files in `Movmash/our-space-art/` (now also `cinema.webp` and `couch.webp`) go to `asset.movmash.com/our-space/` (`NEXT_PUBLIC_OUR_SPACE_ART_BASE`).

**Set the env values on the live servers:**
- guardian: `OUR_SPACE_ENABLED` (`false` in `.env.staging` since 2026-12-24; on launch day set it to `true` in the server's settings file and restart guardian). The photo values were taken out of `.env.staging` and must never be committed there (the file is in git). Only if photo uploads are switched on: `OUR_SPACE_MEDIA_*` (bucket, region, CDN URL, access key, secret), `CLOUDFRONT_KEY_PAIR_ID`, `CLOUDFRONT_PRIVATE_KEY`.
- costume: `NEXT_PUBLIC_OUR_SPACE_ENABLED`, `NEXT_PUBLIC_OUR_SPACE_ART_BASE`.

**The old IAM access key** of `guardian-our-space-media-staging` was pasted in a chat, so it is switched off (Inactive) since 2026-12-24; photo uploads don't work anywhere until there is a new one. Still in the private bucket: 4 test files (2 memory photos, couple `163965d1…`), probably Zümra's; delete them once she agrees. Before photo uploads come back, make a new access key and a new CloudFront signing key (guardian `docs/our-space-media.md`).

**Fix the seed:** `scripts/seed-subscription-plans.ts` still prices Couple monthly at 3.99; it should be 5.99 (D5). The live site already charges 5.99 (yearly 33.99, checked 2026-12-24): don't run the seed there before it is fixed.

**Old issues found along the way (not Our space):**
- communication `test/room-capacity.test.ts` fails 6 tests on `dev` already. The seat logic changed and the test was not updated.
- ~~costume `context/AuthGuard.tsx` signs people out when verify-token fails for any reason, including the API being down.~~ Fixed on `our-space` (e29c70f): only a 4xx answer signs out. Ankur to review it in the costume PR.

### Running it locally
- Configs in `Movmash/.claude/launch.json`: `guardian-dev-nomail` (no email; logs the invite link), `communication-dev`, `costume-dev-ourspace`, `our-space-art`.
- guardian does not reload on change: restart it after backend edits.
- communication runs from `dist`: run `npx tsc -p .` (4 old errors in `activity.handler.ts` are harmless), then restart.
- Tests use the local DB `movmash_test`. Photo tests use the live bucket; delete test photos afterwards.

---

**Designs:** canvas https://claude.ai/artifact/WQHdxXk21aKAtUM8YvSnPQ. Final so far: Our space desktop/phone/RTL (v9), calendar dates, Memories (polaroid look), Add a memory, Watchlist as windows on Our space. Since then also final: linking screens (page "Final · 10 Linking"), live button + source picker + bell (page f11), list window as a poster shelf (page f12, look A). **Still to design:** Games, the daily-question flow, the movie-night picker, notification settings. Backend work for those can start before the screens are final.

---

## 1. Rules the build must follow (all decided)

| Area | Rule |
|---|---|
| Who | Our space is **free for everyone**. Everyone lands on Home (changed 2026-12-30). |
| Money | Unchanged: the 45-min free limit belongs to the **room host**. No cheap one-night pass. |
| Linking | Invite by email (one-time link, max **3 email invites/day**, never reveal whether an email has an account) or copy/share the link. Link works **once**, expires in **7 days**. Accept needs Google sign-in. **One partner at a time.** |
| Unlink | Either partner, instantly. Data is **hidden, not deleted**. The **same two accounts** relinking get everything back. A new partner starts empty. |
| Together time | Recorded only when **both partners are signed in and in the same room**. Saved: date, minutes, source type (file / screen / YouTube / link / **game**), title. Nothing is detected from the video itself. |
| Memory | A night becomes a memory after **10 min together**. Title = the typed name, otherwise YouTube title, file name, or "Screen share". **Game nights count too** ("Game night · Connect 4"). |
| Streak | Counts **days in a row** with at least **20 min together** (watching **or playing a game**). The day ends at the **inviter's midnight**, with a nudge at **20:00 inviter time**. Missing a day resets it to 0. Every 7 days is celebrated as a week. |
| Hours | Total plus per-source totals, from **watching only (games don't add hours)**. They **never go down**, even when a memory is deleted. |
| Saved moment | Film name + minute only. **No image.** No ratings. |
| Memories | Either partner can rename or delete ("Delete for both of you?"). Deleting never changes the streak or hours. |
| Daily question | Either partner asks (own text or a suggestion). One open question per couple, for 24 h. Both answer. Your partner's answer is revealed after you answer. Answered pairs go to Memories. Unanswered questions expire. |
| Watchlist | A plain shared list, with no hearts and no posters. Each title has a **source**: link/YouTube, file on a computer (name only, never uploaded), screen share, or decide later. Pick for us (2+ titles). Actions: Watch now, Make it movie night, Mark watched, Remove. Lives in **windows on Our space** (no separate page). |
| Movie night | One at a time. Can be skipped. Shown in both partners' times. The email reminder can be turned off. A free host sees the "film is longer than 45 min" line linking to the normal monthly plan (**Couple, $5.99/mo**). |
| Dates | Calendar pages: birthdays (each person adds their own), anniversary, visit, custom dates, plus New Year's Eve and Valentine's Day (each can be switched off for both of you). Bell reminder 3 days before. |
| Notifications | In-app bell. Email is used **only** for the invite and the movie-night reminder. |
| Accounts | There is **no account-deletion feature**, so Our space needs no deletion flow. Foreign keys still use `ON DELETE CASCADE`, so an admin delete through `DELETE /users/:id` leaves no orphan rows. |
| Memories look | **Polaroid sample A** (wall). "Add a memory" with a painting; the optional photo is hidden for launch. |
| Release | **Everyone at once**, no beta group. |
| Profile photo | The Google photo by default, or one of 10 drawn avatars. Uploading an own photo is hidden for launch. |
| Languages | Every string in en / tr / es / ar. Arabic must be correct right-to-left. Every phase ships with all 4 languages, RTL and the phone layout, never "later". |

---

## 2. How it fits the current system

```
costume (Next.js)                 guardian (REST + Postgres + Redis)            communication (Socket.IO)
──────────────────                ─────────────────────────────────             ─────────────────────────
/our-space pages  ──REST──►  /api/v1/our-space/*  (new module)  ◄──API key──  room presence heartbeat
ourSpaceApi (RTK Query)        couple, invites, memories, ...                  (every 60 s per room)
bell (polls)                   jobs: nudges, reminders                         saved moments (Phase 7)
photo upload ──presigned──► S3 private bucket ──CloudFront signed URLs──► <img>
```

- **guardian owns all Our space data.** It is a new module following the existing layers: `routes → controllers → services → repositories → models`, with Joi schemas, CASL rules ("only members of this couple") and Winston logging.
- **communication stays simple.** It doesn't know about couples. Every 60 s, per room, it reports *which signed-in users are present* and *what is playing*. guardian works out which of them are a couple. This reuses the existing `protectWithApiKey` and `guardian.service.ts` pattern (like `captureWatchTime`).
- **costume:** a new `ourSpaceApi` RTK Query slice, `/our-space` routes, and sidebar/tab changes. Shared visual tokens go in `components/UI/classTokens.ts`, and strings in `i18n/messages/{en,tr,es,ar}.json`.
- **Live status** ("Maya is watching · Join"): guardian keeps a Redis key per couple (TTL 150 s), refreshed by the heartbeat and by an instant report on every join/leave. The Our space page polls `GET /our-space/live` every 10 s while the tab is visible. A room whose host has left is over.
- **Jobs:** guardian already uses `setInterval` jobs (`expired-subscriptions.job.ts`). The new jobs follow that pattern and take a **Redis lock** (`SET NX EX`), so they stay safe if guardian ever runs more than one instance.
- **Migrations:** dev auto-syncs (`sequelize.sync({ alter: true })`). Staging and production get one `ts-node` script per phase in `guardian/migrations/`, written with `CREATE TABLE IF NOT EXISTS`, same as today.
- **Release:** everyone at once. We still keep a single **off switch** (`OUR_SPACE_ENABLED` env in guardian + `NEXT_PUBLIC_OUR_SPACE_ENABLED` in costume), so the feature can be hidden quickly if something breaks after launch.

---

## 3. Database design (guardian, Postgres)

All tables use `id UUID`, snake_case and `created_at/updated_at`, like the existing ones. Foreign keys to `users` use `ON DELETE CASCADE` unless noted otherwise.

### 3.1 Changes to existing tables

| Table | Change | Why |
|---|---|---|
| `users` | + `timezone VARCHAR(64)` (IANA, e.g. `Europe/Istanbul`), set from the browser on login/visit | Partner times, the streak day, the 20:00 nudge, reminders |
| `users` | + `locale VARCHAR(8)` (if not stored yet) | Email and notification language |

### 3.2 New tables

**`couples`**: one row per *pair of accounts*. It is reused when the same two accounts relink.

| Column | Type | Notes |
|---|---|---|
| user_low_id, user_high_id | UUID | The two ids, sorted. **UNIQUE(user_low_id, user_high_id)**, so relinking finds the same row and the data comes back |
| inviter_id | UUID | Whose midnight ends the streak day |
| day_timezone | VARCHAR(64) | The inviter's timezone. Updated when the inviter's timezone changes |
| status | ENUM active, unlinked | |
| linked_at, unlinked_at | TIMESTAMPTZ | |
| current_streak, best_streak | INT | Cached; recomputed from `streak_days` |
| last_streak_day | DATE | |
| total_seconds | BIGINT | Cached sum of together time (never decreases) |
| seconds_by_source | JSONB | `{file, screen, youtube, url}` cached. Game time is **not** added here or to `total_seconds` |
| show_new_year, show_valentines | BOOL | Holiday dates on/off for both |

**`couple_members`**: enforces "one partner at a time".

| Column | Notes |
|---|---|
| couple_id, user_id | |
| is_active | **Partial unique index on `user_id` WHERE is_active**, so a user can't be in two active couples |
| photo_key | Their own Our space photo in S3 (null = use the Google photo) |
| email_movie_night | BOOL, default true |
| last_seen_at | For "new" badges |

**`couple_invites`**: email invites, share links, and later the in-room link request.

| Column | Notes |
|---|---|
| inviter_id | |
| channel | ENUM email, link, room |
| email | Only for the email channel (used to send; never used to check for an account) |
| target_user_id | Only for the room channel |
| token_hash | SHA-256 of the token. The raw token exists only in the link |
| status | ENUM pending, accepted, cancelled, expired |
| expires_at | +7 days |
| accepted_by, accepted_at | |

Rate limit: count email invites per inviter in the last 24 h (max 3), plus a Redis counter as a fast check.

**`link_prompt_dismissals`**: "Not now" on Door A / the room link card. Columns: `user_id, other_user_id, until` (+30 days).

**`together_sessions`**: one row per continuous watch together. This is where hours come from.

| Column | Notes |
|---|---|
| couple_id, room_id | |
| started_at, last_beat_at, ended_at | A new session starts when there has been no heartbeat for more than 5 min |
| seconds | +60 per heartbeat while both are present (game sessions are stored, but not added to the hour totals) |
| source_type | ENUM file, screen, youtube, url, game |
| auto_title | YouTube title / file name / "Screen share" |
| local_date | Date in `day_timezone` when the session crossed 20 min (or its start date) |

**`streak_days`**: `couple_id, day DATE, seconds`. **UNIQUE(couple_id, day)**. A day counts once it has 20 min of watching or playing together. The streak is computed from these rows, so no midnight job is needed.

**`memories`**

| Column | Notes |
|---|---|
| couple_id | |
| kind | ENUM film_night, game_night, moment_group, question, day_together, other |
| session_id | For film nights (null for added memories) |
| question_id | For question memories |
| title | Editable by either partner |
| happened_on | DATE |
| photo_key | Optional (Add a memory only) |
| art_key | Preset painting when there is no photo |
| created_by | null = created by the system |
| deleted_at | Soft delete. **Deleting doesn't touch sessions, streak or hours** |

**`saved_moments`**: `couple_id, session_id, memory_id, title, position_seconds, saved_by, created_at`.

**`watchlist_items`**

| Column | Notes |
|---|---|
| couple_id, added_by | |
| title | Required |
| source_type | ENUM url, youtube, file, screen, none |
| url | url/youtube only. Validated with the existing url/youtube services (title + length preview, saved in `duration_seconds`) |
| file_name, file_size, duration_seconds | file only. The length is read by the browser when the file is picked. **The file itself is never uploaded** |
| file_owner_id | Whose computer has the file ("This file is on Maya's laptop") |
| note | Optional, short |
| status | ENUM active, watched, removed |
| watched_at, sort_order | |

**`movie_nights`**: `couple_id, watchlist_item_id (nullable), title, starts_at TIMESTAMPTZ, status ENUM planned, skipped, done, cancelled, reminder_sent_at`. A partial unique index on `couple_id WHERE status='planned'` keeps it to one at a time.

**`important_dates`**

| Column | Notes |
|---|---|
| couple_id | |
| kind | ENUM birthday, anniversary, visit, custom (holidays are computed, not stored) |
| owner_user_id | For birthdays: each person adds their own |
| title, emoji | |
| month, day, year | year is null for "every year" dates |
| repeats_yearly | |
| remind_days_before | Default 3 |

The visit countdown is the next upcoming `visit` row.

**`daily_questions`**: `couple_id, asked_by, text, suggestion_key (nullable), status ENUM open, done, expired, expires_at (+24 h)`. A partial unique index on `couple_id WHERE status='open'` allows only one open question.

**`question_answers`**: `question_id, user_id, text`. **UNIQUE(question_id, user_id)**. The API hides the partner's answer until the caller has answered.

**`notifications`**: `user_id, couple_id, type, payload JSONB, read_at, created_at`. Index on `(user_id, created_at DESC)`. Rows older than 90 days are pruned.

**`media_uploads`**: `owner_user_id, couple_id, kind ENUM avatar, memory_photo, s3_key, content_type, bytes, width, height, status ENUM pending, ready, deleted`. Pending uploads older than 24 h are cleaned up by a job.

Question suggestions are **not** a table: they're a JSON file per locale in guardian (or costume), so they're easy to translate.

---

## 4. API (guardian, `/api/v1/our-space`, Google-auth JWT)

| Area | Endpoints |
|---|---|
| Me / overview | `GET /` returns everything the Our space page needs in **one call** (members, times, streak, visit, next movie night, today's question, up next ×10, recent memories ×8, next dates ×6, live status). `GET /status` is a light version for the sidebar ("linked?" + unread count) |
| Linking | `POST /invites` (email or link) · `GET /invites/current` · `DELETE /invites/:id` · `GET /invites/preview/:token` (public: inviter name/photo, what is shared, state: valid/expired/used/own/already linked) · `POST /invites/:token/accept` · `POST /unlink` |
| Members | `PATCH /members/me` (photo, email setting, timezone) |
| Uploads | `POST /uploads` returns a presigned POST · `POST /uploads/:id/complete` checks, resizes and strips EXIF |
| Live | `GET /live` |
| Watchlist | `GET /watchlist?status=` · `POST /watchlist` · `PATCH /watchlist/:id` · `DELETE /watchlist/:id` · `POST /watchlist/:id/watched` · `POST /watchlist/pick` |
| Movie night | `GET /movie-night` · `PUT /movie-night` · `POST /movie-night/skip` · `DELETE /movie-night` |
| Dates | `GET /dates` · `POST /dates` · `PATCH /dates/:id` · `DELETE /dates/:id` · `PUT /dates/holidays` |
| Question | `GET /questions/today` · `GET /questions/suggestions?locale=` · `POST /questions` · `POST /questions/:id/answer` |
| Memories | `GET /memories?filter=&cursor=` · `GET /memories/:id` · `POST /memories` · `PATCH /memories/:id` · `DELETE /memories/:id` · `GET /memories/stats` (hours by source, counts) |
| Bell | `GET /notifications?cursor=` · `POST /notifications/read` |
| Internal (API key, called by communication) | `POST /internal/our-space/presence` with `{roomId, userIds[], source:{type,title}, at}` every 60 s per room · `POST /internal/our-space/moments` (Phase 7) · `GET /internal/our-space/pair?ids=` (Phase 7: is this pair linked, for the in-room UI) |

Rate limits use the existing `express-rate-limit`. The strict ones are invites, uploads and questions.

---

## 5. Photos in S3: what gets uploaded and what doesn't

| What | Uploaded? | Where | Size |
|---|---|---|---|
| Own Our space profile photo (optional) | **Yes**, by the user | private bucket `couples/{coupleId}/members/{userId}/avatar/{uuid}.webp` | 512 px + 128 px thumb |
| "Add a memory" photo (optional, 1 per memory) | **Yes**, by the user | private bucket `couples/{coupleId}/memories/{memoryId}/{uuid}.webp` | 1600 px + 480 px thumb |
| Google profile photo | No. Use the Google URL (optionally cache a copy later if Google URLs break) | — | — |
| Film frames / screenshots / saved moments | **Never** (rule: name + minute only) | — | — |
| "File on your computer" watchlist titles | **Never**. Only the name and size are stored | — | — |
| Watchlist posters | None (colour tiles) | — | — |
| Oil-painting banner, preset memory pictures, calendar art, game covers, email images | Yes, **once by us** | public assets bucket → `https://asset.movmash.com/our-space/...` | — |

**Upload flow (direct to S3, never through our server):**
1. The browser shrinks the photo first (canvas → JPEG/WebP, max 2400 px). This also converts iPhone HEIC when the browser can read it.
2. `POST /uploads` creates a `media_uploads` row and returns a **presigned POST** (allowed types jpeg/png/webp, `content-length-range` ≤ 8 MB, fixed key).
3. The browser uploads to S3.
4. `POST /uploads/:id/complete`: guardian runs `HeadObject`, then **sharp** to resize to webp, **strip EXIF (removes GPS location)**, make the thumbnail, and delete the original. The row becomes `ready`.
5. Photos are shown via **CloudFront signed URLs** (1 h expiry), created by guardian in API responses. Because the photos are private between two people, they need signed URLs, not public URLs.

**Deleting:** delete a memory → its photo is deleted for both. Unlink → photos are kept (hidden), because relinking brings them back.

**Cost:** about 1,000 couples × 20 photos × ~350 KB ≈ 7 GB, so roughly **$0.20/month** for storage. CloudFront transfer is small.

---

## 6. Third-party services

| Service | Status | Used for |
|---|---|---|
| AWS S3 | Have (`movmash-assets`) | **New private bucket** (or prefix) for user photos. Create it in the region the backend ends up in (Frankfurt plan), not ap-south-2 |
| AWS CloudFront | Have (`asset.movmash.com`) | New behaviour/distribution with a **trusted key group** for signed URLs on private media |
| Resend | Have (`resend.client.ts`) | Invite email and movie-night reminder. New templates in `guardian/src/emails/templates`, in 4 languages |
| Google sign-in | Have | Accepting an invite |
| PostHog | Have | Events (`lib/analytics/events.ts`) |
| Sanity | Have | Blog posts, which now live in Explore |
| DodoPayments | Have | (Phase 8 dropped) Phase 8 only: "Give Couple" needs a **one-time product** (today only subscriptions are sold) |
| npm: `@aws-sdk/client-s3`, `@aws-sdk/s3-presigned-post`, `@aws-sdk/cloudfront-signer`, `sharp`, `luxon` (time zones) | New libraries, not services | Uploads, signed URLs, images, partner times and streak days |

**Not needed for v1:** web push, a realtime service (polling + the existing Socket.IO is enough), image moderation (photos are only visible to the two partners), or a search service.

**No movie database in v1 (decided 2026-12-14):**
- **Licences:** OMDb's data is non-commercial only (CC BY-NC 4.0), and TMDB's free API is non-commercial only, with commercial use needing a separate paid agreement. Movmash is commercial.
- **Not needed:**
  - Watchlist titles are typed (no posters, by design).
  - YouTube and link titles and lengths come from the existing url/youtube services.
  - For "file on this computer", the browser reads the video length from the file when it is picked, with no upload.
  - For screen share or "decide later" the length is unknown, so the movie-night line shows without the film's length.
- **Later, if users ask for title search:** Wikidata (CC0, free for commercial use; names, years and lengths, no posters). Posters would need TMDB's paid licence.

---

## 7. Phases

Each phase ships **backend + frontend together**, with all 4 languages, RTL and phone, and jest e2e tests for the new guardian routes. **Rule (owner, 2026-12-20): nothing new is done until it is tested properly:** jest for every new route (errors and both partners), and every click, window and state tried in the browser in en/tr/es/ar, desktop and 375/360 px, plus type-check and build. See MOVMASH.md §0.1 rule 8. We agree the API contract (request/response types) at the start of each phase so both sides can work at the same time.

### Phase 0 · Foundations (~3–4 days) ✅ done
- **Backend:**
  - `users.timezone`
  - `couples`, `couple_members`, `notifications`, `media_uploads` tables and models
  - CASL "couple member" rule
  - Redis lock helper for jobs
- **Infra:** private media bucket, CloudFront key group and signed-URL helper, upload presign + complete (sharp).
- **Frontend:**
  - `ourSpaceApi` slice
  - send the browser timezone on login
  - off switch env
  - empty `/our-space` route
- **Done when:** a test photo uploads, gets resized, has EXIF stripped and loads through a signed URL.

### Phase 1 · Linking + empty Our space (~1.5 weeks) ✅ done
- **Backend:**
  - invites (email + link, 3/day, 7 days, single use, token hash)
  - public preview with every edge case (expired, used, own link, already linked)
  - accept
  - unlink / relink to the same `couples` row
  - Resend invite email (4 languages)
- **Frontend:**
  - Our space empty state (day 1) and the "Link with someone" entry for non-linked users
  - invite window (email + copy/share)
  - accept page (Google sign-in, list of what's shared)
  - unlink in settings
  - sidebar and phone tabs (Home first, for everyone)
  - own profile photo upload
- **Done when:** two accounts link, both see the empty space with photos and both clocks, and unlink → relink restores it.
- *Needs final designs for:* the linking screens.

### Phase 2 · Watching together: memories, streak, hours, live (~1.5 weeks) ✅ done
- **communication:** a per-room 60 s presence heartbeat to guardian (signed-in user ids + current source type/title, or the game being played), using the existing guardian-service pattern.
- **Backend:**
  - pair detection with a Redis cache of user→couple
  - `together_sessions`, `streak_days`, cached totals
  - auto film-night / game-night memory at 10 min, streak day at 20 min (inviter's day); games count for the streak, not for hours
  - live status key
  - 20:00 nudge job → bell
- **Frontend:**
  - streak card
  - live "Maya is watching · Join" button (+ the 4 button states)
  - Watch together source picker (the same 4 choices as Home + "Have a code?")
  - bell (polling)
  - memories row on Our space
- **Done when:** watching 20+ min together creates a memory, lights the streak and shows live status to the partner.

### Phase 3 · Watchlist (~1 week) ✅ done
- **Backend:** `watchlist_items` CRUD, source validation (reusing the url/youtube services), pick, watched → counter.
- **Frontend:**
  - "Up next for us" slider
  - Add-a-title window (2 steps)
  - See all window (tabs)
  - Pick for us
  - Watch now (opens a room with the saved source: link loads, file picker, screen picker)
  - bell item "Maya added …"
- **Done when:** both can add, pick and start a title in one tap.

### Phase 4 · Movie night, dates, visit (~1.5 weeks) ⏭ next (dates + visit first)
- **Backend:**
  - `movie_nights` (one planned at a time, skip)
  - reminder email job (Resend, can be turned off)
  - `important_dates` + holidays
  - 3-days-before bell job
  - visit countdown
- **Frontend:**
  - movie-night ticket (both times, "starts in", Open our room)
  - free-host 45-min line → Couple monthly plan ($5.99)
  - calendar pages row + Add a date window + "on the day" state
  - visit card
- **Done when:** a planned night reminds both partners (email + bell), and a birthday shows on the calendar pages.
- *Needs final designs for:* the movie-night picker, notifications & settings.

### Phase 5 · Daily question (~1 week)
- **Backend:**
  - `daily_questions`, `question_answers`
  - answer hidden until you've answered
  - expiry
  - answered pair → memory
  - suggestion lists in 4 languages
- **Frontend:** question card (ask, suggestions, answer, reveal) and the empty state with 3 suggestions.
- *Needs final design for:* the question flow.

### Phase 6 · Memories (~1.5 weeks)
- **Backend:** list with filters + cursor, add memory (photo optional), rename, delete for both, stats (hours by source).
- **Frontend:**
  - See all window on the Memories row (polaroids, same window as Up next's list; no separate page)
  - Add a memory window with live polaroid preview
  - memory detail
  - empty state
  - phone layout
- **Done when:** every memory type shows correctly; delete and rename sync for both partners.

### Phase 7 · Room additions (after the room designs are final)
- ~~name chip, Save moment (+ screen-share minute ask), the "1h 12m together" time chip~~ built 2026-12-22, see "Moments in the room" at the top.
- ~~streak chip + "today counts" chat line~~ built early (2026-12-21), see "Streak in the room" at the top.
- ~~"Link while you watch" card + ♡ Link chip~~ built early (2026-12-21), see "Link in the room" at the top.
- ~~leave window for couples~~ built 2026-12-22.
- ~~**communication:** moment events, and a pair check~~ not needed: the room polls `GET /room-together`, which already checks the pair and the room.

### Phase 8 · Money moments + gift (DROPPED 2026-12-20, owner's call: no gift subscription)
- "Give Maya Couple" gift card (1/3/6 months, one-time payment): **new DodoPayments one-time products + billing work**.
- Gift button on birthday dates.

### Ongoing in every phase
- PostHog events
- empty and loading states
- Arabic RTL check
- phone check
- rate limits
- e2e tests

---

## 8. Decisions

**Decided (2026-12-14):**

| # | Decision |
|---|---|
| D1 | Game nights count as **memories and streak days**, but **not hours** |
| D3 | No account-deletion feature exists, so there's no deletion flow to build |
| D4 | Memories use **polaroid sample A**; all memories open in a **See all window**, not a page (2026-12-20) |
| D5 | Couple monthly is **$5.99**. `guardian/scripts/seed-subscription-plans.ts` still says 3.99 (and its yearly price is worked out from 3.99), so the seed needs fixing |
| D6 | "Add a memory" with an optional photo: built, **hidden for launch** (2026-12-24) |
| D7 | Release to **everyone at once**, with an off switch only |

**Still open:**

| # | Question | Blocks |
|---|---|---|
| D2 | When two people link **in the middle of a film** (the in-room link card), should that film night, which started before they were linked, be saved as their first memory? **Decided 2026-12-21: yes** (owner). The minutes before linking count. | Phase 7 |

## 9. Order of work for the first week (done; see "Where we are" at the top for what comes next)

1. Phase 0 backend: tables, timezone, upload pipeline, signed URLs.
2. Phase 0 frontend: `ourSpaceApi`, timezone, off switch, empty route.
3. Phase 1 API contract written down, then the backend and frontend of linking in parallel.

# Home Sweet Tank (co-op toy tank game): finish it, then bring people to it

Status: live since 2026-12-30, with phase 3 (PostHog numbers, arcade 0.3.3) and the PostHog dashboard "Home Sweet Tank" (8 charts,
live app only) · Owner: Ankur · Updated: 2026-12-30 · Next: publish the source fix (links on X count as `twitter`), then phase 4,
clips and Reddit posts

The name "Home Sweet Tank" was confirmed by Ankur on 2026-12-29 ("Toy Battle" is a board game by Repos Production). A web
search found no game with our name; that is not a trademark check. The id was renamed from `garden-guard` to `home-sweet-tank`
the same day (arcade folder, package and code, and `hiddenGames.ts` in costume). It must not change again after launch.

## Phase 1: the game (built)

One look (toy room), five tanks in six colours, a different tank for each star, real bullets, a little house to protect,
new score cards, a map of 50 levels in five illustrated rooms with 1 to 3 stars each, people who watch, saved progress, phone and tablet,
a pause for both with a menu, the keys always in sight on a computer.

- Progress (level, medals, tank, sound) is in the player's game preferences (`user_activity_preferences` in guardian).
- Each session is also written to `activity_sessions` / `activity_results`, like Ludo and Connect 4.
- People who watch follow about one second behind, by way of `communication`: about 4 messages a second for each match.
- Still to check: a real room with three people, real phones, a real long distance.
- Known limit: somebody who came to watch cannot take over a seat that becomes free. That needs a change in arcade's runtime.

### Bosses (idea of Ankur, 2026-12-29)

Every tenth level is a boss fight in an open arena, three stages each, and the house stands three hits there. Rules are in
`shared/bosses.ts`, pictures in `client/art/boss.ts` and `bosses.ts`, tests in `__tests__/boss.test.ts` and `bosses.test.ts`.
All five are built (2026-12-29): Wind-Up Queen 10, Chef Roach 20, Big Spider 30, Captain Crab 40, Moon Moth 50.
Each room has its own walls, hiding places, spills (`client/art/looks.ts`), panel colours (`paint.ts`) and tune (`sound.ts`).
Still open: one new ordinary enemy per room (ant, snail, frog, moth). The arcade `tsc --build` does not check the screens;
`npx tsc --noEmit -p packages/client/tsconfig.json` does.

- Level 10, Wind-Up Queen: **built**, waits for Ankur to play it. Only the key on her back can be hurt; she shakes, runs, and is dizzy
  after hitting something hard; eight hits in a row and she runs again.
- 20 Chef Roach (three pots), 30 Big Spider (web, the partner frees you), 40 Captain Crab (both claws at once), 50 Moon Moth
  (dark, two lamps): not built. Those levels still end with a queen bug. Each comes with the look of its room (walls, floor, panels,
  music) and one new enemy: ant, snail, frog, moth.
- Test tools (flask, only on localhost and dev): "Play any level now" starts any of the fifty for both.

## Phase 2: a page where strangers can play

1. Public page on movmash.com in every site language: gameplay video, how to play, questions, structured data, sitemap.
2. "Play now" opens the game alone at once, without an account. A match for one runs fully in the browser.
3. "Invite your partner": the host signs in (guests cannot host, on purpose), the partner joins by link as a guest.
4. Solo progress moves into the account when the person signs in.

**Built 2026-12-29.**

- arcade: `packages/client/src/practice.ts` runs a game's own rules in the browser behind the normal transport. Games that may be
  tried alone are listed in `registry.ts` (`practice`). `sdk.practice` tells the game: no "waiting for your partner", and a click
  outside the game pauses the match.
- costume: `app/play/[game]`, `components/Play/PlayAlone.tsx`. "Invite your partner" uses `useOpenActivityRoom`; `/play/` is a room
  handoff route in `AuthGuard`. `useActivityPreferences` hands the progress of the signed-out visitor to an account that has none.
  On the live site the page is a 404 until `hiddenGames.ts` lists the game.
- spotlight: page in eight languages (`src/content/home-sweet-tank`), clip and pictures recorded from the real game with automatic
  players, a card on `/games`.
- Not tested: a real Google sign-in from the play page, a real partner joining from it, real phones.

**Launch order:** arcade version → communication → costume with the game out of `TRY_OUT_GAME_IDS`, live → only then spotlight,
because its button leads to the live play page. "Four games live now" on `/games` counts the older games only.

## Phase 3: numbers in PostHog

**Built 2026-12-30.** Every event carries the first source: `first_touch_source`, `_referring_domain`, `_utm_*`, `_landing_path`.

| Step | Event |
|---|---|
| Opened the game | `game_opened`, `mode` = alone or room |
| Really plays | `game_event`, `action` = `level_started` (`level`, `alone`) |
| Safe or lost | `game_event`, `action` = `level_won` (`stars`) or `level_lost` |
| How smooth it was | `game_event`, `action` = `connection`, once per level and player, only with two players: `verdict` (smooth, ok, bad), `ping_ms`, `direct`, `jumps_per_min`, `freezes_per_min`, `frozen_percent`, `ended` (won, lost, left). From arcade 0.3.5 |
| Pressed Invite | `cta_clicked`, `cta` = `play_invite` |
| Signed in | `user_logged_in` |
| Room open | `room_created`, `game_id`, `entry_point` = play |
| Partner is there | `game_partner_joined`, told by the host |
| Paid | `checkout_completed` |

- movmash.com hands its own source to the app: `utm_*` as they came, the site before ours as `via` (`spotlight/src/lib/entry-source.ts`).
- A visitor without an account used to get a new PostHog id on every page load (`reset()` ran each time), so before this
  nobody without an account could be seen coming back. Numbers of signed-out visitors from before are too high.
- The dev site reports to PostHog too: filter `$host` = `app.movmash.com`.
- Dashboard still to make: visitors by source → played → won level 1 → invited → partner joined → back within 7 days → paid.
- Not tested: `room_created` and `game_partner_joined` in a real room.

## Phase 4: gameplay in the home banner

**Built 2026-12-29.** The clip belongs to the game: `arcade/games/home-sweet-tank/presentation/source/{cover.png,preview.mp4}`, published
by `build-presentation.mjs`. Every slide of a game with a clip plays it, on Home and on Games. A slide in Sanity can also have its own
clip (new field "Video", after `npx sanity deploy` in spotlight).

- `components/Hero/HeroVideo.tsx`: loads after the page, only for the slide in front; not on a slow line, with data saver or with less
  motion. The slide stays until the clip has run once (at most 20 s). The cover stays underneath if the clip cannot play.
- `heroClipScrimClass`: the shade is behind the words only, so the action is visible on a short, wide hero.
- The clip (12.4 s, 1600x900, 2.6 MB) is the real game with automatic players, filmed with `movmash-video/tank-game/trailer`.
- Home needs one slide in Sanity: source "New game drop", game id `home-sweet-tank`, title, priority 5. Until the live app lists the
  game, the slide is left out by itself.
- Not tested: real phones, and the files from the CDN.


A slide may have a video (Sanity field on `discoverSlide`, and in costume's hero). Muted, short, looped; the still
picture comes first and stays for reduced motion, data saver and slow lines. Sanity Studio needs a redeploy.

## Phase 5: being seen

- 8 to 10 vertical clips of 10 to 20 seconds, one idea each: "one hit and the house is gone", the three stars, "my partner
  shot me", level 1 against level 50, playing from two countries. For Shorts, Reels and TikTok, two or three a week.
- Reddit: read each community's rules first; say openly that we made it; ask for feedback instead of advertising.
  Candidates: r/WebGames, r/playmygame, r/IndieDev, r/LongDistance (strict about promotion).
- Every link has its own UTM, so phase 3 shows which one worked. Claude prepares everything, Ankur posts.

## Decide after four weeks

Set the target numbers before launch, once a week of normal traffic is known. Look at: share who invite, share whose
partner joins, share who return within 7 days, and how many pay. Only then start a second game.

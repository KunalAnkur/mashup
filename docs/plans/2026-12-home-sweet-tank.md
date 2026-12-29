# Home Sweet Tank (co-op toy tank game): finish it, then bring people to it

Status: phase 1 built; 0.3.0-dev.2 is on the dev site and was played there on a phone and a tablet; 0.3.0-dev.3 prepared (no page selection
under the thumbs, levels locked again), uncommitted · Owner: Ankur · Branch: arcade `garden-guard`, costume `dev` ·
Updated: 2026-12-29 · Next: Ankur publishes 0.3.0-dev.3 and checks it on the tablet, then phase 2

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

## Phase 3: numbers in PostHog

`game_opened`, `game_started` and `game_ended` exist with `game_id`. Add: page seen, solo start, level safe (number,
stars), invite made, partner joined, signed up after playing. All with source (UTM and referrer).
One dashboard: visitors by source → played → safe level 1 → invited → partner joined → came back within 7 days → paid.

## Phase 4: gameplay in the home banner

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

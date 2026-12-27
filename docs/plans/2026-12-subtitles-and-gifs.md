# Subtitles, then GIFs, in the room

Status: plan, waiting for Ankur's answers · Owner: Ankur · Written: 2026-12-27 · Next: answers below, then the subtitle screens on the canvas

Two separate releases. Subtitles first. No code before the designs are approved.

## Decisions for Ankur

| # | Question | Suggestion |
|---|---|---|
| S1 | Where do subtitles come from? | The host's own `.srt` / `.vtt` file. No online search in the first version (reasons under "Later") |
| S2 | Who does what? | The host adds and removes. Everyone turns them on or off, and picks language and size, only for themselves |
| S3 | How many per film? | Up to 4, so two people can each read their own language |
| S4 | Free or paid? | Free for everyone: it is part of watching, and it costs us nothing |
| G1 | GIPHY or KLIPY? | KLIPY |
| G2 | GIFs free or paid? | Free for everyone, with KLIPY's ads left off |

## Part 1: Subtitles

### What is possible in each kind of room

| Room | How the film gets to a guest | Subtitles |
|---|---|---|
| Film file | A live picture from the host. The guest does not know the film's minute | Yes. The host's browser also has to send the film's minute |
| Direct video link | Everyone plays their own copy, in sync | Yes. Each browser uses its own player's minute |
| YouTube | YouTube's own player | Only YouTube's own captions. Its rules forbid showing anything in front of the player |
| Twitch | Twitch's own player | No |
| Screen share | A picture of the host's screen | Nothing to add: subtitles switched on in the host's film are already in the picture |
| Game | - | No |

### How it works

1. The host's browser reads the file and turns it into a list: start, end, text. The file itself is never uploaded.
2. The list goes to `communication` once. It stays in memory with the room and goes away with it. No database, no S3.
3. Everyone in the room gets the list. People who join later get it when they come in.
4. Each browser draws the current line over the film. This is why on/off, language and size are personal.
5. Film-file rooms only: the host sends the film's minute on play, pause, skip, and every 5 seconds. Guests count on from there.

Not chosen: drawing the text into the video itself. Nobody could turn it off, and it is heavy for the host's computer.

Bonus: guests in file rooms will know the film's minute, so "Save moment" no longer has to ask them for it.

### Screens to design (canvas first, one at a time)

1. The subtitle on the film: computer, phone, full screen, Arabic, with the player's bar shown and hidden.
2. The subtitle button and its small menu: Off, languages, size, earlier/later, "Add a file". One icon on the player, because the player must not feel crowded.
3. Adding a file: in that menu, and as one optional line in Change content once a film or link is chosen. Dropping the film and its subtitle together also works.
4. The phone version of the menu, from the bottom.
5. Small moments: added, can't read this file, file too big, "Theo added subtitles".
6. YouTube: what our button does there (YouTube's captions, or no button).

### Build steps

0. **Try the risky part first.** On phones, full screen uses the phone's own player (`Player.tsx`), and nothing of ours shows over it.
   Android: try making our own area full screen instead. iPhone: try giving its player a real text track. Needs a real iPhone and a real Android phone. If iPhone can't do it, subtitles there work everywhere except full screen, and we say so in the menu.
1. **Reader** (costume): `.srt` and `.vtt`, plain text only (any code inside is shown as text, never run). Old Turkish and Arabic files are often not UTF-8, so detect that. Own tests.
2. **Server** (communication): set, remove and get subtitles, plus the film's minute. Host only. At most 4 lists of 500 KB (Socket.IO's own limit is 1 MB per message, and we have not changed it), tied to the film they belong to. Tests.
3. **On the film** (costume): one subtitle layer for the three players. Above the player's bar, below the chat messages at the top, right-to-left for Arabic.
4. **Menu and adding**, computer and phone, all 8 languages.
5. **After a refresh:** the host's browser remembers the subtitles together with the film (`utils/filePersistence.ts`).
6. **Tests:** two and three people, film file on a free and a Crowd plan (the two ways we send video), link, late joiner, skipping, pausing, changing the film, host refresh, wrong files, phones, Arabic.
7. **Launch:** communication first, then costume. An older app simply ignores the new messages.

### Later, not in the first version

- **Online search (OpenSubtitles).** Allowed for a site like ours, read in their terms on 2026-12-27 (version of 2026-10-13). See "Online search" below.
- **Subtitles inside an `.mkv` file.** Browsers don't show them. We would have to read through the whole film to find them. Worth it if people ask.
- **Automatic subtitles or translation.** Costs money per film.

### Online search (OpenSubtitles)

- **Allowed:** commercial use needs no approval. Because our users would not sign in there, one key serves everyone, and that needs a paid plan. The smallest, Light, is $20 a month for 2,000 downloads a day (20% less if paid yearly). Searching is not limited.
- **Sharing is the catch.** We may not keep a copy on our server and give it to other users. So the host's downloaded file must not be sent to the room like the host's own file. Instead the server remembers only *which* subtitle was chosen, and each person's browser gets its own copy. Each person counts as one download. Ask OpenSubtitles in writing whether this is fine for a watch party.
- **Rights:** a plan pays for the search, not for the texts. They say themselves that they don't check who owns them. The responsibility stays with us.
- **Build:** the key stays on our server (guardian), never in the browser. Search by film name; the menu from part 1 gets a "Search" line next to "Add a file". Everything else from part 1 is reused.
- **Other option:** SubDL. Also allows commercial use with a paid plan.
- Terms: https://opensubtitles.stoplight.io/docs/opensubtitles-api/branches/master/f43c0749230b3-terms-of-use-for-integrators

## Part 2: GIFs

### Why KLIPY

| | GIPHY | KLIPY |
|---|---|---|
| Testing | 100 requests an hour | 100 requests an hour |
| Live site | Apply, then they e-mail you about the price | Fill in a form, then no request limit. No price on their site: confirm in writing that it stays free with ads off |
| Must show | "Powered By GIPHY" | "Search KLIPY" in the search box, plus their mark |
| Ads | - | Optional, off by default for us |

Google's Tenor, the third big one, closed for other apps on 2026-06-30.

If KLIPY ever changes its terms, only one small file should have to change, so all KLIPY code stays in one place.

### KLIPY's rules that shape the build

- The search goes from the user's browser straight to KLIPY, not through our server. So the key is visible in the browser. That is normal for them.
- Pictures load from KLIPY's own addresses. We may not copy them to S3.
- Results stay in their order, unmixed with anything else. Words are blocked in their Partner Panel, not in our code.
- KLIPY sees the user's internet address, like any website with a picture from elsewhere. We send no name or e-mail. Add a line to the privacy page.

### Screens to design

Order changed by Ankur on 2026-12-27: GIFs first, then subtitles. The chat gets a new look at the same time. The new Chat tab is built (2026-12-27, not committed). Ankur chose the look "Light": tabs, mic and camera in one line, messages without bubbles. Drawn on the first page of the "Room windows" canvas ("FINAL · Chat tab, Light"). The message box has three buttons: party (shows and hides the reactions), GIF and smile. So GIFs have their own button and the emoji window needs no second tab.

1. A GIF button in the message box opens the GIF window in the chat's place.
2. GIF tab: search on top, popular ones below. One tap sends.
3. A GIF in the chat, with reactions, and what the pop-up over the film shows (a small GIF).
4. Loading, nothing found, no connection. Phone, with the keyboard open. Game rooms.

### Status (2026-12-27)

GIFs are built in `costume` and `communication`, not committed, tested against a stand-in and, on 2026-12-27, with real KLIPY GIFs (test key): search, sending, phone size, and a playing film that lost no frames. KLIPY sends no creator names, so there is none to show. Everything about KLIPY is in `lib/klipy.ts`. Without `NEXT_PUBLIC_KLIPY_KEY` there is no GIF button.

KLIPY does not allow requests through our server without written approval, so the key stays in the front end.

Live key requested on 2026-12-27 in the Partner Panel (status "Pending", a few business days; video in `movmash-video/klipy/`). It is an upgrade of the test key.

Still to do: KLIPY's approval (until then 100 requests an hour), "stays free with ads off" in writing, a line about KLIPY on the legal page (`spotlight`), then launch: communication first, then costume. The key must be in Vercel before costume is built.

### Build steps

1. Ankur makes the KLIPY account and a test key, and asks for the live key early, because they review it.
2. **Server:** a chat message can carry a GIF. Accept only `https` pictures from KLIPY's own addresses, so nobody can post any other picture. Older apps show the word "GIF".
3. **Chat:** the GIF tab, sending, showing. Small file sizes, play only while visible, a still picture for people who switched animations off.
4. Strictest family-safe filter, plus "Report".
5. Texts in 8 languages, tests on slow internet and with a film playing (GIFs must not make the film stutter).
6. Launch: communication first, then costume.

## How we know it worked

PostHog: `subtitles_added`, `subtitles_turned_on`, `gif_sent`. If few hosts add a file themselves, that is the sign that online search is worth paying for.

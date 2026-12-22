# costume — the Movmash app (app.movmash.com)

Read this first. It is for every AI agent and every person working in this repo.
The "Working method", "Notes" and "Git" sections are the same in all four Movmash repos: change them in all four together.

## Movmash in four repos

| Repo | What it is | Stack | Packages |
|---|---|---|---|
| spotlight | Marketing site and blog, movmash.com (Sanity CMS) | Next.js 14, static export on S3 + CloudFront | npm |
| **costume** | The app, app.movmash.com | Next.js 16 App Router, React 19, Redux Toolkit + RTK Query, Tailwind | pnpm |
| guardian | REST API: users, rooms, plans, payments (Dodo), email (Resend), Our space | Express, Postgres (Sequelize), Redis | yarn |
| communication | Real time: rooms, chat, sync, mediasoup SFU, P2P signalling | Socket.IO (one namespace), mediasoup | yarn |

costume calls guardian over HTTP (`NEXT_PUBLIC_API_BASE_URL`, code default `http://localhost:8989`) and
communication over Socket.IO (`NEXT_PUBLIC_SOCKET_URL`). Both come from costume's `.env`, which is not in git:
ask a teammate for the values. Locally they must match the `PORT` in each service's `.env.local`.
Plans, prices and limits: the truth is `guardian/scripts/seed-subscription-plans.ts`. Do not copy numbers into notes.

## Commands

```bash
pnpm install
pnpm dev                                  # http://localhost:3000
pnpm build
pnpm exec tsc --noEmit
pnpm exec eslint <changed files>
node --test scripts/blog-language.test.mjs  # links from the app into the blog, per language
```

There is no unit-test suite here: check changes in a browser (see Testing). If `tsc` shows old errors
that your change did not cause, say so instead of fixing them in the same change.

## Where things are

- `app/(dashboard)/layout.tsx` wraps every dashboard route in `DashboardShell` (sidebar). Outside it:
  `/pricing` (header only), `app/room/[roomId]` and `app/(auth)/login` (neither).
  `app/not-found.tsx` wraps itself in `DashboardShell` on purpose: Next resolves the root not-found outside route groups.
- `components/UI/classTokens.ts`: shared Tailwind class strings. `components/UI/Modal.tsx` + `modalTheme.ts`: every modal.
- `context/`: providers. App-wide ones in `app/ClientRoot.tsx`; room ones in `app/room/[roomId]/RoomProviderWrapper.tsx`,
  where the order matters (Socket → Room → Chat → VideoSelection → Call), see `docs/socket.md`.
- `lib/store/`: Redux slices and RTK Query APIs. `lib/analytics/events.ts`: PostHog events.
  `lib/discover/`: home carousel feed from Sanity. `lib/blog/`: links into the blog. The blog's address rule is
  repeated here from spotlight (no shared code): change both, see spotlight `docs/languages-and-seo.md`.
- `i18n/messages/{en,tr,es,ar}.json`: all UI text. The language comes from the `NEXT_LOCALE` cookie, not the URL.
- `NEXT_PUBLIC_OUR_SPACE_ENABLED` switches Our space on (off = its routes answer 404).

## Code rules

**Fixes and structure**
- Make the smallest fix that works. Before adding a hook, a wrapper file or the same change in several files,
  check whether a shared primitive already has an unused prop or attribute for it, or whether the framework has
  one place for it (a layout, a route group).
- Before deleting "unused" code, check real imports. After extracting a component, search the old file for
  leftovers (hooks, variables) and open the screen.
- Prefer `flex`/`grid`/`gap` over one-off margins, and small shared primitives over copied markup.

**Look**
- Extend `classTokens.ts`. Never add parallel `*Theme.ts` token files or inline gradient strings.
- Calm, low-chrome surfaces; one accent family (rose → pink → fuchsia, `--secondary` in `app/globals.css`).
  The base colour `#09090c` (`bg-primaryDark`) is set once in `app/layout.tsx`; page wrappers stay transparent.
- In a redesign keep the approved layout skeleton (order, placement, proportions). Change structure only when asked.
- Two custom Tailwind classes that set the same CSS property on one element have no reliable winner. Check with
  `getComputedStyle`; use `!` or move one class to a wrapper.

**Languages**
- Every visible string goes into all four locale files in the same change: no hardcoded text, toasts, tooltips
  or alt text. Keep keys in the right namespace. Check the keys the code uses, not only that the four files
  match. Backend messages get a translated fallback.
- There are no ICU plurals: pick the key with `Intl.PluralRules` (Arabic has six forms).
- Arabic is right-to-left. Open anything that moves sideways in Arabic before it ships: Embla needs
  `direction: isRtlLocale(locale) ? "rtl" : "ltr"`, place things with `start`/`end`, turn arrows with `rtl:rotate-180`.

**Layout, modals, popovers**
- No time-based layout shifts: never mount helper rows that disappear later. Fade with opacity at a fixed height.
  After a layout change, wait on the page a few seconds.
- Modals use `Modal` + `modalTheme`. Close button: no fill or ring, only the icon colour changes on hover.
  Buttons without shadow, inputs without a visible border.
- Field errors go inline next to the field, shown after the first submit; toasts are for success, sign-in needed
  and global errors. Destructive confirms use the danger colour.
- Popovers in the room panel are portalled to `document.body` (the panel's Embla track traps `fixed` and z-index).
  Ladder: panel and floating call `z-40` < popovers `z-[1200]` < `Modal` `z-[9999]`.
- `useDropdownDismiss` ignores clicks inside `[data-global-modal="true"]`, so a `Modal` opened from a popover stays
  clickable. Keep that check.

**Plans and limits**
- The daily watch limit has three surfaces; new limit UI joins one of them, never a fourth: the panel card
  (`WatchLimitIndicator`), one host toast at 10 minutes left, the blocking modal at zero.
- A feature sold on `/pricing` must also be read where it is enforced (e.g. screen-share quality via
  `useScreenShareQuality`). If the plan cannot be read, use the most restrictive tier.
- Screen share is desktop-only: gate every entry point on `useScreenShareSupport()`.

**Testing**
- Run the change in a browser yourself: real clicks, en/tr/es/ar, phone width (375 px), a slow network
  (delay `fetch` ~700 ms: a fast dev server hides timing bugs). Use a production build for routing or caching changes.
- Playwright: use real `locator.click()`, not `dispatchEvent`, and hide the Next dev overlay
  (`nextjs-portal { display: none }`) or it swallows clicks in the bottom-left corner.

## Docs: read the one your task touches

- `docs/plans/`: work in progress, one file per job. Exception: the Our space plan is `OUR_SPACE_PLAN.md` at the
  repo root until Our space ships; then it is deleted and summarised in `docs/done.md`.
- `docs/todo.md`: small open items and known bugs. `docs/done.md`: finished work. `docs/lessons.md`: past mistakes.
- `docs/socket.md`: providers, joining a room, the socket flow.
- `docs/p2p.md` and `docs/p2p-implementation-guide.md`: P2P streaming.

## Working method (same in all four repos)

1. One task at a time: build → test → show the person → they commit → next task.
2. Before coding a step, say in a few lines what you will change and where. If the person works step by step,
   wait for their OK.
3. After each change, give the test commands and short manual test steps (which page, which button, what to see).
4. A feature is done only when it is tested: backend routes have automated tests, errors and both sides
   included; frontend is clicked through in a browser, every button and state (open, close, empty, loading,
   error, add, rename, delete, undo), in en/tr/es/ar and at 375 and 360 px; type check and build pass.
   Report what was tested and what could not be. "Should work" is not done.
5. If something does not match the code, stop and say so. Do not invent a workaround.

## Notes (same in all four repos)

1. **Start:** read this file, then the header of every file in `docs/plans/`, then the docs file for the task.
   After a pull, read the new commits.
2. **A job that spans more than one session** gets `docs/plans/YYYY-MM-topic.md` (ask before creating it), starting with:
   `Status: … · Owner: … · Branch: … · Updated: YYYY-MM-DD · Next: …`
3. **Update without asking:** the plan's Status and Next at the end of every session; `docs/todo.md` (add open
   items, remove finished ones); `docs/lessons.md`; stale paths, names or numbers in any note.
4. **When a person says a job is done:** delete its plan and add 3–5 lines at the top of `docs/done.md`
   (date, who, what, where the code or PR is). No extra question.
5. **Ask before** adding or changing a rule in this file.
6. **If a note contradicts the code,** say so in one line (the code may be the bug), then fix whichever is wrong.
7. **New md files only under `docs/`.** Never create README, SUMMARY, GUIDE or report files.
8. **One fact in one place:** link to it instead of copying it.
9. **Dates as 2026-12-22, people by name** (Zümra, Ankur). Never write passwords, keys or tokens.
10. **Note changes go in the same commit** as the code they describe. Notes are written in English.

## Git

Read-only git is fine: `status`, `diff`, `log`, `show`, `ls-files`, `ls-remote`. Every other git command
(branch, checkout, switch, add, commit, push, pull, fetch, merge, rebase, stash, reset, mv, rm) needs the
person's explicit OK first.

# Done — costume

Finished work, newest first. 3–5 lines each: date, who, what, where the code is.
When a plan in `docs/plans/` is finished, delete it and add its summary here.

## 2026-10 · Home discover carousel (phases 0–4, most of 5) · Ankur, Zümra
Rotating home carousel of games, watch picks, posts and gifts, authored in Sanity (`discoverSlide` in spotlight).
Code: `components/Discover/`, `lib/discover/`, PostHog `discover_slide_viewed` / `discover_slide_clicked`.
Arabic RTL scrolling fixed 2026-10-28. Open remainder: `docs/plans/2026-08-home-carousel.md`.

## 2026-08 · Dashboard redesign · Zümra
New sidebar dashboard (`app/(dashboard)/`, `components/Sidebar/DashboardShell`) replaced the 2026-03 entry pages
(home, `/sync`, `/stream`, `/stream/screen`).

## 2026-08 · Room reconnect, screen-share quality, activity rooms · Ankur
Rooms survive a communication redeploy with a reconnecting banner (`context/RoomContext.tsx`, lessons 2026-08-07).
Screen share follows the plan's quality, with a picker (`useScreenShareQuality`, `utils/screenShareQuality.ts`).
Game activity rooms and the watch-limit blackout.

## 2026-03-24 · P2P streaming for free rooms · Ankur
Free rooms stream peer to peer instead of through the SFU. Code: `hooks/useP2PStream.tsx`,
communication `p2p.handler.ts`. Details: `docs/p2p.md`, `docs/p2p-implementation-guide.md`.

## 2026-03-23 · Chat tab split into small components · Ankur
`components/Panel/ChatTab/` (ChatTab, UserMessage, ChatInput, ReactionBar, `useChatMessages`, …). Pure refactor,
`import ChatTab from "@/components/Panel/ChatTab"` unchanged.

## 2026-03 · Entry pages redesign, shared modals, chat pins and reactions · Zümra
Shared `Modal` + `modalTheme`, `classTokens.ts`, one global backdrop in `app/layout.tsx`, locale audit for
en/tr/es/ar, pinned messages and message reactions in the chat. The entry pages were later replaced (2026-08).

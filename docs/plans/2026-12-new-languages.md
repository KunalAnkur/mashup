# Four new languages: Portuguese (Brazil), Indonesian, French, German

Status: in progress · Owner: Zümra · Branch: `new-languages`, from `dev` · Updated: 2026-12-25 · Next: Zümra commits guardian, costume and spotlight; then step 7 (needs the `arcade` repo). Going live is on hold (Zümra); order below

Codes: `pt` (Brazilian wording), `id`, `fr`, `de`. One step at a time: build, test, show, Zümra commits.

## Steps

1. App groundwork (costume)
   - 1a. Each language is its own download, missing keys fall back to English, `scripts/messages.test.mjs`. Done (a7a1b5c).
   - 1b. Text and dates written in English in the code go into the message files. Done (bf61dc4).
     Left on purpose: unreachable components, `app/global-error.tsx`, page titles (built without knowing the reader), plan names (Free, Couple, Crowd).
2. App translations (costume), one language per commit.
   - `pt`, `fr`, `de`, `id`. Done (0f3c6e5). No native speaker has read them yet.
     "Our space" is Nosso cantinho, Notre cocon, Unser Nest, Ruang kita; the guardian emails use the same names.
     In `pt`, 14 February keeps the name "Valentine's Day": Brazil's own day for couples, Dia dos Namorados, is 12 June.
   - Errors show our own translated text, never the server's English sentence. Done (20da346).
3. guardian: two Our space emails, the 40 daily questions, `INVITE_LOCALES`, and `failureReason` on
   `/billing/transactions` (a code; the texts are in costume `checkout.failure.reasons`). Done (7c6ac8f, b96b4d4).
   The three billing emails are written in the reader's language too (`users.locale`, sent with the timezone).
   Built and tested, not committed. `migrations/add-user-locale.ts` must run before that guardian build is deployed.
4. Site (spotlight): messages, landing pages, language list, footer guides, router, checks. Built and tested in 8
   languages, not committed (branch first: a push to `main` deploys).
5. Sanity: 3 category names and 8 home carousel slides have the four languages. Done, live in Sanity (nothing reads
   them until the new code is out). `migrations/translate-category-titles`, `migrations/translate-home-slides`.
6. Blog: 26 posts (`id` 7, `fr` 7, `pt` 6, `de` 6), picked from what is read most. **Drafts in Sanity**, checked in a full build.
   Pictures of the games page inside them are English until step 7.
7. Games: names, descriptions and in-game text come from `@movmash/arcade-client` (the `arcade` repo), which has
   en, tr, es, ar. Until it has the new languages the games show English inside a translated app.

## Watch out

- Live order: guardian (migration first), costume, the CloudFront router (`terraform apply`), publish the posts
  (`publish-translations.ts` in spotlight), then the spotlight deploy: the site is static, so posts published after
  it need a second deploy, and its footer already links to them. Then `npx sanity deploy` for the Studio. An older guardian
  refuses an invite in a language it does not know (422 on "Copy invite link"). The site deploy does not publish `router.js`; without it `/pt` is a 404.
- Adding a language to `locales` shows it to everyone at once, first-time visitors by browser language included.
- Plural forms: `pt` and `fr` need one, many, other; `de` one, other; `id` only other.
- Check short labels for cut text, not only for missing translations: action tiles on home, the room's plan and
  streak rows, the ticket's dates. In `fr` and `de` the room panel needed the shortest wording.

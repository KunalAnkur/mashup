# Four new languages: Portuguese (Brazil), Indonesian, French, German

Status: in progress · Owner: Zümra · Branch: `new-languages`, from `dev` · Updated: 2026-12-25 · Next: commit steps 2 and 3, guardian goes live first, then step 4

Codes: `pt` (Brazilian wording), `id`, `fr`, `de`. One step at a time: build, test, show, Zümra commits.

## Steps

1. App groundwork (costume)
   - 1a. Each language is its own download, missing keys fall back to English, `scripts/messages.test.mjs`. Done (a7a1b5c).
   - 1b. Text and dates written in English in the code go into the message files. Done (bf61dc4).
     Left on purpose: unreachable components, `app/global-error.tsx`, page titles (built without knowing the reader), plan names (Free, Couple, Crowd).
2. App translations (costume), one language per commit.
   - `pt`, `fr`, `de`, `id`. Built and tested in the browser, not committed. No native speaker has read them yet.
     "Our space" is Nosso cantinho, Notre cocon, Unser Nest, Ruang kita; the guardian emails use the same names.
     In `pt`, 14 February keeps the name "Valentine's Day": Brazil's own day for couples, Dia dos Namorados, is 12 June.
   - Errors show our own translated text, never the server's English sentence. Built and tested, not committed.
3. guardian: two Our space emails, the 40 daily questions, `INVITE_LOCALES`, and `failureReason` on
   `/billing/transactions` (a code; the texts are in costume `checkout.failure.reasons`). Built and tested, not committed.
   The billing emails (payment failed, plan active) are still English for everyone.
4. Site (spotlight): messages, landing pages, language list, footer guides, checks.
5. Sanity: category names, home carousel slides ("Play together" is English in every language).
6. Blog: 10-15 posts per language.
7. Games: names, descriptions and in-game text come from `@movmash/arcade-client` (the `arcade` repo), which has
   en, tr, es, ar. Until it has the new languages the games show English inside a translated app.

## Watch out

- Live order: guardian, costume, the CloudFront router (`terraform apply`), spotlight, posts. An older guardian
  refuses an invite in a language it does not know (422 on "Copy invite link"). The site deploy does not publish `router.js`; without it `/pt` is a 404.
- Adding a language to `locales` shows it to everyone at once, first-time visitors by browser language included.
- Plural forms: `pt` and `fr` need one, many, other; `de` one, other; `id` only other.
- Check short labels for cut text, not only for missing translations: action tiles on home, the room's plan and
  streak rows, the ticket's dates. In `fr` and `de` the room panel needed the shortest wording.

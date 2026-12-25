# Four new languages: Portuguese (Brazil), Indonesian, French, German

Status: in progress · Owner: Zümra · Branch: `new-languages`, from `dev` · Updated: 2026-12-25 · Next: step 2, the Portuguese app messages

Codes: `pt` (Brazilian wording), `id`, `fr`, `de`. One step at a time: build, test, show, Zümra commits.

## Steps

1. App groundwork (costume)
   - 1a. Each language is its own download, missing keys fall back to English, `scripts/messages.test.mjs`. Done (a7a1b5c).
   - 1b. Text and dates written in English in the code go into the message files. Built and tested, not committed.
     Left on purpose: unreachable components, `app/global-error.tsx`, page titles (built without knowing the reader), plan names (Free, Couple, Crowd).
2. App translations (costume): `pt` first, then `id`, `fr`, `de`.
3. guardian: two Our space emails, the 40 daily questions, `INVITE_LOCALES`, `asIdeaLocale`,
   and the English sentences the app shows as they arrive: payment failure reason, room join, link, profile and
   subscription errors. Send a code, translate it in costume.
4. Site (spotlight): messages, landing pages, language list, footer guides, checks.
5. Sanity: category names, home carousel slides ("Play together" is English in every language).
6. Blog: 10-15 posts per language.

## Watch out

- Live order: guardian, costume, the CloudFront router (`terraform apply`), spotlight, posts. guardian refuses an
  invite in a language it does not know. The site deploy does not publish `router.js`; without it `/pt` is a 404.
- Adding a language to `locales` shows it to everyone at once, first-time visitors by browser language included.
- Plural forms: `pt` and `fr` need one, many, other; `de` one, other; `id` only other.

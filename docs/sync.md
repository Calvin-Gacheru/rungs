# Online sync and evening email

Rungs is private: `js/lock.js` shows a sign-in screen until the owner signs in. After that it also works offline. The lock hides the screens. The workouts themselves are protected by the database rules, because anyone can read the code of a public site.

## How it fits together

| File | What it does |
| --- | --- |
| `js/account.js` | Sign-in and email settings. Adds its own section to Settings, loads only when needed |
| `js/lock.js` | The sign-in screen that covers the app |
| `js/sync.js` | Rules for combining two devices: the newest change to each workout wins |
| `js/review.js` | Builds the review as text and email |
| `supabase/migrations/` | Tables, access rules and the 15-minute schedule |
| `supabase/functions/evening-review/` | Sends the email through Resend |
| `js/remind.js`, `supabase/functions/reminders/` | Decides what a phone reminder says, and sends it every five minutes to whoever is due. The signing keys are made by the function on first use and kept in `private.push_keys` |

The rest of the app doesn't know sync exists. It touches shared files in two places only:

- `js/store.js`: `save()` fires a `rungs:saved` event
- `index.html`: script tags for `js/account.js` and `js/lock.js`, and the small script and style in the head that hide the app before it is drawn

## When you change the app

- Keep those lines, `S.state`, `S.replace()`, `S.DEFAULTS` and `clean()`.
- When you change `js/account.js` or `js/lock.js`, raise `?v=` in `index.html`, `js/lock.js` and `sw.js` together. Browsers can hold old copies for ten minutes, and a mix of versions won't start.
- New fields in the saved state sync by themselves, as long as `clean()` keeps them. The workout in progress (`active`) stays on its device.
- On a device's first sign-in, routines, favourites and the body log are joined with the account's. Rungs, settings and goals come from the account. Habits are always combined, tick by tick, by `join()` in `js/habits.js`; deleted habits are remembered in `habitsGone` so they stay deleted. To join another list, add it to `JOIN` in `js/sync.js`.
- If `js/logic.js` imports something new from `workouts.js`, `plan.js` or `stats.js`, add it to the stand-ins in `scripts/bundle-review.mjs`.
- After changing exercises, `js/logic.js`, `js/habits.js` or `js/review.js`, run `node scripts/bundle-review.mjs` and redeploy the `evening-review` function. After changing `js/remind.js` or `js/habits.js`, redeploy `reminders` too. Until then, the email skips exercises it doesn't know.

## Setup

1. Supabase > Authentication > URL Configuration: set the Site URL to `https://calvin-gacheru.github.io/rungs/`.
2. Create a free Resend account with the same email address you use for Rungs, and make an API key with sending access.
3. Supabase > Edge Functions > Secrets: add it as `RESEND_API_KEY`.
4. Create the owner's account in Supabase > Authentication > Users, then turn off **Allow new users to sign up** under Sign In / Providers.
5. Sign in to Rungs and turn on the evening email in Settings.

Both services are used on their free plans. Supabase's own mail only goes to the project owner's team addresses, and Resend's test sender only goes to the Resend account's own address, so this setup serves one person. Supabase may pause a free project after about a week without use; it emails a warning first, and the app keeps working offline either way.

The key in `js/account.js` is Supabase's publishable key and is meant to be public. Never commit a secret key or the Resend key.

# Online sync and evening email

Optional. Without signing in, Rungs makes no network requests and keeps everything in the browser.

## How it fits together

| File | What it does |
| --- | --- |
| `js/account.js` | Sign-in and email settings. Adds its own section to Settings, loads only when needed |
| `js/sync.js` | Rules for combining two devices: the newest change to each workout wins |
| `js/review.js` | Builds the review as text and email |
| `supabase/migrations/` | Tables, access rules and the 15-minute schedule |
| `supabase/functions/evening-review/` | Sends the email through Resend |

The rest of the app doesn't know sync exists. It touches shared files in two places only:

- `js/store.js`: `save()` fires a `rungs:saved` event
- `index.html`: one script tag for `js/account.js`

## When you change the app

- Keep those two lines, `S.state`, `S.replace()`, `S.DEFAULTS` and `clean()`.
- New fields in the saved state sync by themselves, as long as `clean()` keeps them. The workout in progress (`active`) stays on its device.
- On a device's first sign-in, routines, favourites and the body log are joined with the account's. Rungs, settings and goals come from the account. To join another list, add it to `JOIN` in `js/sync.js`.
- If `js/logic.js` imports something new from `workouts.js`, `plan.js` or `stats.js`, add it to the stand-ins in `scripts/bundle-review.mjs`.
- After changing exercises, `js/logic.js` or `js/review.js`, run `node scripts/bundle-review.mjs` and redeploy the `evening-review` function. Until then, the email skips exercises it doesn't know.

## Setup

1. Supabase > Authentication > URL Configuration: set the Site URL to `https://calvin-gacheru.github.io/rungs/`.
2. Create a free Resend account with the same email address you use for Rungs, and make an API key with sending access.
3. Supabase > Edge Functions > Secrets: add it as `RESEND_API_KEY`.
4. In Rungs > Settings, create an account, confirm it by email, sign in, and turn on the evening email.

Both services are used on their free plans. Supabase's own mail only goes to the project owner's team addresses, and Resend's test sender only goes to the Resend account's own address, so this setup serves one person. Supabase may pause a free project after about a week without use; it emails a warning first, and the app keeps working offline either way.

The key in `js/account.js` is Supabase's publishable key and is meant to be public. Never commit a secret key or the Resend key.

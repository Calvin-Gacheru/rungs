# Rungs

A home calisthenics app. It gives you a workout for the time and kit you have, times your rest, logs every set, and tells you when you're ready for a harder version.

- **116 exercises** in ladders from easy to hard, each with a looping clip that shows the working muscles in red (one set for light mode, one for dark), instructions, the mistake to watch for and a muscle diagram. Search and filter by muscle, kit and level.
- **46 ready-made workouts** in three versions, plus your own routines. Sets, circuits, Tabata, EMOM and AMRAP, with voice cues and a guided warm-up and cool-down.
- **Six programs** on a real calendar, from a 30-day foundation to the 12-week Lean 2027. Pause, restart or move a missed day; missing one never resets anything. Reminders come as a calendar file.
- **Progress:** sets by muscle, personal bests, weekly and monthly totals, goals, a four-weekly fitness test, 25 achievements, an optional weight and waist log, and CSV export. Calories are estimates.
- **This week, against its goals:** push-ups, pull-ups, squats, abs and conditioning on the Progress page, and by email each evening.
- **Phone reminders:** a nudge on training days and one for open habits, sent only when there is something left to do. On an iPhone, add Rungs to the Home Screen first.
- **Celebrations and photos:** confetti and a shareable card for a new best or a day of closed rings, and monthly progress photos with a before-and-after slider. Photos stay on the phone.
- **Habits:** a ring for each habit, filled with a tap. Once or several times a day, every day or a few days a week, with streaks and a calendar to fix past days. A saved workout ticks its own habit.
- **Breaking habits:** a count of days free towards the next milestone, a five-minute urge timer, and slips logged with what set them off, so one never wipes out the rest.
- **Offline:** works without a connection and installs to your phone's home screen.
- **Private:** the app opens only after the owner signs in, and then works offline. Workouts are saved in the browser and in the owner's account, which keeps two devices in step and can email the review each evening. Nothing is sent anywhere before sign-in. You can also download a backup in Settings. See [docs/sync.md](docs/sync.md).

## Run it

```sh
npm start   # http://localhost:8000
npm test
```

There is nothing to install and no build step. It needs a local server because browsers block JavaScript modules opened straight from disk.

## Put it online

In the GitHub repo: **Settings > Pages > Deploy from a branch > main, / (root) > Save**. The site appears at `https://<username>.github.io/<repo>/`.

## How the training rules work

- Work at the hardest version you can do for three sets inside its rep range.
- Targets rise once a week: about 10% on last week's weakest set, and at least one rep (or five seconds). At the top of the range, quick workouts add a set until you move up.
- "Too hard" holds next week's targets. "Too easy" offers the next rung.
- Weekly goals are 10% above the week before. They repeat after a missed week, and drop to 70% when you move up a rung.
- Three sets at the top of the range means you're ready for the next rung.
- For quick workouts, up to three training days a week suggests full body. Four or more rotates push, pull and legs.

The three-set, hardest-version-you-can-do idea and the paired exercises follow the [r/bodyweightfitness Recommended Routine](https://www.reddit.com/r/bodyweightfitness/wiki/kb/recommended_routine/).

## Change it

| File in `js/` | What's in it |
| --- | --- |
| `exercises.js` | Every exercise: rep range, muscles, kit and instructions |
| `figure.js` | Shows the still or the looping clip for an exercise, from `clips/` |
| `workouts.js`, `browse.js`, `builder.js` | Ready-made workouts, their screens, routines and the timer |
| `programs.js`, `plan.js`, `plans.js` | Programs, the calendar rules, and their screens |
| `logic.js` | Targets, level-ups, the workout generator, and checking saved data |
| `timers.js`, `player.js`, `sound.js` | Timed modes, the workout player, voice and beeps |
| `stats.js`, `charts.js`, `progress.js`, `body.js` | Progress numbers, charts and screens |
| `start.js`, `setup.js`, `today.js` | First-run questions and the Today screen |
| `review.js`, `daily.js` | The daily review as text and email, and the week's goals on Progress |
| `remind.js`, `phone.js` | What a reminder says, and switching reminders on for a phone |
| `party.js`, `photos.js` | Confetti and the share card, and progress photos |
| `habits.js`, `rings.js` | Habit rules (streaks, combining two devices), and the Habits screen |
| `breaks.js`, `free.js` | The same for habits being broken: time free, slips and urges |
| `lock.js`, `account.js`, `sync.js` | The sign-in screen, the account, and how two devices are combined |
| `store.js` | Saving to the browser |

Files with rules in them (`logic`, `habits`, `plan`, `stats`, `start`, `timers`, `workouts`) don't touch the page, so `npm test` can check them.

**Add an exercise.** Add an `x(...)` line in `exercises.js`, in ladder order within its group, then add `clips/<id>.webp` (320 × 240 still) and `clips/<id>.mp4` (480 × 360 loop), and the same two in `clips/dark/`. `tools/athlete` draws them. If you change an existing clip, raise `CLIPS` in `sw.js`.

**Add a workout.** Add an entry to `WORKOUTS` in `workouts.js`. The tests check that its length is within 15% of its label and that it only uses the kit it lists.

**Add a program.** Add an entry to `PROGRAMS` in `programs.js`. `week(w)` returns that week's sessions, `days` the usual weekdays, and `drop` which sessions go first when someone trains fewer days.

**Add a file.** List it in `FILES` in `sw.js` and raise the cache number there, or it won't work offline.

**Add saved data.** Give it a default in `store.js` and keep it in `clean()` in `logic.js`. Anything `clean()` doesn't know is dropped when the app loads.

The Archivo typeface is under the SIL Open Font License (`fonts/OFL.txt`).

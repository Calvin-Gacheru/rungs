# Rungs

A home calisthenics app. It gives you a workout for the time and kit you have, times your rest, logs every set, and tells you when you're ready for a harder version.

- **116 exercises** in ladders from easy to hard, each with a looping clip that shows the working muscles in red, instructions, the mistake to watch for and a muscle diagram. Search and filter by muscle, kit and level.
- **Nothing to choose.** The coach picks every workout. Evenings, Monday to Saturday, are the plan: push, pull, push, pull, push, pull, with legs and abs mixed in, in 25 to 45 minutes. Mornings and Sundays are for a challenge. Every part of the body comes up at least three evenings a week, and abs on five.
- **Strength first, twice a week.** Tuesday and Saturday open with four hard sets of about 3 to 8 reps and long rests. They have their own ladders, so they never set the targets for the longer sets.
- **Cardio to finish, three evenings a week.** Shadow boxing, jump squats, skipping, burpees and high knees by the clock, with work slowly replacing rest.
- **Challenges, on top of the plan.** Nine 30-day ones with three levels and a rest day every fourth day, and twelve to do in one go and beat. They count towards the week, ranks and the streak, but never change the coach's plan.
- **Kegels.** A daily set of slow holds, quick squeezes and long half-effort holds, and seven more to pick from, including one for letting go. A quiet timer, beeps only. Slow holds build from five seconds to ten. Kept apart from workouts, so they never show in totals, shared pictures or the evening email.
- **An easier week every fifth week.** Half the sets of everything, if you trained at least eight evenings in the four weeks before. It never slows the numbers down.
- **Short on time.** The first two exercises of the evening, and it counts as the day's workout.
- **Mornings are for challenges.** Until noon, and all of Sunday, Today shows the 30-day challenge that is due. The evening workout opens at noon. Ill or hurt? Rest the day from View and edit.
- **View and edit.** The evening's workout, and nothing ahead of it. Swap or remove any exercise that doesn't suit. The choice holds until it is put back.
- **Numbers that climb.** Push-ups, squats and pull-ups each have a big day that grows about 5% a week, up to 200 push-ups, 200 squats and 80 pull-ups in one workout. After that you add weight, because more reps mostly build endurance. Other exercises move up a rung once every set reaches the top of its range.
- **Ranks:** eight, from Ground to Orbit, for push, pull, legs, core and every muscle, on a body map. They come from your best set or best workout, count harder exercises for more, never drop, and always say what reaches the next step.
- **Day streak:** on Today. A Sunday off, or a rest day for being ill or hurt, keeps it without adding to it.
- **Progress:** sets by muscle, personal bests, weekly and monthly totals, goals, a four-weekly fitness test, 25 achievements, an optional weight and waist log, and CSV export. Calories are estimates.
- **This week, against its goals:** push-ups, pull-ups, squats, abs and cardio on the Progress page, and by email each evening.
- **Phone reminders:** a nudge on training days, one for open habits, and any habit at its own time, sent only when there is something left to do. On an iPhone, add Rungs to the Home Screen first.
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
- Targets rise once a week: about 10% on last week's weakest set, and at least one rep (or five seconds).
- Except on big sets, stop each set with 1 to 3 good reps left. Doing more than the target raises the next one.
- "Too hard" holds next week's targets. "Too easy" offers the next rung.
- Weekly goals are 10% above the week before. They repeat after a missed week, and drop to 70% when you move up a rung.
- Three sets at the top of the range means you're ready for the next rung.
- Big days grow 5% from the best of the last three, 8% after "Too easy", and hold after "Too hard" or when cut short. After two weeks away they step back 15%.

### Why these exercises

Muscle-activity studies show how hard a muscle works in an exercise, not how much it grows, so they guide the choice rather than settle it.

- **Little rotation.** A [review of eight trials](https://pubmed.ncbi.nlm.nih.gov/35438660/) favours planned variety over random or frequent changes. Main exercises stay until they are outgrown, and the rest change every four weeks.
- **Pairs work different muscles.** [Opposing pairs](https://pmc.ncbi.nlm.nih.gov/articles/PMC12011898/) save time and allow more reps. Pairs for the same muscle do the opposite.
- **Narrow push-ups, no bench dips.** [Hands close together](https://pmc.ncbi.nlm.nih.gov/articles/PMC4732391/) worked the triceps and chest hardest, while [bench dips](https://pmc.ncbi.nlm.nih.gov/articles/PMC9603242/) take the shoulder further back than other dips.
- **Pull-ups, chin-ups and rows.** [Pull-ups and chin-ups](https://pubmed.ncbi.nlm.nih.gov/21068680/) for the lats, [rows and Y raises](https://minds.wisconsin.edu/bitstream/handle/1793/76924/Edelburg_Holly_Thesis.pdf?sequence=1) for the middle and lower back of the shoulders.
- **Sliding leg curls and Nordics for hamstrings.** Both [beat the single-leg deadlift](https://pmc.ncbi.nlm.nih.gov/articles/PMC4492645/), which is kept for glutes.
- **One leg at a time.** Single-leg squats, deadlifts and step-ups worked the [glutes](https://pmc.ncbi.nlm.nih.gov/articles/PMC6350668/) more than plain squats.
- **Short bodyweight cardio.** [Eleven minutes, three times a week](https://pmc.ncbi.nlm.nih.gov/articles/PMC8136567/) of burpees, high knees and jump squats raised fitness.

The three-set, hardest-version-you-can-do idea and the paired exercises follow the [r/bodyweightfitness Recommended Routine](https://www.reddit.com/r/bodyweightfitness/wiki/kb/recommended_routine/).

## Change it

| File in `js/` | What's in it |
| --- | --- |
| `exercises.js` | Every exercise: rep range, muscles, kit and instructions |
| `figure.js` | Shows the still or the looping clip for an exercise, from `clips/` |
| `coach.js` | Decides every workout, its sets and reps, and the week's targets |
| `workouts.js`, `programs.js`, `plan.js` | Older ready-made workouts and programs, kept so old backups still open |
| `logic.js` | Targets, level-ups, the workout generator, and checking saved data |
| `timers.js`, `player.js`, `sound.js` | Timed modes, the workout player, voice and beeps |
| `ranks.js`, `rankview.js` | Rank and streak rules, and how they look |
| `stats.js`, `charts.js`, `progress.js`, `body.js` | Progress numbers, charts and screens |
| `setup.js`, `today.js`, `edit.js`, `kegel.js` | First-run questions, the Today screen, viewing and editing the plan, and the kegel timer |
| `challenges.js`, `arena.js` | Every challenge, its days and scores, and the Challenges tab |
| `lively.js`, `frames.js` | Large figures, rings, counting numbers and sliding pages, and where the body is in each clip (made by `scripts/frames.py`) |
| `squeezes.js` | The kegel exercises and their timing |
| `review.js`, `daily.js` | The daily review as text and email, and the week's goals on Progress |
| `remind.js`, `phone.js` | What a reminder says, and switching reminders on for a phone |
| `party.js`, `photos.js` | Confetti and the share card, and progress photos |
| `habits.js`, `rings.js` | Habit rules (streaks, combining two devices), and the Habits screen |
| `breaks.js`, `free.js` | The same for habits being broken: time free, slips and urges |
| `lock.js`, `account.js`, `sync.js` | The sign-in screen, the account, and how two devices are combined |
| `store.js` | Saving to the browser |

Files with rules in them (`logic`, `habits`, `coach`, `plan`, `stats`, `timers`, `workouts`) don't touch the page, so `npm test` can check them.

**Add an exercise.** Add an `x(...)` line in `exercises.js`, in ladder order within its group, then add `clips/<id>.webp` (320 × 240 still) and `clips/<id>.mp4` (480 × 360 loop), on black. `tools/athlete` draws them. If you change an existing clip, raise `CLIPS` in `sw.js`.

**Add a workout.** Add an entry to `WORKOUTS` in `workouts.js`. The tests check that its length is within 15% of its label and that it only uses the kit it lists.

**Change the week.** Edit `WEEK` in `coach.js`. Each word is an exercise ladder and its sets; `*push` is that day's big set `!` marks a strength exercise and `cardio` is the finish. Then run the tests, which check that every body part still comes up often enough.

**Add a file.** List it in `FILES` in `sw.js` and raise the cache number there, or it won't work offline.

**Add saved data.** Give it a default in `store.js` and keep it in `clean()` in `logic.js`. Anything `clean()` doesn't know is dropped when the app loads.

The Archivo typeface is under the SIL Open Font License (`fonts/OFL.txt`).

# Rungs

A home calisthenics app. It gives you a workout for the time and kit you have, times your rest, logs every set, and tells you when you're ready for a harder version.

- **Five ladders:** push-ups, pull-ups, rows (for when you have no bar), squats and abs. 47 exercises in all, each with an animated figure, instructions and the mistake to watch for.
- **Workouts:** full body, push, pull, legs or abs, in 15, 30 or 45 minutes. Swap any exercise.
- **Progress:** training calendar, weekly streak, best-set charts and editable history.
- **Offline:** works without a connection and installs to your phone's home screen.
- **Private:** no account and no server. Workouts stay in your browser; use Settings to download or restore a backup.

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
- Each target is your weakest set last time plus one rep (or five seconds).
- Three sets at the top of the range means you're ready for the next rung.
- Up to three training days a week suggests full body. Four or more rotates push, pull and legs.

The three-set, hardest-version-you-can-do idea and the paired exercises follow the [r/bodyweightfitness Recommended Routine](https://www.reddit.com/r/bodyweightfitness/wiki/kb/recommended_routine/).

## Change it

| File | What's in it |
| --- | --- |
| `js/exercises.js` | Every exercise, its rep range and instructions |
| `js/logic.js` | Workout generator, targets, level-ups, streaks |
| `js/figure.js` | Poses, equipment and the gym floor |
| `js/athlete.js` | The shaded body: outlines, light and clothing |
| `js/app.js` | Screens and the workout player |
| `js/store.js` | Saving to the browser |

To add an exercise, add a line to `exercises.js` and a pose with the same id to `figure.js`.

The Archivo typeface is under the SIL Open Font License (`fonts/OFL.txt`).

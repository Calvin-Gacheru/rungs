// Rebuilds the copy of the review rules that the evening email function uses.
// Run after changing js/review.js, js/logic.js, js/habits.js or js/exercises.js, then redeploy the function:
//   node scripts/bundle-review.mjs
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, copyFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { EXERCISES } from '../js/exercises.js';

const dir = mkdtempSync(join(tmpdir(), 'rungs-'));
for (const f of ['review.js', 'logic.js', 'habits.js', 'breaks.js', 'coach.js']) copyFileSync(new URL(`../js/${f}`, import.meta.url), join(dir, f));
// The email needs only what decides how sets are counted, not the instructions.
const slim = EXERCISES.map(({ id, group, hold, side, from, iso, kit, lo, hi, level }) => ({ id, group, hold, side, from, iso, kit, lo, hi, level }));
writeFileSync(join(dir, 'exercises.js'), `export const EXERCISES = ${JSON.stringify(slim)};\nexport const BY_ID = Object.fromEntries(EXERCISES.map(e => [e.id, e]));\nexport const isVariant = e => e.from !== undefined;\nexport const GROUPS = {}, KIT = {}, MUSCLES = {};\n`);
// logic.js also checks saved routines, programs and goals. The email never does, so those files are left out.
writeFileSync(join(dir, 'workouts.js'), 'export const cleanRoutine = null, W_BY_ID = {};\n');
writeFileSync(join(dir, 'plan.js'), 'export const cleanProgram = null;\n');
writeFileSync(join(dir, 'challenges.js'), 'export const cleanRuns = null;\n');
writeFileSync(join(dir, 'stats.js'), 'export const GOALS = [], cleanGoal = null, cleanBody = null;\n');
const bundle = (from, to) => execFileSync('npx', ['-y', 'esbuild@0.25.0', join(dir, from), '--bundle', '--format=esm', '--minify', '--charset=utf8', '--banner:js=// Built by scripts/bundle-review.mjs. Do not edit.', `--outfile=${new URL(`../supabase/functions/${to}/lib.js`, import.meta.url).pathname}`], { stdio: 'inherit' });
bundle('review.js', 'evening-review');
// The phone reminders need far less: the habit rules, the messages and the clock.
copyFileSync(new URL('../js/remind.js', import.meta.url), join(dir, 'remind.js'));
writeFileSync(join(dir, 'reminders.js'), "export * from './remind.js';\nexport { wallTime } from './habits.js';\n");
bundle('reminders.js', 'reminders');
rmSync(dir, { recursive: true });

// Every movement in the app. `lo`/`hi` is the target range per set (seconds when `hold`).
// Ladder order = easiest to hardest. `from` on a variant = ladder rung index that unlocks it.
export const GROUPS = {
  push: { name: 'Push-ups', muscles: 'Chest, triceps, front shoulders' },
  pull: { name: 'Pull-ups', muscles: 'Back, biceps, grip', bar: true },
  row: { name: 'Rows', muscles: 'Upper back, biceps', noBar: true },
  legs: { name: 'Squats', muscles: 'Thighs, glutes, calves' },
  abs: { name: 'Abs', muscles: 'Abs, obliques, hip flexors' },
};

const x = (id, group, name, lo, hi, how, watch, extra = {}) => ({ id, group, name, lo, hi, how, watch, ...extra });

export const EXERCISES = [
  // Push ladder
  x('wall-pushup', 'push', 'Wall push-up', 10, 15, 'Stand an arm’s length from a wall, hands at chest height. Lower your chest to the wall, then press away.', 'Hips sagging toward the wall. Stay straight from head to heel.'),
  x('incline-pushup', 'push', 'Incline push-up', 8, 12, 'Hands on a sturdy chair, bed or step. Lower your chest to the edge and press back up. A lower surface is harder.', 'A chair that slides. Push it against a wall first.'),
  x('knee-pushup', 'push', 'Knee push-up', 8, 12, 'Knees down, body straight from knees to head. Lower until your chest is just off the floor.', 'Bending at the hips. Squeeze your glutes.'),
  x('pushup', 'push', 'Push-up', 6, 12, 'Hands just wider than your shoulders. Lower as one piece until your chest almost touches, then press to straight arms.', 'Elbows flaring straight out. Keep them about 45° from your body.'),
  x('diamond-pushup', 'push', 'Diamond push-up', 6, 10, 'Hands together under your chest, thumbs and index fingers touching. Keep your elbows close as you lower.', 'Hands too far forward, which strains the elbows and wrists.'),
  x('decline-pushup', 'push', 'Decline push-up', 6, 10, 'Feet on a chair or bed, hands on the floor. Lower your head and chest together.', 'Lower back arching. Brace as if in a plank.'),
  x('archer-pushup', 'push', 'Archer push-up', 5, 8, 'Hands very wide. Lower toward one hand while the other arm stays straight. Count reps on each side.', 'Twisting your hips. Keep them level with the floor.', { side: true }),
  x('one-arm-pushup', 'push', 'One-arm push-up', 3, 6, 'Feet wide, one hand under your chest, the other behind your back. Lower slowly and press up. Count reps on each side.', 'Shoulders rotating open. Do them on a raised surface first.', { side: true }),
  // Push variants
  x('wide-pushup', 'push', 'Wide push-up', 6, 12, 'Hands about one and a half shoulder widths apart. Lower with control for more chest work.', 'Going so wide your shoulders pinch.', { from: 3 }),
  x('pike-pushup', 'push', 'Pike push-up', 5, 10, 'Hips high in an upside-down V. Lower the top of your head to the floor in front of your hands.', 'Turning it into a normal push-up. Keep your hips up.', { from: 3 }),
  x('clap-pushup', 'push', 'Explosive push-up', 4, 8, 'Lower under control, then press so hard your hands leave the floor. Land with soft elbows.', 'Landing on locked arms.', { from: 4 }),

  // Pull ladder (needs a bar)
  x('dead-hang', 'pull', 'Dead hang', 20, 45, 'Hang from the bar with straight arms and hands shoulder-width apart. Breathe.', 'Going limp at the shoulder. Keep a little tension.', { hold: true, bar: true }),
  x('scap-pull', 'pull', 'Scapular pull', 6, 10, 'From a hang with straight arms, pull your shoulder blades down and together. Pause, then release.', 'Bending your elbows. The movement is only a few centimetres.', { bar: true }),
  x('negative-pullup', 'pull', 'Negative pull-up', 4, 8, 'Step or jump to chin over bar, then lower yourself for 5 seconds or more.', 'Dropping through the bottom half.', { bar: true }),
  x('chinup', 'pull', 'Chin-up', 4, 8, 'Palms facing you. Drive your elbows down until your chin clears the bar, then lower fully.', 'Half reps. Start each one from straight arms.', { bar: true }),
  x('pullup', 'pull', 'Pull-up', 5, 8, 'Palms facing away, just wider than your shoulders. Pull your chest toward the bar, then lower fully.', 'Kicking or swinging to finish the rep.', { bar: true }),
  x('l-pullup', 'pull', 'L-sit pull-up', 4, 8, 'Hold your legs straight out in front while you pull up.', 'Legs dropping as you tire. Bend your knees before you lose the shape.', { bar: true }),
  x('archer-pullup', 'pull', 'Archer pull-up', 3, 6, 'Very wide grip. Pull toward one hand while the other arm straightens. Count reps on each side.', 'Rushing. If your elbow hurts, step back a rung.', { bar: true, side: true }),
  x('wide-pullup', 'pull', 'Wide pull-up', 4, 8, 'Hands well outside your shoulders. Pull your elbows down toward your ribs.', 'Shrugging your shoulders to your ears.', { bar: true, from: 4 }),

  // Row ladder (no bar)
  x('towel-row', 'row', 'Towel door row', 10, 15, 'Knot a towel, shut it firmly in a door that closes toward you, and lean back holding it. Pull your chest to your hands.', 'A door that could open. Lock it and test it with a gentle pull first.'),
  x('bent-row', 'row', 'Bent-knee table row', 8, 12, 'Lie under a heavy table, hold the edge, knees bent. Pull your chest up to it.', 'A light table that tips. Test it before you hang from it.'),
  x('table-row', 'row', 'Table row', 6, 10, 'Same as the bent-knee row, but legs straight and body in one line.', 'Hips dropping before your chest does.'),
  x('raised-row', 'row', 'Feet-raised row', 5, 8, 'Straight body with your heels on a chair. Pull your chest to the table edge.', 'Craning your neck up instead of pulling.'),

  // Squat ladder
  x('assisted-squat', 'legs', 'Assisted squat', 10, 15, 'Hold a door frame. Sit back and down as far as you can with your heels flat, using your hands as little as possible.', 'Heels lifting. Widen your stance a little.'),
  x('squat', 'legs', 'Squat', 10, 20, 'Feet shoulder-width apart. Sit down between your hips until your thighs pass parallel, then stand tall.', 'Knees caving in. Push them out over your toes.'),
  x('split-squat', 'legs', 'Split squat', 8, 12, 'Take a long step and stay there. Drop your back knee toward the floor, then push up through the front foot. Count reps on each side.', 'Front heel lifting. Step a bit further forward.', { side: true }),
  x('bulgarian-squat', 'legs', 'Bulgarian split squat', 8, 12, 'Back foot on a chair, front foot well ahead. Lower straight down. Count reps on each side.', 'Pushing off the back leg.', { side: true }),
  x('box-pistol', 'legs', 'Pistol squat to chair', 6, 10, 'On one leg, sit back slowly to a chair, then stand up without swinging. Count reps on each side.', 'Dropping the last few centimetres onto the chair.', { side: true }),
  x('shrimp-squat', 'legs', 'Shrimp squat', 5, 8, 'Hold one foot behind you. Lower until that knee touches a cushion, then stand. Count reps on each side.', 'Tipping forward. Reach your free arm out for balance.', { side: true }),
  x('pistol-squat', 'legs', 'Pistol squat', 4, 8, 'One leg straight out in front. Squat all the way down on the other and stand back up. Count reps on each side.', 'Heel lifting or lower back rounding hard at the bottom.', { side: true }),
  // Leg variants
  x('reverse-lunge', 'legs', 'Reverse lunge', 8, 12, 'Step back, drop the back knee close to the floor, and return to standing. Count reps on each side.', 'Leaning far forward.', { from: 0, side: true }),
  x('glute-bridge', 'legs', 'Glute bridge', 10, 20, 'Lie on your back, feet flat. Drive your hips up, squeeze for a second, and lower.', 'Arching your lower back instead of squeezing your glutes.', { from: 0 }),
  x('calf-raise', 'legs', 'Calf raise', 12, 20, 'Rise onto your toes, pause at the top, lower slowly. Stand on a step for more range.', 'Bouncing.', { from: 0 }),
  x('wall-sit', 'legs', 'Wall sit', 20, 60, 'Back flat on a wall, thighs level with the floor. Hold.', 'Hands resting on your thighs.', { from: 0, hold: true }),
  x('jump-squat', 'legs', 'Jump squat', 6, 12, 'Squat, then jump as high as you can. Land softly and go straight into the next one.', 'Stiff, loud landings.', { from: 2 }),

  // Abs ladder
  x('dead-bug', 'abs', 'Dead bug', 6, 12, 'On your back, arms and knees up. Lower the opposite arm and leg, then return. Count reps on each side.', 'Lower back lifting off the floor.', { side: true }),
  x('plank', 'abs', 'Plank', 20, 60, 'Forearms down, body straight. Squeeze your glutes and pull your ribs toward your hips.', 'Hips sagging or piking up.', { hold: true }),
  x('reverse-crunch', 'abs', 'Reverse crunch', 8, 15, 'On your back, knees bent. Curl your hips off the floor toward your chest, then lower slowly.', 'Swinging your legs for momentum.'),
  x('leg-raise', 'abs', 'Lying leg raise', 8, 12, 'Legs straight. Raise them to vertical, then lower without touching the floor.', 'Lower back arching. Bend your knees a little if it does.'),
  x('hollow-hold', 'abs', 'Hollow hold', 15, 45, 'Lower back pressed down, shoulders and legs just off the floor, arms overhead.', 'A gap under your lower back. Raise your legs until it closes.', { hold: true }),
  x('hanging-knee-raise', 'abs', 'Hanging knee raise', 6, 12, 'Hang from the bar and curl your knees up to your chest.', 'Swinging. Pause at the bottom of each rep.', { bar: true }),
  x('v-up', 'abs', 'V-up', 6, 12, 'From lying flat, fold up and touch your toes with straight arms and legs.', 'Crashing back down. Lower with control.'),
  x('hanging-leg-raise', 'abs', 'Hanging leg raise', 5, 10, 'Hang from the bar and raise straight legs to hip height or higher.', 'Using swing in place of your abs.', { bar: true }),
  x('l-sit', 'abs', 'L-sit', 8, 20, 'Press down on two sturdy blocks or chairs and hold your legs straight out.', 'Shoulders shrugged up to your ears.', { hold: true }),
  // Ab variants
  x('side-plank', 'abs', 'Side plank', 15, 45, 'On one forearm, body in a straight line. Count the seconds on each side.', 'Bottom hip dropping.', { from: 0, hold: true, side: true }),
  x('bicycle-crunch', 'abs', 'Bicycle crunch', 10, 20, 'Bring your opposite elbow and knee together while the other leg extends. Count reps on each side.', 'Pulling on your neck.', { from: 1, side: true }),
  x('mountain-climber', 'abs', 'Mountain climber', 10, 20, 'From the top of a push-up, drive one knee at a time to your chest. Count reps on each side.', 'Hips bouncing up.', { from: 1, side: true }),
];

export const BY_ID = Object.fromEntries(EXERCISES.map(e => [e.id, e]));
export const isVariant = e => e.from !== undefined;

export const WARMUP = [
  ['Arm circles', '10 each way'], ['Cat-cow', '8 slow'], ['Wrist rocks', '10 on hands and knees'],
  ['Shoulder shrugs', '10 slow'], ['Deep squat hold', '30 seconds'],
];

// Placement questions: answer index -> starting exercise.
export const PLACEMENT = {
  push: { q: 'Full push-ups in a row', a: [['None yet', 'incline-pushup'], ['1 to 5', 'knee-pushup'], ['6 to 12', 'pushup'], ['13 to 25', 'diamond-pushup'], ['More than 25', 'decline-pushup']] },
  pull: { q: 'Full pull-ups in a row', a: [['None yet', 'dead-hang'], ['Can hang 45 seconds', 'negative-pullup'], ['1 to 4', 'chinup'], ['5 to 8', 'pullup'], ['More than 8', 'l-pullup']] },
  row: { q: 'Rows under a table', a: [['Never tried', 'towel-row'], ['A few, knees bent', 'bent-row'], ['6 or more, legs straight', 'table-row'], ['More than 10', 'raised-row']] },
  legs: { q: 'Full-depth squats in a row', a: [['Fewer than 10', 'assisted-squat'], ['10 to 20', 'squat'], ['More than 20', 'split-squat'], ['More than 40', 'bulgarian-squat'], ['I can do a pistol squat', 'pistol-squat']] },
  abs: { q: 'Longest plank', a: [['Under 20 seconds', 'dead-bug'], ['20 to 60 seconds', 'plank'], ['1 to 2 minutes', 'leg-raise'], ['More than 2 minutes', 'hollow-hold']] },
};

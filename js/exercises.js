// Every movement in the app, one line each:
// id, group, name, range per set, main muscles, helping muscles, difficulty 1 to 5, kit, how, watch for, extras.
// `lo`/`hi` are seconds when `hold` is set. Ladder order = easiest to hardest.
// `iso` marks a small single-muscle exercise that isn't counted as push-ups. `from` marks a variation, and is the ladder rung index that unlocks it. `loud` marks jumping.
export const GROUPS = {
  push: { name: 'Push-ups', muscles: 'Chest, triceps, front shoulders' },
  dips: { name: 'Dips', muscles: 'Triceps, chest, front shoulders' },
  pull: { name: 'Pull-ups', muscles: 'Back, biceps, grip' },
  row: { name: 'Rows', muscles: 'Upper back, biceps' },
  back: { name: 'Back, no bar', muscles: 'Lower back, upper back, rear shoulders' },
  legs: { name: 'Legs', muscles: 'Thighs, glutes, calves' },
  abs: { name: 'Abs', muscles: 'Abs, obliques, hip flexors' },
  cardio: { name: 'Conditioning', muscles: 'Heart, lungs and legs', timed: true },
  mobility: { name: 'Mobility', muscles: 'Hips, spine, shoulders and wrists', timed: true },
};
export const MUSCLES = { chest: 'Chest', shoulders: 'Shoulders', triceps: 'Triceps', biceps: 'Biceps', forearms: 'Forearms', upperback: 'Upper back', lats: 'Lats', lowerback: 'Lower back',
  abs: 'Abs', obliques: 'Obliques', hipflexors: 'Hip flexors', glutes: 'Glutes', quads: 'Quads', hamstrings: 'Hamstrings', adductors: 'Inner thighs', calves: 'Calves' };
export const KIT = { bar: 'Pull-up bar', chair: 'Sturdy chair or step', table: 'Heavy table', wall: 'Clear wall', door: 'Door frame', towel: 'Towel', blocks: 'Two sturdy blocks', band: 'Long resistance band', rope: 'Skipping rope' };

const list = s => (s ? s.split(' ') : []);
const x = (id, group, name, lo, hi, main, help, level, kit, how, watch, extra = {}) => ({ id, group, name, lo, hi, main: list(main), help: list(help), level, kit: list(kit), how, watch, ...extra });

export const EXERCISES = [
  // Push ladder
  x('wall-pushup', 'push', 'Wall push-up', 10, 15, 'chest triceps', 'shoulders', 1, 'wall', 'Stand an arm’s length from a wall, hands at chest height. Lower your chest to the wall, then press away.', 'Hips sagging toward the wall. Stay straight from head to heel.'),
  x('incline-pushup', 'push', 'Incline push-up', 8, 12, 'chest triceps', 'shoulders abs', 1, 'chair', 'Hands on a sturdy chair, bed or step. Lower your chest to the edge and press back up. A lower surface is harder.', 'A chair that slides. Push it against a wall first.'),
  x('knee-pushup', 'push', 'Knee push-up', 8, 12, 'chest triceps', 'shoulders abs', 1, '', 'Knees down, body straight from knees to head. Lower until your chest is just off the floor.', 'Bending at the hips. Squeeze your glutes.'),
  x('pushup', 'push', 'Push-up', 6, 12, 'chest triceps', 'shoulders abs', 2, '', 'Hands just wider than your shoulders. Lower as one piece until your chest almost touches, then press to straight arms.', 'Elbows flaring straight out. Keep them about 45° from your body.'),
  x('diamond-pushup', 'push', 'Diamond push-up', 6, 10, 'triceps chest', 'shoulders abs', 3, '', 'Hands together under your chest, thumbs and index fingers touching. Keep your elbows close as you lower.', 'Hands too far forward, which strains the elbows and wrists.'),
  x('decline-pushup', 'push', 'Decline push-up', 6, 10, 'chest shoulders', 'triceps abs', 3, 'chair', 'Feet on a chair or bed, hands on the floor. Lower your head and chest together.', 'Lower back arching. Brace as if in a plank.'),
  x('archer-pushup', 'push', 'Archer push-up', 5, 8, 'chest triceps', 'shoulders obliques', 4, '', 'Hands very wide. Lower toward one hand while the other arm stays straight. Count reps on each side.', 'Twisting your hips. Keep them level with the floor.', { side: true }),
  x('one-arm-pushup', 'push', 'One-arm push-up', 3, 6, 'chest triceps', 'shoulders obliques abs', 5, '', 'Feet wide, one hand under your chest, the other behind your back. Lower slowly and press up. Count reps on each side.', 'Shoulders rotating open. Do them on a raised surface first.', { side: true }),
  // Push variants
  x('wide-pushup', 'push', 'Wide push-up', 6, 12, 'chest', 'shoulders triceps', 2, '', 'Hands about one and a half shoulder widths apart. Lower with control for more chest work.', 'Going so wide your shoulders pinch.', { from: 3 }),
  x('side-raise', 'push', 'Side raise', 12, 25, 'shoulders', 'upperback', 2, '', 'Stand tall with a full bottle in each hand. Raise your arms out to the sides to shoulder height, pause, then lower slowly. Fill bigger bottles, or load two bags, as it gets easier.', 'Swinging or shrugging. If you need to swing, use less weight.', { from: 1, iso: true }),
  x('pike-pushup', 'push', 'Pike push-up', 5, 10, 'shoulders triceps', 'upperback', 3, '', 'Hips high in an upside-down V. Lower the top of your head to the floor in front of your hands.', 'Turning it into a normal push-up. Keep your hips up.', { from: 3 }),
  x('clap-pushup', 'push', 'Explosive push-up', 4, 8, 'chest triceps', 'shoulders abs', 4, '', 'Lower under control, then press so hard your hands leave the floor. Land with soft elbows.', 'Landing on locked arms.', { from: 4, loud: true }),

  // Pull ladder (needs a bar)
  x('dead-hang', 'pull', 'Dead hang', 20, 45, 'forearms', 'lats shoulders', 1, 'bar', 'Hang from the bar with straight arms and hands shoulder-width apart. Breathe.', 'Going limp at the shoulder. Keep a little tension.', { hold: true }),
  x('scap-pull', 'pull', 'Scapular pull', 6, 10, 'upperback lats', 'forearms', 2, 'bar', 'From a hang with straight arms, pull your shoulder blades down and together. Pause, then release.', 'Bending your elbows. The movement is only a few centimetres.'),
  x('negative-pullup', 'pull', 'Negative pull-up', 4, 8, 'lats biceps', 'upperback forearms', 2, 'bar', 'Step or jump to chin over bar, then lower yourself for 5 seconds or more.', 'Dropping through the bottom half.'),
  x('chinup', 'pull', 'Chin-up', 4, 8, 'lats biceps', 'upperback forearms', 3, 'bar', 'Palms facing you. Drive your elbows down until your chin clears the bar, then lower fully.', 'Half reps. Start each one from straight arms.'),
  x('pullup', 'pull', 'Pull-up', 5, 8, 'lats upperback', 'biceps forearms', 3, 'bar', 'Palms facing away, just wider than your shoulders. Pull your chest toward the bar, then lower fully.', 'Kicking or swinging to finish the rep.'),
  x('l-pullup', 'pull', 'L-sit pull-up', 4, 8, 'lats upperback abs', 'biceps hipflexors', 4, 'bar', 'Hold your legs straight out in front while you pull up.', 'Legs dropping as you tire. Bend your knees before you lose the shape.'),
  x('archer-pullup', 'pull', 'Archer pull-up', 3, 6, 'lats upperback', 'biceps forearms', 5, 'bar', 'Very wide grip. Pull toward one hand while the other arm straightens. Count reps on each side.', 'Rushing. If your elbow hurts, step back a rung.', { side: true }),
  x('wide-pullup', 'pull', 'Wide pull-up', 4, 8, 'lats upperback', 'biceps forearms', 4, 'bar', 'Hands well outside your shoulders. Pull your elbows down toward your ribs.', 'Shrugging your shoulders to your ears.', { from: 4 }),

  // Row ladder (no bar)
  x('towel-row', 'row', 'Towel door row', 10, 15, 'upperback biceps', 'lats forearms', 1, 'towel door', 'Knot a towel, shut it firmly in a door that closes toward you, and lean back holding it. Pull your chest to your hands.', 'A door that could open. Lock it and test it with a gentle pull first.'),
  x('bent-row', 'row', 'Bent-knee table row', 8, 12, 'upperback lats', 'biceps forearms', 2, 'table', 'Lie under a heavy table, hold the edge, knees bent. Pull your chest up to it.', 'A light table that tips. Test it before you hang from it.'),
  x('table-row', 'row', 'Table row', 6, 10, 'upperback lats', 'biceps forearms abs', 3, 'table', 'Same as the bent-knee row, but legs straight and body in one line.', 'Hips dropping before your chest does.'),
  x('raised-row', 'row', 'Feet-raised row', 5, 8, 'upperback lats', 'biceps forearms abs', 4, 'table chair', 'Straight body with your heels on a chair. Pull your chest to the table edge.', 'Craning your neck up instead of pulling.'),

  // Squat ladder
  x('assisted-squat', 'legs', 'Assisted squat', 10, 15, 'quads glutes', 'hamstrings', 1, 'door', 'Hold a door frame. Sit back and down as far as you can with your heels flat, using your hands as little as possible.', 'Heels lifting. Widen your stance a little.'),
  x('squat', 'legs', 'Squat', 10, 20, 'quads glutes', 'hamstrings lowerback', 1, '', 'Feet shoulder-width apart. Sit down between your hips until your thighs pass parallel, then stand tall.', 'Knees caving in. Push them out over your toes.'),
  x('split-squat', 'legs', 'Split squat', 8, 12, 'quads glutes', 'hamstrings adductors', 2, '', 'Take a long step and stay there. Drop your back knee toward the floor, then push up through the front foot. Count reps on each side.', 'Front heel lifting. Step a bit further forward.', { side: true }),
  x('bulgarian-squat', 'legs', 'Bulgarian split squat', 8, 12, 'quads glutes', 'hamstrings adductors', 3, 'chair', 'Back foot on a chair, front foot well ahead. Lower straight down. Count reps on each side.', 'Pushing off the back leg.', { side: true }),
  x('box-pistol', 'legs', 'Pistol squat to chair', 6, 10, 'quads glutes', 'hamstrings calves', 4, 'chair', 'On one leg, sit back slowly to a chair, then stand up without swinging. Count reps on each side.', 'Dropping the last few centimetres onto the chair.', { side: true }),
  x('shrimp-squat', 'legs', 'Shrimp squat', 5, 8, 'quads glutes', 'hamstrings calves', 4, '', 'Hold one foot behind you. Lower until that knee touches a cushion, then stand. Count reps on each side.', 'Tipping forward. Reach your free arm out for balance.', { side: true }),
  x('pistol-squat', 'legs', 'Pistol squat', 4, 8, 'quads glutes', 'hamstrings hipflexors calves', 5, '', 'One leg straight out in front. Squat all the way down on the other and stand back up. Count reps on each side.', 'Heel lifting or lower back rounding hard at the bottom.', { side: true }),
  // Leg variants
  x('reverse-lunge', 'legs', 'Reverse lunge', 8, 12, 'quads glutes', 'hamstrings adductors', 2, '', 'Step back, drop the back knee close to the floor, and return to standing. Count reps on each side.', 'Leaning far forward.', { from: 0, side: true }),
  x('glute-bridge', 'legs', 'Glute bridge', 10, 20, 'glutes', 'hamstrings lowerback', 1, '', 'Lie on your back, feet flat. Drive your hips up, squeeze for a second, and lower.', 'Arching your lower back instead of squeezing your glutes.', { from: 0 }),
  x('calf-raise', 'legs', 'Calf raise', 12, 20, 'calves', '', 1, '', 'Rise onto your toes, pause at the top, lower slowly. Stand on a step for more range.', 'Bouncing.', { from: 0 }),
  x('wall-sit', 'legs', 'Wall sit', 20, 60, 'quads', 'glutes', 2, 'wall', 'Back flat on a wall, thighs level with the floor. Hold.', 'Hands resting on your thighs.', { from: 0, hold: true }),
  x('jump-squat', 'legs', 'Jump squat', 6, 12, 'quads glutes', 'calves hamstrings', 3, '', 'Squat, then jump as high as you can. Land softly and go straight into the next one.', 'Stiff, loud landings.', { from: 2, loud: true }),

  // Abs ladder
  x('dead-bug', 'abs', 'Dead bug', 6, 12, 'abs', 'hipflexors obliques', 1, '', 'On your back, arms and knees up. Lower the opposite arm and leg, then return. Count reps on each side.', 'Lower back lifting off the floor.', { side: true }),
  x('plank', 'abs', 'Plank', 20, 60, 'abs', 'obliques shoulders', 1, '', 'Forearms down, body straight. Squeeze your glutes and pull your ribs toward your hips.', 'Hips sagging or piking up.', { hold: true }),
  x('reverse-crunch', 'abs', 'Reverse crunch', 8, 15, 'abs', 'hipflexors', 2, '', 'On your back, knees bent. Curl your hips off the floor toward your chest, then lower slowly.', 'Swinging your legs for momentum.'),
  x('leg-raise', 'abs', 'Lying leg raise', 8, 12, 'abs hipflexors', 'obliques', 3, '', 'Legs straight. Raise them to vertical, then lower without touching the floor.', 'Lower back arching. Bend your knees a little if it does.'),
  x('hollow-hold', 'abs', 'Hollow hold', 15, 45, 'abs', 'hipflexors quads', 3, '', 'Lower back pressed down, shoulders and legs just off the floor, arms overhead.', 'A gap under your lower back. Raise your legs until it closes.', { hold: true }),
  x('hanging-knee-raise', 'abs', 'Hanging knee raise', 6, 12, 'abs hipflexors', 'forearms', 3, 'bar', 'Hang from the bar and curl your knees up to your chest.', 'Swinging. Pause at the bottom of each rep.'),
  x('v-up', 'abs', 'V-up', 6, 12, 'abs hipflexors', 'quads', 4, '', 'From lying flat, fold up and touch your toes with straight arms and legs.', 'Crashing back down. Lower with control.'),
  x('hanging-leg-raise', 'abs', 'Hanging leg raise', 5, 10, 'abs hipflexors', 'forearms obliques', 4, 'bar', 'Hang from the bar and raise straight legs to hip height or higher.', 'Using swing in place of your abs.'),
  x('l-sit', 'abs', 'L-sit', 8, 20, 'abs hipflexors', 'triceps quads', 5, 'blocks', 'Press down on two sturdy blocks or chairs and hold your legs straight out.', 'Shoulders shrugged up to your ears.', { hold: true }),
  // Ab variants
  x('side-plank', 'abs', 'Side plank', 15, 45, 'obliques', 'abs shoulders glutes', 2, '', 'On one forearm, body in a straight line. Count the seconds on each side.', 'Bottom hip dropping.', { from: 0, hold: true, side: true }),
  x('bicycle-crunch', 'abs', 'Bicycle crunch', 10, 20, 'obliques abs', 'hipflexors', 2, '', 'Bring your opposite elbow and knee together while the other leg extends. Count reps on each side.', 'Pulling on your neck.', { from: 1, side: true }),
  x('mountain-climber', 'abs', 'Mountain climber', 10, 20, 'abs hipflexors', 'shoulders quads', 2, '', 'From the top of a push-up, drive one knee at a time to your chest. Count reps on each side.', 'Hips bouncing up.', { from: 1, side: true }),

  // More push variations
  x('staggered-pushup', 'push', 'Staggered push-up', 5, 10, 'chest triceps', 'shoulders abs', 3, '', 'Set one hand level with your chest and the other a hand’s length further forward. Swap halfway. Count reps on each side.', 'Letting the chest turn toward the lower hand.', { from: 3, side: true }),
  x('spiderman-pushup', 'push', 'Spiderman push-up', 4, 8, 'chest obliques', 'triceps hipflexors', 3, '', 'As you lower, bring one knee out to the elbow on the same side. Return it as you press. Count reps on each side.', 'Dropping your hips to reach the elbow.', { from: 4, side: true }),
  x('hindu-pushup', 'push', 'Hindu push-up', 5, 12, 'shoulders chest', 'triceps lowerback', 3, '', 'Start with hips high. Swoop your chest down and forward close to the floor until it faces ahead, then push your hips back up.', 'Forcing the arch if your lower back complains.', { from: 3 }),
  x('planche-pushup', 'push', 'Pseudo planche push-up', 4, 8, 'shoulders chest', 'triceps abs', 4, '', 'Turn your fingers slightly out and place your hands beside your ribs. Lean your shoulders ahead of your hands and keep that lean as you lower and press.', 'Losing the forward lean on the way up.', { from: 5 }),
  x('t-pushup', 'push', 'T push-up', 4, 8, 'chest obliques', 'shoulders triceps', 3, '', 'Press up, then turn your whole body to the side and reach one arm to the ceiling. Come back and repeat. Count reps on each side.', 'Turning the arm without the hips.', { from: 3, side: true }),
  x('shoulder-tap', 'push', 'Shoulder tap', 8, 16, 'shoulders abs', 'chest obliques', 2, '', 'From the top of a push-up, lift one hand and touch the opposite shoulder. Set it down quietly and switch. Count reps on each side.', 'Rocking from side to side. Move your feet wider.', { from: 2, side: true }),
  x('wall-handstand', 'push', 'Wall handstand hold', 15, 45, 'shoulders', 'triceps upperback abs', 4, 'wall', 'Hands a hand’s length from the wall. Kick up until your heels touch it, then push the floor away and squeeze your legs together.', 'Holding your breath. Come down before your arms tire.', { from: 4, hold: true }),
  x('handstand-pushup', 'push', 'Wall handstand push-up', 2, 6, 'shoulders triceps', 'upperback chest', 5, 'wall', 'From a wall handstand, lower the top of your head slowly to a cushion, then press back to straight arms.', 'Dropping onto your head. Build up with slow lowering only.', { from: 6 }),

  // Dip ladder
  x('bent-dip', 'dips', 'Bench dip, knees bent', 8, 15, 'triceps', 'chest shoulders', 1, 'chair', 'Hands on the edge of a chair set against a wall, feet flat, knees bent. Lower until your elbows reach about 90°, then press up.', 'Shoulders rolling forward. Keep your back close to the chair.'),
  x('straight-dip', 'dips', 'Bench dip, legs straight', 8, 12, 'triceps', 'chest shoulders', 2, 'chair', 'The same dip with your legs straight and heels on the floor.', 'Going so low that your shoulders pinch.'),
  x('raised-dip', 'dips', 'Feet-raised bench dip', 6, 12, 'triceps', 'chest shoulders abs', 3, 'chair', 'Hands on one chair and heels on another. Lower between them and press up.', 'Either chair sliding. Brace both before you start.'),
  x('chair-dip', 'dips', 'Parallel chair dip', 5, 10, 'triceps chest', 'shoulders', 4, 'chair', 'Stand between two heavy, steady chairs with a hand on each. Lift your feet, lower until your elbows reach 90°, and press up.', 'Light chairs that tip. Weigh them down and test them first.'),

  // More pull variations
  x('close-chinup', 'pull', 'Close-grip chin-up', 4, 8, 'biceps lats', 'upperback forearms', 3, 'bar', 'Palms facing you, hands almost touching. Pull until your chin clears the bar and lower fully.', 'Wrists aching. Leave a little more space between your hands.', { from: 3 }),
  x('commando-pullup', 'pull', 'Commando pull-up', 3, 8, 'lats biceps', 'upperback obliques forearms', 4, 'bar', 'Stand side-on with one hand in front of the other on the bar. Pull up with your head to one side, then to the other side next rep.', 'Swinging round. Squeeze your legs together.', { from: 4 }),
  x('band-pullup', 'pull', 'Band-assisted pull-up', 5, 10, 'lats upperback', 'biceps forearms', 2, 'bar band', 'Loop a long band over the bar and put a knee or foot in it. Pull your chin over the bar and lower slowly.', 'The band snapping back. Step out of it with care.', { from: 1 }),
  x('towel-pullup', 'pull', 'Towel pull-up', 3, 6, 'forearms lats', 'upperback biceps', 4, 'bar towel', 'Hang a strong towel over the bar and hold one end in each hand. Pull your chest toward your hands.', 'A worn towel. Pull on it hard before you hang from it.', { from: 4 }),
  x('muscle-up', 'pull', 'Muscle-up', 1, 4, 'lats chest triceps', 'biceps upperback abs', 5, 'bar', 'Pull hard and high toward your lower chest, roll your wrists over the bar, then press to straight arms.', 'Bars fixed in a doorway. You need clear space above a solid bar.', { from: 5 }),

  // Back ladder (no kit)
  x('superman-hold', 'back', 'Superman hold', 15, 40, 'lowerback glutes', 'upperback hamstrings', 1, '', 'Lie face down with your arms ahead. Lift your arms, chest and legs a little and hold while you breathe.', 'Throwing your head back. Look at the floor.', { hold: true }),
  x('prone-y', 'back', 'Prone Y raise', 8, 15, 'upperback shoulders', 'lowerback', 1, '', 'Face down, arms ahead in a Y, thumbs up. Raise your arms as high as you can, pause, and lower.', 'Shrugging. Slide your shoulder blades down first.'),
  x('snow-angel', 'back', 'Reverse snow angel', 6, 12, 'upperback', 'shoulders lowerback lats', 2, '', 'Face down with your arms hovering. Sweep them from overhead to your hips and back without touching the floor.', 'Hands resting on the floor halfway.'),
  x('prone-swimmer', 'back', 'Prone swimmer', 6, 12, 'upperback shoulders', 'lowerback lats', 3, '', 'Face down, reach overhead, then sweep your hands round to the small of your back. Reverse the path.', 'Rushing the end of the sweep.'),

  // More leg variations
  x('sumo-squat', 'legs', 'Sumo squat', 10, 20, 'adductors glutes', 'quads hamstrings', 1, '', 'Take a wide stance with your toes turned out. Sit straight down, keeping your knees over your toes.', 'Knees drifting inward.', { from: 0 }),
  x('pulse-squat', 'legs', 'Pulse squat', 12, 25, 'quads glutes', 'hamstrings', 2, '', 'Sit into the bottom of a squat and move up and down a hand’s width without standing.', 'Creeping higher as your legs burn.', { from: 1 }),
  x('curtsy-lunge', 'legs', 'Curtsy lunge', 8, 12, 'glutes quads', 'adductors hamstrings', 2, '', 'Step one foot back and across behind the other, then bend both knees. Return to standing. Count reps on each side.', 'Front knee twisting inward.', { from: 1, side: true }),
  x('walking-lunge', 'legs', 'Walking lunge', 8, 14, 'quads glutes', 'hamstrings adductors', 2, '', 'Step forward into a lunge, then bring the back foot through into the next step. Count reps on each side.', 'Short steps that push your heel up.', { from: 1, side: true }),
  x('lateral-lunge', 'legs', 'Lateral lunge', 6, 12, 'adductors glutes', 'quads hamstrings', 2, '', 'Step wide to one side and sit back over that foot with the other leg straight. Push back to the middle. Count reps on each side.', 'Lifting the heel of the bent leg.', { from: 1, side: true }),
  x('step-up', 'legs', 'Step-up', 8, 15, 'quads glutes', 'hamstrings calves', 2, 'chair', 'Put your whole foot on a sturdy step or chair. Drive through it to stand tall, then lower slowly. Count reps on each side.', 'Bouncing off the floor foot.', { from: 1, side: true }),
  x('single-bridge', 'legs', 'Single-leg glute bridge', 8, 15, 'glutes hamstrings', 'lowerback abs', 2, '', 'On your back with one foot flat and the other leg straight. Drive your hips up evenly. Count reps on each side.', 'One hip dropping lower than the other.', { from: 1, side: true }),
  x('single-calf', 'legs', 'Single-leg calf raise', 8, 15, 'calves', '', 2, 'wall', 'Stand on one foot with a fingertip on a wall. Rise as high as you can, pause, and lower slowly. Count reps on each side.', 'Rolling onto the outside of your foot.', { from: 1, side: true }),
  x('single-deadlift', 'legs', 'Single-leg deadlift', 6, 12, 'hamstrings glutes', 'lowerback calves', 3, '', 'Stand on one leg with the knee soft. Tip forward from the hip as the other leg reaches back, then stand tall. Count reps on each side.', 'Rounding your back to reach the floor.', { from: 2, side: true }),
  x('hamstring-curl', 'legs', 'Sliding hamstring curl', 5, 10, 'hamstrings', 'glutes lowerback', 3, 'towel', 'Lie on your back with your heels on a towel on a smooth floor and your hips up. Slide your heels away, then drag them back.', 'Hips sinking as your legs straighten.', { from: 2 }),
  x('nordic-negative', 'legs', 'Nordic curl negative', 3, 6, 'hamstrings', 'glutes lowerback', 5, 'chair', 'Kneel on a cushion with your heels held under heavy furniture. Lean forward as slowly as you can and catch yourself with your hands.', 'Bending at the hips. Start with a small lean.', { from: 4 }),
  x('skater-jump', 'legs', 'Skater jump', 8, 16, 'glutes quads', 'adductors calves', 3, '', 'Leap sideways from one foot to the other, landing softly with the free leg behind. Count reps on each side.', 'Landing with your knee caved in.', { from: 2, side: true, loud: true }),
  x('jumping-lunge', 'legs', 'Jumping lunge', 5, 12, 'quads glutes', 'calves hamstrings', 4, '', 'From a lunge, jump and swap legs in the air, landing in the next lunge. Count reps on each side.', 'Slamming your back knee into the floor.', { from: 3, side: true, loud: true }),

  // More ab variations
  x('crunch', 'abs', 'Crunch', 10, 20, 'abs', '', 1, '', 'On your back with knees bent. Curl your shoulder blades off the floor, breathe out, and lower slowly.', 'Pulling your head forward with your hands.', { from: 0 }),
  x('heel-tap', 'abs', 'Heel tap', 10, 20, 'obliques', 'abs', 1, '', 'On your back with knees bent and shoulders slightly raised. Bend side to side to touch each heel. Count reps on each side.', 'Resting your shoulders between taps.', { from: 0, side: true }),
  x('russian-twist', 'abs', 'Russian twist', 8, 20, 'obliques', 'abs hipflexors', 2, '', 'Sit and lean back with a long spine. Turn your chest from side to side, taking your hands past your hip. Count reps on each side.', 'Moving only your arms.', { from: 1, side: true }),
  x('flutter-kick', 'abs', 'Flutter kick', 15, 45, 'abs hipflexors', 'quads', 2, '', 'On your back with straight legs just off the floor. Make small, quick kicks from the hips.', 'Your lower back lifting. Raise your legs a little.', { from: 1, hold: true }),
  x('scissor-kick', 'abs', 'Scissor kick', 8, 16, 'abs hipflexors', 'adductors', 3, '', 'On your back, lower one straight leg as the other rises, then swap in one smooth movement. Count reps on each side.', 'Bending your knees as you tire.', { from: 2, side: true }),
  x('plank-tap', 'abs', 'Plank shoulder tap', 8, 16, 'abs obliques', 'shoulders', 2, '', 'Hold a high plank with your feet wide. Tap one shoulder slowly, pause for a breath, and switch. Count reps on each side.', 'Hips swinging. Imagine a glass of water on your back.', { from: 1, side: true }),
  x('side-dip', 'abs', 'Side plank hip dip', 8, 15, 'obliques', 'abs glutes', 3, '', 'From a side plank, lower your hip almost to the floor and lift it back above the line. Count reps on each side.', 'Rolling your chest toward the floor.', { from: 2, side: true }),
  x('up-down-plank', 'abs', 'Up-down plank', 5, 10, 'abs triceps', 'shoulders obliques', 3, '', 'From a forearm plank, press up onto one hand and then the other, then come back down. Swap the leading arm each rep.', 'Twisting your hips as you climb.', { from: 1 }),
  x('toe-touch', 'abs', 'Toe touch', 10, 20, 'abs', 'hipflexors', 2, '', 'On your back with legs pointing up. Reach for your toes by curling your shoulders off the floor.', 'Swinging your arms for speed.', { from: 1 }),
  x('hollow-rock', 'abs', 'Hollow rock', 8, 20, 'abs', 'hipflexors quads', 4, '', 'Hold a hollow shape and rock from your shoulders to your hips without changing it.', 'Kicking to keep the rock going.', { from: 4 }),
  x('bird-dog', 'abs', 'Bird dog', 6, 12, 'lowerback abs', 'glutes shoulders', 1, '', 'On hands and knees, reach one arm forward and the opposite leg back. Pause, then return. Count reps on each side.', 'Arching your lower back to lift the leg.', { from: 0, side: true }),
  x('dragon-negative', 'abs', 'Dragon flag negative', 2, 6, 'abs', 'lats hipflexors obliques', 5, 'chair', 'Lie down and hold the foot of heavy furniture behind your head. Raise your body onto your shoulders, then lower it slowly in one straight line.', 'Bending at the hips. Tuck your knees to make it easier.', { from: 6 }),

  // Conditioning (timed)
  x('jumping-jack', 'cardio', 'Jumping jack', 20, 60, 'calves shoulders', 'quads adductors', 1, '', 'Jump your feet wide as your arms swing overhead, then jump back in. Stay light on your toes.', 'Flat, heavy landings.', { hold: true, from: 0, loud: true }),
  x('high-knees', 'cardio', 'High knees', 20, 45, 'hipflexors quads', 'calves abs', 2, '', 'Run on the spot, lifting each knee to hip height. Pump your arms.', 'Leaning back as you get tired.', { hold: true, from: 0, loud: true }),
  x('butt-kick', 'cardio', 'Butt kick', 20, 60, 'hamstrings calves', 'quads', 1, '', 'Jog on the spot, bringing each heel up behind you.', 'Swinging your knees forward.', { hold: true, from: 0, loud: true }),
  x('burpee', 'cardio', 'Burpee', 20, 45, 'quads chest', 'shoulders abs calves', 3, '', 'Squat, put your hands down, jump your feet back to a plank, jump them in again and leap up.', 'Hips sagging when your feet land back.', { hold: true, from: 0, loud: true }),
  x('burpee-pushup', 'cardio', 'Burpee with push-up', 20, 45, 'chest quads', 'triceps shoulders abs', 4, '', 'Do a burpee and add one full push-up while you are in the plank.', 'Flopping to the floor in place of a push-up.', { hold: true, from: 0, loud: true }),
  x('squat-thrust', 'cardio', 'Squat thrust', 20, 45, 'abs quads', 'shoulders hipflexors', 2, '', 'From a crouch with hands down, shoot your feet back to a plank and bring them in again. Step them for a quiet version.', 'Letting your shoulders drift behind your hands.', { hold: true, from: 0, loud: true }),
  x('skipping', 'cardio', 'Skipping rope', 30, 60, 'calves', 'shoulders forearms quads', 2, 'rope', 'Turn the rope from your wrists and make small, quick jumps.', 'Jumping much higher than the rope needs.', { hold: true, from: 0, loud: true }),
  x('bear-crawl', 'cardio', 'Bear crawl', 20, 45, 'shoulders abs', 'quads triceps', 3, '', 'Hands and feet down, knees just off the floor. Crawl with the opposite hand and foot together, forward and then back.', 'Hips climbing toward the ceiling.', { hold: true, from: 0 }),
  x('fast-feet', 'cardio', 'Fast feet', 15, 40, 'calves quads', 'hipflexors glutes', 2, '', 'Stay low in a quarter squat and patter your feet as fast as you can.', 'Standing up as you tire.', { hold: true, from: 0, loud: true }),
  x('lateral-shuffle', 'cardio', 'Lateral shuffle', 20, 45, 'glutes quads', 'adductors calves', 2, '', 'Stay low and take quick steps to one side, touch down, and come back.', 'Crossing your feet.', { hold: true, from: 0, loud: true }),
  x('shadow-boxing', 'cardio', 'Shadow boxing', 30, 90, 'shoulders', 'abs obliques triceps calves', 1, '', 'Hands up by your cheeks. Throw straight punches with a small turn of the hips and bring each hand straight back.', 'Snapping your elbow straight.', { hold: true, from: 0 }),

  // Mobility (timed)
  x('cat-cow', 'mobility', 'Cat-cow', 30, 60, 'lowerback', 'abs upperback', 1, '', 'On hands and knees, breathe out and round your back, then breathe in and let your belly sink as you look up.', 'Moving faster than your breath.', { hold: true, from: 0 }),
  x('greatest-stretch', 'mobility', 'World’s greatest stretch', 30, 60, 'hipflexors', 'hamstrings upperback shoulders', 2, '', 'Take a long lunge with both hands inside your front foot. Turn your chest and reach one arm to the ceiling. Swap sides halfway.', 'Letting the back knee collapse.', { hold: true, from: 0 }),
  x('hip-flexor', 'mobility', 'Hip flexor stretch', 30, 60, 'hipflexors', 'quads', 1, '', 'Kneel on one knee, tuck your tailbone under and ease your hips forward. Swap sides halfway.', 'Arching your lower back in place of moving the hip.', { hold: true, from: 0 }),
  x('hamstring-stretch', 'mobility', 'Hamstring stretch', 30, 60, 'hamstrings', 'calves lowerback', 1, '', 'Sit with your legs straight. Fold forward from the hips with a long back until you feel a mild pull.', 'Bouncing to get further.', { hold: true, from: 0 }),
  x('childs-pose', 'mobility', 'Child’s pose', 30, 90, 'lats lowerback', 'glutes shoulders', 1, '', 'Sit back on your heels, stretch your arms ahead and rest your forehead down. Breathe into your back.', 'Forcing it if your knees hurt. Put a cushion under your hips.', { hold: true, from: 0 }),
  x('cobra', 'mobility', 'Cobra stretch', 20, 45, 'abs', 'hipflexors chest', 1, '', 'Lie face down with your hands under your shoulders. Press your chest up and leave your hips on the floor.', 'Pinching your lower back. Keep your elbows bent.', { hold: true, from: 0 }),
  x('dislocate', 'mobility', 'Shoulder pass-through', 30, 60, 'shoulders', 'chest upperback', 1, 'towel', 'Hold a towel wide with straight arms. Lift it up, over and behind you, then bring it back. This is also called a shoulder dislocate.', 'Bending your elbows. Take a wider grip.', { hold: true, from: 0 }),
  x('wrist-stretch', 'mobility', 'Wrist stretch', 20, 45, 'forearms', '', 1, '', 'On hands and knees, rock your weight gently over your palms. Turn your fingers toward your knees for the second half.', 'Putting all your weight on at once.', { hold: true, from: 0 }),
  x('deep-squat', 'mobility', 'Deep squat hold', 30, 90, 'adductors', 'glutes calves lowerback', 1, '', 'Sink into your lowest squat with heels down. Press your elbows out against your knees and keep your chest up.', 'Heels lifting. Slide a folded towel under them.', { hold: true, from: 0 }),
  x('doorway-stretch', 'mobility', 'Doorway chest stretch', 30, 60, 'chest', 'shoulders biceps', 1, 'door', 'Rest a forearm on a door frame at shoulder height and step through until your chest opens. Swap sides halfway.', 'Pushing into pain at the front of the shoulder.', { hold: true, from: 0 }),
  x('figure-four', 'mobility', 'Figure-four stretch', 30, 60, 'glutes', 'lowerback', 1, '', 'On your back, rest one ankle on the other knee and pull that thigh toward you. Swap sides halfway.', 'Lifting your head and tensing your neck.', { hold: true, from: 0 }),
  x('thoracic-rotation', 'mobility', 'Thoracic rotation', 30, 60, 'upperback', 'obliques shoulders', 1, '', 'On hands and knees, reach one arm under you and then open it to the ceiling, following it with your eyes. Swap sides halfway.', 'Shifting your hips to fake the turn.', { hold: true, from: 0 }),
];

export const BY_ID = Object.fromEntries(EXERCISES.map(e => [e.id, e]));
for (const e of EXERCISES) e.bar = e.kit.includes('bar');
export const isVariant = e => e.from !== undefined;

// Placement questions: answer index -> starting exercise.
export const PLACEMENT = {
  push: { q: 'Full push-ups in a row', a: [['None yet', 'incline-pushup'], ['1 to 5', 'knee-pushup'], ['6 to 12', 'pushup'], ['13 to 25', 'diamond-pushup'], ['More than 25', 'decline-pushup']] },
  pull: { q: 'Full pull-ups in a row', a: [['None yet', 'dead-hang'], ['Can hang 45 seconds', 'negative-pullup'], ['1 to 4', 'chinup'], ['5 to 8', 'pullup'], ['More than 8', 'l-pullup']] },
  row: { q: 'Rows under a table', a: [['Never tried', 'towel-row'], ['A few, knees bent', 'bent-row'], ['6 or more, legs straight', 'table-row'], ['More than 10', 'raised-row']] },
  legs: { q: 'Full-depth squats in a row', a: [['Fewer than 10', 'assisted-squat'], ['10 to 20', 'squat'], ['More than 20', 'split-squat'], ['More than 40', 'bulgarian-squat'], ['I can do a pistol squat', 'pistol-squat']] },
  abs: { q: 'Longest plank', a: [['Under 20 seconds', 'dead-bug'], ['20 to 60 seconds', 'plank'], ['1 to 2 minutes', 'leg-raise'], ['More than 2 minutes', 'hollow-hold']] },
};

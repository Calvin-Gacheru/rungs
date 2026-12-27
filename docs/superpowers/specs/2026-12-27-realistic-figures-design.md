# Realistic figures: design

**Why:** Rungs should look like a real training app with real-looking people, not a page of diagrams.

**Goals**
- Every figure is a shaded, 3D-style athlete: natural proportions, tapered limbs, shaped torso, hands, feet, neck, hair; shirt, shorts, shoes.
- One light source: soft shading on skin and clothes, darker far side, floor shadow that follows the movement.
- Equipment with material: steel bar, wooden table and box, plastered wall.
- The main figure stands in a lit gym: subtle wood grain, painted court lines. Thumbnails stay plain so they read at about 100px.

**Unchanged:** layout, colours, text, workouts, saved data, dark mode, offline use, all 47 poses and their animation, reduced motion.

**Constraints:** no build step, no dependencies, no downloaded images. Figures redraw every frame, so drawing must stay cheap. SVG gradient ids must not collide between figures.

**Approaches**
1. *Shaded SVG on the existing joints (picked):* one body upgrade covers every exercise and keeps animation. Looks like a good illustration, not a photograph.
2. *Photos or video:* most real, but needs consistent licensed footage of 47 exercises and makes the offline download much bigger.

**Left to the builder:** exact body contours, palette values, gradient technique.

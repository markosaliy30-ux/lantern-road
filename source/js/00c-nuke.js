// ---------- The nuclear button: what the show and the ruin share ----------
// Everything is a function of t, seconds since the button was pressed, so every screen in a room plays the same thing.
// 22g-nuke-show.js draws it (jet, bomb, flash, cloud, camera, sound). 22h-nuke-world.js does it (who may, deaths, ruin, crater, mending).
const NUKE = {
  x: 0, z: -31,                                        // ground zero: the market square
  way: .6,                                             // heading of the jet's run
  drop: 4.6, hit: 8.5,                                 // the bomb leaves the jet; it bursts
  wave: 75,                                            // metres a second: how fast death spreads after the hit
  far: 300, cut: 12.15,                                // whoever stands further off than this has the camera back at the cut, and sees the wave come
  all: 1300,                                           // from ground zero to the last corner of the world
  free: 17, end: 45,                                   // the camera goes back to the players; the last smoke is gone
  hole: 52, deep: 15, lip: 4.5                         // crater: radius to the lip, depth below the plan, height of the lip
};
const nukeReach = t => Math.max(0, t - NUKE.hit) * NUKE.wave;      // how far from ground zero the wave has come
// Height the crater adds at a distance r from ground zero (blends to 0 by 1.6 * hole).
const craterAt = r => { const k = r / NUKE.hole; if (k >= 1.6) return 0; const s = Math.min(1, k); const bowl = -NUKE.deep * (1 - s * s) ** 1.15; const lip = NUKE.lip * Math.exp(-(((k - 1.04) / .2) ** 2)); return bowl + lip * (1 - Math.max(0, (k - 1.3) / .3)); };

// Leafquill camera path: a pure function of story time T (0 to STORY_LENGTH).
// Segment 0 is the hero, segments 1 to 5 are the chapters (one photo panel each),
// segment 6 is the outro view from above. No DOM or three.js here, so it can be tested in Node.

export const PANEL_COUNT = 5;
export const PANEL_RADIUS = 7.5;
export const PANEL_Y = 1.7;
export const PANEL_HEIGHT = 4.4;
export const PANEL_ARC = (Math.PI * 2) / PANEL_COUNT - 0.2; // radians each photo spans
export const STORY_LENGTH = 7;

const ORBIT_R = 4.6;
const ORBIT_Y = 1.25;
const INSIDE_R = 5.2;
const INSIDE_DEEP_R = 5.6;
const INSIDE_Y = 1.75;
const CHEST_TARGET = [0, 0.6, 0];

export const panelAngle = (i) => (i * Math.PI * 2) / PANEL_COUNT;

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const lerp = (a, b, t) => a + (b - a) * t;
// sine in-out: gentle start and stop, peak speed about 1.6x the average
const ease = (t) => (1 - Math.cos(Math.PI * clamp01(t))) / 2;
const lerp3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const polar = (r, a, y) => [r * Math.sin(a), y, r * Math.cos(a)];
const band = (s, from, to) => clamp01((s - from) / (to - from));

export const panelCentre = (i) => polar(PANEL_RADIUS, panelAngle(i), PANEL_Y);

function polarLerp(r0, a0, y0, r1, a1, y1, t) {
  return polar(lerp(r0, r1, t), lerp(a0, a1, t), lerp(y0, y1, t));
}

// Where the camera sits and looks for story time T.
export function cameraAt(T) {
  const t = Math.min(STORY_LENGTH, Math.max(0, T));
  const seg = Math.min(STORY_LENGTH - 1, Math.floor(t));
  const s = t - seg;

  if (seg === 0) {
    const u = ease(band(s, 0.3, 1));
    return {
      pos: polarLerp(5.4, Math.PI - 0.9, 1.9, ORBIT_R, Math.PI, ORBIT_Y, u),
      target: CHEST_TARGET.slice(),
      fov: lerp(40, 44, u),
    };
  }

  if (seg === STORY_LENGTH - 1) {
    const last = PANEL_COUNT - 1;
    const u = ease(band(s, 0, 0.75));
    const from = polar(INSIDE_DEEP_R, panelAngle(last), INSIDE_Y);
    const to = polar(3.2, panelAngle(last) + Math.PI + 0.2, 8.5);
    const pos = lerp3(from, to, u);
    return {
      pos,
      target: lerp3(panelCentre(last), [0, 0.4, 0], ease(band(s, 0, 0.5))),
      fov: lerp(38, 52, u),
    };
  }

  const i = seg - 1; // panel index for this chapter
  const a = panelAngle(i);
  const orbitA = a + Math.PI;

  // a) arrive: swing from inside the previous photo round to this side of the chest
  if (s < 0.38) {
    const u = ease(s / 0.38);
    if (i === 0) return { pos: polar(ORBIT_R, orbitA, ORBIT_Y), target: CHEST_TARGET.slice(), fov: 44 };
    const pa = panelAngle(i - 1);
    return {
      pos: polarLerp(INSIDE_DEEP_R, pa, INSIDE_Y, ORBIT_R, a - Math.PI, ORBIT_Y, u),
      target: lerp3(panelCentre(i - 1), CHEST_TARGET, ease(band(s, 0, 0.28))),
      fov: lerp(38, 44, u),
    };
  }
  // b) hold beside the chest, the photo standing behind it
  if (s < 0.5) {
    const u = (s - 0.38) / 0.12;
    return { pos: polar(ORBIT_R, orbitA + 0.06 * u, ORBIT_Y), target: CHEST_TARGET.slice(), fov: 44 };
  }
  // c) push over the chest and into the photograph
  if (s < 0.85) {
    const u = ease((s - 0.5) / 0.35);
    const from = polar(ORBIT_R, orbitA + 0.06, ORBIT_Y);
    const to = polar(INSIDE_R, a, INSIDE_Y);
    const pos = lerp3(from, to, u);
    pos[1] += 1.9 * Math.sin(Math.PI * u);
    return {
      pos,
      target: lerp3(CHEST_TARGET, panelCentre(i), ease(clamp01(u * 1.6))),
      fov: lerp(44, 38, u),
    };
  }
  // d) inside the photo, drifting a little deeper
  const u = (s - 0.85) / 0.15;
  return { pos: polar(lerp(INSIDE_R, INSIDE_DEEP_R, u), a, INSIDE_Y), target: panelCentre(i), fov: 38 };
}

// Everything else the scene does for T: lid, ribbon, cinnamon quills.
export function storyState(T) {
  const t = Math.min(STORY_LENGTH, Math.max(0, T));
  const cam = cameraAt(t);
  const chapter = Math.min(STORY_LENGTH - 1, Math.floor(t));
  // lid: ajar at first, opens through spices into packing, shuts for the gift
  let lid = 0.12;
  if (t >= 3 && t < 5) lid = lerp(0.12, 1.75, ease(clamp01((t - 3.3) / 0.9)));
  if (t >= 5) lid = lerp(1.75, 0, ease(clamp01((t - 5) / 0.3)));
  const ribbon = t >= 5 ? ease(clamp01((t - 5.25) / 0.3)) : 0;
  let quills = 0;
  if (t >= 3 && t < 4) quills = ease(clamp01((t - 3) / 0.3)) * (1 - ease(clamp01((t - 3.85) / 0.15)));
  return { ...cam, chapter, lid, ribbon, quills };
}

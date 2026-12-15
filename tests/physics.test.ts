import assert from "node:assert/strict";
import { test } from "node:test";

import { blendFormations, createAnchors, STILL, type Anchors } from "../src/domain/formations/blend.ts";
import { buildFormationSet, CAMERA, FORMATION, viewportAt } from "../src/domain/formations/index.ts";
import type { AlphaMask } from "../src/domain/formations/wordmark.ts";
import { NOTE_STATE, PaperSim, type SimFrame } from "../src/domain/physics/PaperSim.ts";

const ASPECT = 16 / 9;
const TAN_HALF_FOV = Math.tan((CAMERA.fov * Math.PI) / 360);
const VIEW = viewportAt(ASPECT);
const SPACE = { ...VIEW, cameraDistance: CAMERA.distance };

/** View-projection for a camera on the z axis looking at the wall, column-major. */
function viewProjection(): Float32Array {
  const m = new Float32Array(16);
  m[0] = 1 / (TAN_HALF_FOV * ASPECT);
  m[5] = 1 / TAN_HALF_FOV;
  m[10] = -1;
  m[11] = -1;
  // Depth along w: distance from the camera to the point.
  m[15] = CAMERA.distance;
  m[14] = CAMERA.distance;
  return m;
}

function barMask(width = 300, height = 90): AlphaMask {
  const data = new Uint8Array(width * height);
  for (let y = height / 3; y < (height * 2) / 3; y++) data.fill(255, y * width, (y + 1) * width);
  return { width, height, data };
}

/** A single note stuck flat on the wall at the origin. */
function oneNote(): { sim: PaperSim; anchors: Anchors; frame: SimFrame } {
  const anchors = createAnchors(1);
  anchors.rotation[3] = 1;
  anchors.shape.set([0.3, 1, 0, 0]);
  const sim = new PaperSim(1, new Float32Array([0.5, 0.5, 0.5, 0.5]));
  sim.configure(SPACE, new Float32Array(3), new Float32Array([0, 0, 0, 1]));
  const frame: SimFrame = {
    dt: 1 / 60,
    anchors,
    released: new Uint8Array(1),
    viewProjection: viewProjection(),
    tanHalfFov: TAN_HALF_FOV,
    aspect: ASPECT,
    pointer: { fromX: 0, fromY: 0, x: 0, y: 0, vx: 0, vy: 0 },
    blasts: [],
    floor: true,
    wall: true,
    adhesion: 1,
    calm: false,
  };
  return { sim, anchors, frame };
}

const run = (sim: PaperSim, frame: SimFrame, seconds: number) => {
  for (let i = 0; i < Math.round(seconds * 60); i++) sim.step(frame);
};

test("blendFormations returns each formation at the ends of the mix", () => {
  const set = buildFormationSet({ count: 200, view: VIEW, mask: barMask(), seed: 5 });
  const from = set.formations[FORMATION.wordmark];
  const to = set.formations[FORMATION.grid];
  const anchors = createAnchors(200);
  const input = { from, to, stagger: 0.8, seeds: set.seeds, fromMotion: STILL, toMotion: STILL, tumble: true };

  blendFormations({ ...input, mix: 0 }, anchors);
  assert.deepEqual(anchors.position, from.position);
  assert.deepEqual(anchors.rotation, from.rotation);
  blendFormations({ ...input, mix: 1 }, anchors);
  assert.deepEqual(anchors.position, to.position);

  blendFormations({ ...input, mix: 0.5 }, anchors);
  let airborne = 0;
  for (let i = 0; i < 200; i++) {
    const [x, y, z, w] = anchors.rotation.subarray(i * 4, i * 4 + 4);
    assert.ok(Math.abs(Math.hypot(x, y, z, w) - 1) < 1e-4);
    if (anchors.shape[i * 4 + 3] > 0) airborne++;
  }
  assert.ok(anchors.position.every(Number.isFinite));
  assert.ok(airborne > 50, `only ${airborne} notes were mid-flight`);
});

test("blendFormations applies a formation's spin and travel", () => {
  const set = buildFormationSet({ count: 50, view: VIEW, mask: barMask(), seed: 5 });
  const tunnel = set.formations[FORMATION.tunnel];
  const anchors = createAnchors(50);
  const motion = { spin: Math.PI / 2, travel: 3 };
  blendFormations(
    { from: tunnel, to: tunnel, mix: 0, stagger: 0.8, seeds: set.seeds, fromMotion: motion, toMotion: motion, tumble: true },
    anchors,
  );
  // A quarter turn about z sends (x, y) to (-y, x).
  assert.ok(Math.abs(anchors.position[0] + tunnel.position[1]) < 1e-5);
  assert.ok(Math.abs(anchors.position[1] - tunnel.position[0]) < 1e-5);
  assert.ok(Math.abs(anchors.position[2] - tunnel.position[2] - 3) < 1e-5);
});

test("a note stays stuck in still air and under a slow pointer", () => {
  const { sim, frame } = oneNote();
  run(sim, frame, 2);
  assert.equal(sim.state[0], NOTE_STATE.stuck);
  frame.pointer.vx = 0.3;
  run(sim, frame, 2);
  assert.equal(sim.state[0], NOTE_STATE.stuck);
  assert.deepEqual(Array.from(sim.position), [0, 0, 0]);
});

test("a fast sweep peels a note, it lands on the floor, then flies home", () => {
  const { sim, frame } = oneNote();
  frame.pointer.vx = 2.5;
  run(sim, frame, 0.5);
  assert.equal(sim.state[0], NOTE_STATE.free);
  frame.pointer.vx = 0;

  run(sim, frame, 4);
  assert.equal(sim.state[0], NOTE_STATE.resting);
  const floor = -VIEW.height / 2;
  assert.ok(sim.position[1] < floor + 1.5 && sim.position[1] > floor - 1.5, `rested at y=${sim.position[1]}`);
  assert.ok(sim.position[2] >= 0.06, "passed through the wall");

  run(sim, frame, 10);
  assert.equal(sim.state[0], NOTE_STATE.stuck);
  assert.deepEqual(Array.from(sim.position), [0, 0, 0]);
  assert.equal(sim.looseCount(), 0);
});

test("reduced motion keeps wind from peeling, but a blast still works", () => {
  const { sim, frame } = oneNote();
  frame.calm = true;
  frame.pointer.vx = 4;
  run(sim, frame, 1);
  assert.equal(sim.state[0], NOTE_STATE.stuck);
  frame.pointer.vx = 0;
  frame.blasts = [{ x: 0.02, y: 0, strength: 1 }];
  sim.step(frame);
  assert.equal(sim.state[0], NOTE_STATE.free);
});

test("background notes and notes in mid-flight cannot be peeled", () => {
  const dim = oneNote();
  dim.anchors.shape[1] = 0.2;
  dim.frame.pointer.vx = 4;
  run(dim.sim, dim.frame, 1);
  assert.equal(dim.sim.state[0], NOTE_STATE.stuck);

  const flying = oneNote();
  flying.anchors.shape[3] = 0.5;
  flying.frame.blasts = [{ x: 0, y: 0, strength: 1 }];
  flying.sim.step(flying.frame);
  assert.equal(flying.sim.state[0], NOTE_STATE.stuck);
});

test("released notes fall into a heap near their guides and return when recalled", () => {
  const count = 300;
  const set = buildFormationSet({ count, view: VIEW, mask: barMask(), seed: 9 });
  const pile = set.formations[FORMATION.pile];
  const anchors = createAnchors(count);
  blendFormations(
    { from: set.formations[FORMATION.grid], to: pile, mix: 0, stagger: 0.8, seeds: set.seeds, fromMotion: STILL, toMotion: STILL, tumble: true },
    anchors,
  );
  const sim = new PaperSim(count, set.seeds);
  sim.configure(SPACE, pile.position, pile.rotation);
  const frame: SimFrame = {
    dt: 1 / 60,
    anchors,
    released: new Uint8Array(count).fill(1),
    viewProjection: viewProjection(),
    tanHalfFov: TAN_HALF_FOV,
    aspect: ASPECT,
    pointer: { fromX: 0, fromY: 0, x: 0, y: 0, vx: 0, vy: 0 },
    blasts: [],
    floor: true,
    wall: false,
    adhesion: 1,
    calm: false,
  };

  run(sim, frame, 12);
  let resting = 0;
  let offTarget = 0;
  for (let i = 0; i < count; i++) {
    if (sim.state[i] === NOTE_STATE.resting) resting++;
    if (Math.abs(sim.position[i * 3] - pile.position[i * 3]) > 2.5) offTarget++;
    assert.ok(Number.isFinite(sim.position[i * 3 + 1]));
    assert.ok(sim.position[i * 3 + 1] < 0, "a released note is still up on the wall");
  }
  assert.ok(resting > count * 0.9, `only ${resting}/${count} came to rest`);
  assert.ok(offTarget < count * 0.1, `${offTarget} notes landed far from their guide`);

  frame.released.fill(0);
  run(sim, frame, 5);
  assert.equal(sim.looseCount(), 0);
  assert.deepEqual(sim.position, anchors.position);
});

test("burst throws the wall into the air and every note comes home", () => {
  const count = 200;
  const set = buildFormationSet({ count, view: VIEW, mask: barMask(), seed: 3 });
  const anchors = createAnchors(count);
  const wordmark = set.formations[FORMATION.wordmark];
  blendFormations(
    { from: wordmark, to: wordmark, mix: 0, stagger: 0.8, seeds: set.seeds, fromMotion: STILL, toMotion: STILL, tumble: true },
    anchors,
  );
  const pile = set.formations[FORMATION.pile];
  const sim = new PaperSim(count, set.seeds);
  sim.configure(SPACE, pile.position, pile.rotation);
  const frame: SimFrame = {
    dt: 1 / 60,
    anchors,
    released: new Uint8Array(count),
    viewProjection: viewProjection(),
    tanHalfFov: TAN_HALF_FOV,
    aspect: ASPECT,
    pointer: { fromX: 0, fromY: 0, x: 0, y: 0, vx: 0, vy: 0 },
    blasts: [],
    floor: true,
    wall: true,
    adhesion: 1,
    calm: false,
  };
  sim.step(frame);
  assert.equal(sim.looseCount(), 0);

  sim.burst();
  assert.equal(sim.looseCount(), count);
  run(sim, frame, 0.2);
  let moved = 0;
  let behindWall = 0;
  for (let i = 0; i < count; i++) {
    if (Math.hypot(sim.position[i * 3] - anchors.position[i * 3], sim.position[i * 3 + 1] - anchors.position[i * 3 + 1]) > 0.2) moved++;
    if (anchors.position[i * 3 + 2] < -1 && sim.position[i * 3 + 2] < -0.5) behindWall++;
  }
  assert.ok(moved > count * 0.8, `only ${moved} notes left their place`);
  assert.ok(behindWall > 0, "background notes were pulled through the wall");

  run(sim, frame, 5);
  assert.equal(sim.looseCount(), 0);
  assert.deepEqual(sim.position, anchors.position);
});

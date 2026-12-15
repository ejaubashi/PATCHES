import assert from "node:assert/strict";
import { test } from "node:test";

import { BOARD_LIMITS, moveNote, parseBoardNotes, peelNote, sanitizeNoteText, stickNote, swapNotes, SEED_NOTES } from "../src/domain/board.ts";
import { assignSlots, createInstanceLayout } from "../src/domain/formations/assign.ts";
import { buildFormationSet, FORMATION, FORMATION_COUNT, sanitizeWord, viewportAt, wordLines } from "../src/domain/formations/index.ts";
import { sampleMask, wordmarkFormation, type AlphaMask } from "../src/domain/formations/wordmark.ts";
import { quatFromBasis, quatFromEuler, quatRotate } from "../src/domain/math/quat.ts";
import { allocateCounts, hexToLinearRgb, NOTE_COLORS } from "../src/domain/palette.ts";
import { createRng } from "../src/domain/random.ts";
import { mirrorFrame } from "../src/domain/screen/mirror.ts";
import { PixelScreen } from "../src/domain/screen/PixelScreen.ts";
import { rainSignal, renderClock, waveSignal } from "../src/domain/screen/signals.ts";
import { sceneFloat, sceneProgress, stepAt } from "../src/domain/timeline.ts";

const near = (actual: number, expected: number, epsilon = 1e-5) =>
  assert.ok(Math.abs(actual - expected) < epsilon, `${actual} is not close to ${expected}`);

/** A solid bar across the middle third of the mask. */
function barMask(width = 300, height = 90): AlphaMask {
  const data = new Uint8Array(width * height);
  for (let y = height / 3; y < (height * 2) / 3; y++) data.fill(255, y * width, (y + 1) * width);
  return { width, height, data };
}

test("rng is deterministic and stays in [0, 1)", () => {
  const a = createRng(42);
  const b = createRng(42);
  for (let i = 0; i < 200; i++) {
    const value = a();
    assert.equal(value, b());
    assert.ok(value >= 0 && value < 1);
  }
});

test("allocateCounts always sums to the total", () => {
  const shares = NOTE_COLORS.map((color) => color.share);
  for (const total of [0, 1, 7, 900, 1800, 1801]) {
    assert.equal(allocateCounts(total, shares).reduce((sum, n) => sum + n, 0), total);
  }
});

test("hexToLinearRgb converts from sRGB", () => {
  assert.deepEqual(hexToLinearRgb("#000000"), [0, 0, 0]);
  assert.deepEqual(hexToLinearRgb("#FFFFFF"), [1, 1, 1]);
  near(hexToLinearRgb("#808080")[0], 0.2158605, 1e-6);
  assert.throws(() => hexToLinearRgb("red"));
});

test("quaternion helpers rotate as expected", () => {
  const [x, y, z] = quatRotate(quatFromEuler(0, 0, Math.PI / 2), [1, 0, 0]);
  near(x, 0);
  near(y, 1);
  near(z, 0);
  const basis = quatFromBasis([0, 1, 0], [0, 0, 1], [1, 0, 0]);
  const [nx, ny, nz] = quatRotate(basis, [0, 0, 1]);
  near(nx, 1);
  near(ny, 0);
  near(nz, 0);
});

test("assignSlots is a permutation that bands colours by field", () => {
  const count = 600;
  const layout = createInstanceLayout(count, [0.5, 0.3, 0.2]);
  const field = Float32Array.from({ length: count }, (_, i) => (i * 7919) % count);
  const slotOf = assignSlots(field, layout, createRng(3));
  assert.equal(new Set(slotOf).size, count);
  // Every note of an earlier colour sits lower in the field than any note of a later colour.
  const [first, second] = layout.blocks;
  const maxFirst = Math.max(...Array.from(slotOf.slice(first.start, first.end), (slot) => field[slot]));
  const minSecond = Math.min(...Array.from(slotOf.slice(second.start, second.end), (slot) => field[slot]));
  assert.ok(maxFirst < minSecond);
});

test("sampleMask fills the budget without exceeding it", () => {
  const cells = sampleMask(barMask(), 120);
  assert.ok(cells.count > 60 && cells.count <= 120, `count ${cells.count}`);
  for (let i = 0; i < cells.count; i++) {
    const y = cells.centers[i * 2 + 1];
    assert.ok(y > 25 && y < 65, `cell centre ${y} is outside the bar`);
  }
});

test("phone titles sit between the header and the read-me note, including after rotation", () => {
  for (const [width, height] of [[320, 568], [390, 844], [844, 390]]) {
    const view = viewportAt(width / height);
    const mask = width < height ? barMask(120, 300) : barMask(300, 90);
    mask.data.fill(255);
    const title = wordmarkFormation(1200, view, mask, createRng(7), height);
    assert.ok(title.textCount > 0);
    for (let i = 0; i < title.textCount; i++) {
      const x = (0.5 + title.position[i * 3] / view.width) * width;
      const y = (0.5 - title.position[i * 3 + 1] / view.height) * height;
      assert.ok(y > 64 && y < height && x > 0 && x < width);
      assert.ok(width < height ? y < height - 200 : x < width / 2);
    }
  }
});

test("buildFormationSet produces finite, unit-rotation formations", () => {
  const count = 500;
  const set = buildFormationSet({ count, view: viewportAt(16 / 9), mask: barMask(), seed: 7 });
  assert.equal(set.formations.length, FORMATION_COUNT);
  assert.ok(set.textCount > 0 && set.textCount < count);
  assert.equal(set.grid.cols * set.grid.rows <= count, true);
  for (const formation of set.formations) {
    assert.equal(formation.position.length, count * 3);
    assert.ok(formation.position.every(Number.isFinite));
    assert.ok(formation.scale.every((scale) => scale > 0));
    for (let i = 0; i < count; i++) {
      const [x, y, z, w] = formation.rotation.subarray(i * 4, i * 4 + 4);
      near(Math.hypot(x, y, z, w), 1, 1e-4);
    }
  }
  assert.ok(set.cells.every((uv) => uv > 0 && uv < 1));
  // The grid covers the whole viewport.
  const grid = set.formations[FORMATION.grid].position;
  let maxX = 0;
  for (let i = 0; i < count; i++) maxX = Math.max(maxX, grid[i * 3]);
  assert.ok(maxX > set.view.width / 2 - set.grid.cellSize);
});

test("buildFormationSet is stable for a given seed", () => {
  const input = { count: 200, view: viewportAt(1.6), mask: barMask(), seed: 11 };
  assert.deepEqual(buildFormationSet(input).formations[2].position, buildFormationSet(input).formations[2].position);
});

test("signals stay within [0, 1]", () => {
  for (let i = 0; i < 400; i++) {
    const wave = waveSignal(i % 40, i % 23, i * 0.37);
    const rain = rainSignal(i % 40, i % 23, 23, i * 0.37);
    assert.ok(wave >= 0 && wave <= 1);
    assert.ok(rain >= 0 && rain <= 1);
  }
});

test("renderClock draws inside the grid in both layouts", () => {
  const wide = renderClock(56, 32, 21, 48, true);
  const lit = wide.reduce((sum, v) => sum + v, 0);
  assert.ok(lit > 100);
  assert.ok(lit > renderClock(56, 32, 21, 48, false).reduce((sum, v) => sum + v, 0));
  const tall = renderClock(20, 45, 9, 5, true);
  assert.ok(tall.reduce((sum, v) => sum + v, 0) > 20);
  assert.notDeepEqual(renderClock(56, 32, 11, 11, true), renderClock(56, 32, 11, 12, true));
});

test("PixelScreen eases toward the signal and remembers ink", () => {
  const screen = new PixelScreen(12, 8);
  const clock = { time: 0, hours: 0, minutes: 0, seconds: 0 };
  screen.stamp(6, 4, 2);
  screen.step(1 / 60, "draw", clock);
  const first = screen.bytes[4 * 12 + 6];
  assert.ok(first > 0 && first < 255);
  for (let i = 0; i < 30; i++) screen.step(1 / 60, "draw", clock);
  assert.ok(screen.bytes[4 * 12 + 6] > first);
  assert.equal(screen.bytes[0], 0);
  // Stamps outside the grid are ignored rather than thrown.
  screen.stamp(-50, 900, 3);
});

test("timeline maps scroll to scenes", () => {
  const spans = [
    { top: 0, height: 1500 },
    { top: 1500, height: 2500 },
    { top: 4000, height: 1000 },
  ];
  assert.equal(sceneFloat(0, 1000, spans), 0);
  assert.equal(sceneFloat(400, 1000, spans), 0);
  near(sceneFloat(1000, 1000, spans), 0.5);
  assert.equal(sceneFloat(1500, 1000, spans), 1);
  assert.equal(sceneFloat(2800, 1000, spans), 1);
  assert.equal(sceneFloat(9000, 1000, spans), 2);
  assert.equal(sceneProgress(500, 1000, spans[1]), 0);
  near(sceneProgress(2250, 1000, spans[1]), 0.5);
  assert.equal(sceneProgress(4000, 1000, spans[1]), 1);
  assert.equal(stepAt(0.1, 4, 0.2, 0.8), 0);
  assert.equal(stepAt(0.2, 4, 0.2, 0.8), 1);
  assert.equal(stepAt(0.55, 4, 0.2, 0.8), 3);
  assert.equal(stepAt(0.99, 4, 0.2, 0.8), 4);
});

test("board notes are sanitised, capped and movable", () => {
  assert.equal(sanitizeNoteText("  hello \n\n world  "), "hello world");
  assert.equal(sanitizeNoteText("x".repeat(500)).length, BOARD_LIMITS.maxChars);
  const rng = createRng(1);
  assert.equal(stickNote(SEED_NOTES, { id: "a", text: "   ", color: "pink", now: 10 }, rng), null);

  let notes = [...SEED_NOTES];
  for (let i = 0; i < 30; i++) {
    notes = stickNote(notes, { id: `n${i}`, text: `note ${i}`, color: "pink", now: 100 + i }, rng) ?? notes;
  }
  assert.equal(notes.length, BOARD_LIMITS.maxNotes);
  assert.equal(notes.at(-1)?.id, "n29");
  assert.ok(notes.every((note) => note.x >= 0 && note.x <= 1 && note.y >= 0 && note.y <= 1));

  const moved = moveNote(notes, "n20", 4, -2);
  assert.deepEqual([moved.at(-1)?.id, moved.at(-1)?.x, moved.at(-1)?.y], ["n20", 1, 0]);
  assert.equal(peelNote(moved, "n20").length, BOARD_LIMITS.maxNotes - 1);
});

test("mobile swaps preserve note coordinates and the oldest note still makes room", () => {
  const rng = createRng(9);
  const full = Array.from({ length: BOARD_LIMITS.maxNotes }, (_, i) => ({
    ...SEED_NOTES[0], id: String(i), createdAt: i,
  }));
  const swapped = swapNotes(full, "0", "3");
  assert.equal(swapped[0], full[3]);
  assert.equal(swapped[3], full[0]);
  assert.deepEqual(swapNotes(swapped, "3", "missing"), swapped);
  const next = stickNote(swapped, { id: "new", text: "hi", color: "green", now: 99 }, rng);
  assert.ok(next && !next.some((note) => note.id === "0") && next.includes(full[3]));
});

test("parseBoardNotes drops malformed entries", () => {
  const parsed = parseBoardNotes([
    SEED_NOTES[0],
    { id: "bad-colour", text: "x", color: "beige", x: 0, y: 0, tilt: 0, createdAt: 1 },
    { id: "bad-number", text: "x", color: "pink", x: Number.NaN, y: 0, tilt: 0, createdAt: 1 },
    { id: "wild", text: "ok", color: "pink", x: 9, y: -3, tilt: 90, createdAt: 1 },
    null,
    "nope",
  ]);
  assert.deepEqual(
    parsed.map((note) => note.id),
    ["seed-1", "wild"],
  );
  assert.deepEqual([parsed[1].x, parsed[1].y, parsed[1].tilt], [1, 0, 12]);
  assert.deepEqual(parseBoardNotes("garbage"), []);
});

test("a different word changes the wordmark and nothing else", () => {
  const input = { count: 300, view: viewportAt(16 / 9), seed: 7 };
  const wide = buildFormationSet({ ...input, mask: barMask(300, 90) });
  const narrow = buildFormationSet({ ...input, mask: barMask(120, 90) });
  assert.notDeepEqual(wide.formations[FORMATION.wordmark].position, narrow.formations[FORMATION.wordmark].position);
  for (const index of [FORMATION.scatter, FORMATION.grid, FORMATION.tunnel, FORMATION.pile]) {
    assert.deepEqual(wide.formations[index].position, narrow.formations[index].position);
    assert.deepEqual(wide.formations[index].rotation, narrow.formations[index].rotation);
  }
  assert.deepEqual(wide.seeds, narrow.seeds);
  assert.deepEqual(wide.cells, narrow.cells);
});

test("sanitizeWord keeps what the wall can spell", () => {
  assert.equal(sanitizeWord("  hello   world!! "), "HELLO WORL");
  assert.equal(sanitizeWord("<script>"), "SCRIPT");
  assert.equal(sanitizeWord("çelës"), "ÇELËS");
  assert.equal(sanitizeWord("I \u2764 U"), "I \u2764 U");
  assert.equal(sanitizeWord("   "), "PATCHES");
  assert.equal(sanitizeWord("@#$%"), "PATCHES");
});

test("wordLines stacks evenly on tall frames only", () => {
  assert.deepEqual(wordLines("PATCHES", 16 / 9), ["PATCHES"]);
  assert.deepEqual(wordLines("PATCHES", 0.46), ["PAT", "CH", "ES"]);
  assert.deepEqual(wordLines("HELLO", 0.46), ["HEL", "LO"]);
  assert.deepEqual(wordLines("GO NOW", 0.46), ["GO", "NOW"]);
  assert.equal(wordLines("ABCDEFGHIJ", 0.46).join(""), "ABCDEFGHIJ");
  assert.ok(wordLines("ABCDEFGHIJ", 0.46).every((line) => line.length >= 2 && line.length <= 3));
});

test("mirrorFrame flips the picture and stretches its contrast", () => {
  const cols = 4;
  const rows = 2;
  const rgba = new Uint8ClampedArray(cols * rows * 4);
  // A dim horizontal ramp, darkest on the left.
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) rgba.fill(40 + col * 20, (row * cols + col) * 4, (row * cols + col) * 4 + 3);
  }
  const out = new Float32Array(cols * rows);
  mirrorFrame(rgba, cols, rows, out);
  near(out[0], 1);
  near(out[cols - 1], 0);
  assert.ok(out[1] > out[2]);

  // A flat frame stays flat instead of turning into noise.
  mirrorFrame(new Uint8ClampedArray(cols * rows * 4).fill(128), cols, rows, out);
  assert.ok(out.every((value) => value === 0));

  const screen = new PixelScreen(cols, rows);
  screen.feed.fill(1);
  for (let i = 0; i < 60; i++) screen.step(1 / 60, "mirror", { time: 0, hours: 0, minutes: 0, seconds: 0 });
  assert.ok(screen.bytes.every((value) => value > 240));
});

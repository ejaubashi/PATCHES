import assert from "node:assert/strict";
import { test } from "node:test";

import { STORIES, WINDOWS, nearestVacancy } from "../src/domain/city.ts";
import { parseMemories, SLOT_COUNT } from "../src/domain/memory.ts";

test("the waterfront has one address per window and all stories have a valid distinct home", () => {
  assert.equal(WINDOWS.length, SLOT_COUNT);
  assert.equal(new Set(WINDOWS.map(({ x, y }) => x + "," + y)).size, SLOT_COUNT);
  assert.deepEqual(parseMemories(STORIES), STORIES);
  for (const { x, y } of WINDOWS) assert.ok(x > 0 && x < 1800 && y > 420 && y < 730);
});

test("adding a memory prefers a nearby vacancy and never displaces a full window", () => {
  const occupied = new Map(STORIES.map(memory => [memory.slot, memory]));
  while (occupied.size < SLOT_COUNT) {
    const slot = nearestVacancy(occupied, 900);
    assert.notEqual(slot, null);
    assert.ok(!occupied.has(slot!));
    occupied.set(slot!, { ...STORIES[0], slot: slot! });
  }
  assert.equal(nearestVacancy(occupied, 900), null);
  occupied.delete(2);
  assert.equal(nearestVacancy(occupied, 1700), 2);
});

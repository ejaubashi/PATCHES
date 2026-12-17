import assert from "node:assert/strict";
import { test } from "node:test";

import { HORIZON, journey, projectBoat, VOYAGE_MS } from "../src/domain/ocean.ts";

test("the storm settles before the boat opens and the light changes", () => {
  assert.deepEqual(journey(-1), journey(0));
  assert.deepEqual(journey(2), journey(1));
  assert.equal(journey(0).storm, 0);
  assert.equal(journey(.43).storm, 1);
  assert.equal(journey(.57).storm, 0);
  assert.equal(journey(.57).foam, 0);
  assert.equal(journey(.57).unfold, 0);
  assert.equal(journey(.7).unfold, 1);
  assert.equal(journey(1).scatter, 1);
  assert.equal(journey(1).sunrise, 1);
});

test("camera advances continuously and the boat stays framed throughout the journey", () => {
  for (const [w, h] of [[320, 568], [390, 844], [844, 390], [1440, 900]]) {
    let last = journey(0);
    for (let frame = 0; frame <= 500; frame++) {
      const shot = journey(frame / 500);
      assert.ok(shot.travel >= last.travel && shot.depth >= last.depth && shot.sunrise >= last.sunrise);
      const boat = projectBoat(w, h, frame / 500 * VOYAGE_MS / 1000, shot);
      assert.ok(boat.x > boat.width / 2 && boat.x + boat.width / 2 < w);
      assert.ok(boat.y > h * HORIZON && boat.y < h * .83);
      assert.ok(Math.abs(boat.angle) < .6);
      last = shot;
    }
  }
});

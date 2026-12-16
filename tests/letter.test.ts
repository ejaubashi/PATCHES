import assert from "node:assert/strict";
import { test } from "node:test";

import { decodeLetter, encodeLetter, LETTER_LIMITS, type Letter } from "../src/domain/letter.ts";
import { NOTE_COLOR_IDS } from "../src/domain/palette.ts";

const sample: Letter = { to: "", from: "", message: "Hi!", world: "city", color: "yellow" };

test("v1 links with unnamed sender and recipient remain readable", () => {
  assert.deepEqual(decodeLetter("#v1.WyIiLCIiLCJIaSEiLCJjaXR5IiwieWVsbG93Il0"), sample);
});

test("letter links preserve Unicode, line breaks and URL punctuation in every world and colour", () => {
  for (const world of ["city", "coast", "forest"] as const) {
    for (const color of NOTE_COLOR_IDS) {
      const letter = { to: "李", from: "Zoë", message: "🤍 #?&+/=\nمرحبا", world, color };
      const hash = encodeLetter({ ...letter, to: " 李 ", from: "Zoë ", message: letter.message + " " });
      assert.match(hash, /^#v1\.[A-Za-z0-9_-]+$/);
      assert.deepEqual(decodeLetter(new URL(hash, "https://example.com/PATCHES/letter/").hash), letter);
    }
  }
});

test("field limits follow browser maxlength and reject overflow instead of clipping the message", () => {
  const full = {
    ...sample,
    to: "a".repeat(LETTER_LIMITS.to),
    from: "b".repeat(LETTER_LIMITS.from),
    message: "💌".repeat(LETTER_LIMITS.message / 2),
  };
  assert.deepEqual(decodeLetter(encodeLetter(full)), full);
  for (const key of ["to", "from", "message"] as const) {
    assert.throws(() => encodeLetter({ ...full, [key]: full[key] + "!" }), TypeError);
  }
  assert.throws(() => encodeLetter({ ...sample, message: " \n " }), TypeError);
});

test("malformed or unsupported fragments return null even when their JSON parses", () => {
  for (const hash of ["", "#", "#v1.", "#v1.?", "#v1.a", "#v1._w", "#v1." + "a".repeat(2000), "#v2.YQ"]) {
    assert.equal(decodeLetter(hash), null);
  }
  for (const fields of [
    null, {}, [], ["", "", "Hi!", "city"], [42, "", "Hi!", "city", "pink"],
    ["", "", "  ", "city", "cyan"], ["", "", "x".repeat(181), "city", "green"],
    ["", "", "Hi!", "unknown", "cyan"], ["", "", "Hi!", "forest", "red"],
  ]) {
    assert.equal(decodeLetter("#v1." + Buffer.from(JSON.stringify(fields)).toString("base64url")), null);
  }
});

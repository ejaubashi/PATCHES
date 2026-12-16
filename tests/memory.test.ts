import assert from "node:assert/strict";
import { test } from "node:test";

import {
  decodeMemory, encodeMemory, MEMORY_LIMITS, parseMemories, parseMemory, SLOT_COUNT, type Memory,
} from "../src/domain/memory.ts";
import { NOTE_COLOR_IDS } from "../src/domain/palette.ts";

const sample: Memory = { slot: 0, text: "Hi!", author: "", color: "yellow", date: "2024-02-29" };

test("m1 links preserve the window, anonymous author and leap day", () => {
  assert.deepEqual(decodeMemory("#m1.WzAsIkhpISIsIiIsInllbGxvdyIsIjIwMjQtMDItMjkiXQ"), sample);
});

test("links round-trip Unicode and URL punctuation in every colour", () => {
  for (const color of NOTE_COLOR_IDS) {
    const memory = { ...sample, slot: 86, text: "🤍 #?&+/=\nمرحبا", author: "Zoë 李", color };
    const hash = encodeMemory({ ...memory, text: memory.text + " ", author: " " + memory.author });
    assert.match(hash, /^#m1\.[A-Za-z0-9_-]+$/);
    assert.deepEqual(decodeMemory(new URL(hash, "https://example.com/PATCHES/city/").hash), memory);
  }
});

test("storage keeps only the first valid memory per window in original order", () => {
  const last = { ...sample, slot: SLOT_COUNT - 1 };
  const input = [null, { ...last, text: " " }, last, { ...last, text: "duplicate" }, { ...sample, extra: true }];
  assert.deepEqual(parseMemories(input), [last, sample]);
  assert.deepEqual(parseMemories(sample), []);
});

test("only real calendar dates and integer slots in the city are valid", () => {
  for (const date of ["2024-2-29", "2024-00-01", "2024-04-31", "1900-02-29", "0000-01-01", "2024-01-01T00:00Z", 0]) {
    assert.equal(parseMemory({ ...sample, date }), null);
  }
  for (const slot of [-1, 0.1, 87, NaN, "1"]) {
    assert.equal(parseMemory({ ...sample, slot }), null);
  }
  for (const item of [null, {}, [], { ...sample, text: 0 }, { ...sample, author: false }, { ...sample, color: "red" }]) {
    assert.equal(parseMemory(item), null);
  }
  assert.throws(() => encodeMemory({ ...sample, text: " \n " }), TypeError);
});

test("full-length memories use browser maxlength units and overflow is rejected", () => {
  const memory = { ...sample, text: "💌".repeat(MEMORY_LIMITS.text / 2), author: "A".repeat(MEMORY_LIMITS.author) };
  assert.deepEqual(decodeMemory(encodeMemory(memory)), memory);
  for (const key of ["text", "author"] as const) {
    assert.throws(() => encodeMemory({ ...memory, [key]: memory[key] + "!" }), TypeError);
  }
});

test("invalid encoding, unsupported versions and malformed memory payloads return null", () => {
  for (const hash of ["", "#m1.", "#m1.?", "#m1.a", "#m1._w", "#m1." + "a".repeat(2000), "#m2.YQ", "#v1.YQ"]) {
    assert.equal(decodeMemory(hash), null);
  }
  for (const fields of [
    null, sample, [0, "Hi!", "", "yellow"], [0, " ", "", "yellow", sample.date],
    [0, "Hi!", "", "yellow", "2023-02-29"], [87, "Hi!", "", "yellow", sample.date],
  ]) {
    assert.equal(decodeMemory("#m1." + Buffer.from(JSON.stringify(fields)).toString("base64url")), null);
  }
});

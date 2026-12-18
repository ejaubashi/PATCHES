import assert from "node:assert/strict";
import { test } from "node:test";

import { decodePostcard, encodePostcard, POSTCARD_LIMIT } from "../src/domain/postcard.ts";

test("wordless postcards have no payload and are distinct from the original story", () => {
  assert.equal(encodePostcard(""), "#p87");
  assert.equal(encodePostcard(" \n "), "#p87");
  assert.equal(decodePostcard("#p87"), "");
  assert.equal(decodePostcard("#87"), null);
});

test("only the trimmed message travels, preserving Unicode, punctuation and line breaks", () => {
  const text = "李 🌊\n#?&+/= مرحبا";
  const hash = encodePostcard(" " + text + " ");
  assert.match(hash, /^#p87\.[A-Za-z0-9_-]+$/);
  assert.equal(JSON.parse(Buffer.from(hash.slice(5), "base64url").toString()), text);
  assert.equal(decodePostcard(new URL(hash, "https://example.com/PATCHES/city/").hash), text);
});

test("postcards honor browser maxlength units and reject overflow", () => {
  for (const full of ["💌".repeat(POSTCARD_LIMIT / 2), "\0".repeat(POSTCARD_LIMIT)]) {
    assert.equal(decodePostcard(encodePostcard(full)), full);
    assert.throws(() => encodePostcard(full + "!"), TypeError);
  }
});

test("invalid, truncated and unrelated fragments never open a postcard", () => {
  for (const hash of ["", "#p87.", "#p87.?", "#p87.a", "#p87._w", "#p87." + "a".repeat(1000),
    "#m1.IkEi", "#v1.IkEi", encodePostcard("Hello").slice(0, -1)]) {
    assert.equal(decodePostcard(hash), null);
  }
  for (const item of [null, [], { text: "Hi" }, " ", "a".repeat(POSTCARD_LIMIT + 1)]) {
    assert.equal(decodePostcard("#p87." + Buffer.from(JSON.stringify(item)).toString("base64url")), null);
  }
});

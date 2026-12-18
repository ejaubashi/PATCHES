import assert from "node:assert/strict";
import { test } from "node:test";

import { postOnX, publicScene, type Artwork } from "../src/domain/post.ts";
import { encodeTickets, decodeTickets, SIGNATURE_LIMIT, STATIONS, type Seat } from "../src/domain/tickets.ts";

const departure: Seat = { station: "city", signature: "Zoë & 光 #41" };

test("a guest can complete a journey and return both autographs without changing the invitation", () => {
  const invitation = encodeTickets({ departure });
  const first = decodeTickets(invitation)!;
  assert.deepEqual(first, { departure });
  const arrival: Seat = { station: "coast", signature: "💌 + Sam?" };
  const joined = encodeTickets({ ...first, arrival });
  assert.deepEqual(decodeTickets(new URL(joined, "https://example.com/tickets/").hash), { departure, arrival });
  assert.deepEqual(decodeTickets(invitation), first);
});

test("every pair of different stations is reachable, including unsigned ticket halves", () => {
  for (const from of STATIONS) {
    assert.equal(encodeTickets({ departure: { station: from, signature: " " } }), "#t1." + from);
    for (const to of STATIONS) {
      const ticket = { departure: { station: from, signature: "" }, arrival: { station: to, signature: "旅".repeat(SIGNATURE_LIMIT) } };
      if (from === to) assert.throws(() => encodeTickets(ticket));
      else assert.deepEqual(decodeTickets(encodeTickets(ticket)), ticket);
    }
  }
});

test("malformed tickets, oversized signatures and message data are rejected", () => {
  for (const hash of ["", "#p87", "#t1.park", "#t1.coast.coast", "#t1.city.forest.coast", "#t1.city?b=one",
    "#t1.city?a=1&a=2", "#t1.coast?a=%E2", "#t1.city?text=leak", "#t1.forest?a=" + "X".repeat(19), "#".repeat(999)]) {
    assert.equal(decodeTickets(hash), null, hash);
  }
});

test("public links and X drafts disclose only artwork, even from a signed or personal URL", () => {
  for (const base of ["https://example.com/", "https://example.com/PATCHES/"]) {
    const current = base + "city/?say=secret#t1.coast.city?a=Jane&b=Eli";
    const pairs: [Artwork, string][] = [
      [{ kind: "train", from: "coast", to: "city" }, "tickets/#t1.coast.city"],
      [{ kind: "train", from: "city" }, "tickets/#t1.city"],
      [{ kind: "stamp" }, "stamp/"],
      [{ kind: "letter", world: "forest" }, "letter/?scene=forest"],
    ];
    for (const [art, path] of pairs) {
      const draft = new URL(postOnX(art, current));
      assert.equal(draft.origin, "https://x.com");
      assert.equal(draft.searchParams.get("url"), base + path);
      assert.equal(publicScene(art, current), base + path);
      assert.doesNotMatch(draft.href, /secret|Jane|Eli/);
    }
  }
});

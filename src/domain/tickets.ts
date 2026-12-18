export const STATIONS = ["city", "coast", "forest"] as const;
export type Station = (typeof STATIONS)[number];
export const SIGNATURE_LIMIT = 18;

export type Seat = { station: Station; signature: string };
export type Tickets = { departure: Seat; arrival?: Seat };

function isStation(value: string): value is Station {
  return STATIONS.some(name => name === value);
}

// Keep the two optional autographs out of the route itself. Public versions
// carry only station names, e.g. #t1.coast.forest.
export function encodeTickets({ departure, arrival }: Tickets): string {
  const seats = arrival ? [departure, arrival] : [departure];
  if (arrival?.station === departure.station) throw new TypeError("Choose two different stations");
  const signatures = new URLSearchParams();
  for (const [i, seat] of seats.entries()) {
    if (!isStation(seat.station) || seat.signature.length > SIGNATURE_LIMIT) throw new TypeError("Invalid ticket");
    const name = seat.signature.trim();
    if (name) signatures.set(i ? "b" : "a", name);
  }
  return "#t1." + seats.map(seat => seat.station).join(".") + (signatures.size ? "?" + signatures : "");
}

export function decodeTickets(hash: string): Tickets | null {
  if (hash.length > 420) return null;
  const match = /^#t1\.([a-z]+)(?:\.([a-z]+))?(?:\?(.+))?$/.exec(hash);
  if (!match) return null;
  const [, from, to, suffix] = match;
  if (!isStation(from) || (to && !isStation(to)) || from === to) return null;
  const signatures = new URLSearchParams(suffix);
  const a = signatures.get("a") ?? "", b = signatures.get("b") ?? "";
  if (a.length > SIGNATURE_LIMIT || b.length > SIGNATURE_LIMIT) return null;
  const ticket: Tickets = { departure: { station: from, signature: a } };
  if (isStation(to)) ticket.arrival = { station: to, signature: b };
  // Only accept links the studio can produce. This also excludes duplicate
  // fields, stray parameters and truncated percent escapes.
  return encodeTickets(ticket) === hash ? ticket : null;
}

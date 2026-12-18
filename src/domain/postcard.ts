// UTF-16 code units, matching the postcard editor's maxlength.
export const POSTCARD_LIMIT = 120;
const PREFIX = "#p87";

/** Anyone with the link can read the message. A wordless stamp has no payload. */
export function encodePostcard(message: string): string {
  if (typeof message !== "string" || message.length > POSTCARD_LIMIT) throw new TypeError("Invalid postcard");
  const text = message.trim();
  if (!text) return PREFIX;
  const bytes = new TextEncoder().encode(JSON.stringify(text));
  const data = btoa(String.fromCharCode(...bytes)).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
  return PREFIX + "." + data;
}

/** Empty string means a wordless stamp. Null means an invalid or unrelated fragment. */
export function decodePostcard(hash: string): string | null {
  if (hash === PREFIX) return "";
  // Bound untrusted input before decoding, allowing even fully JSON-escaped text.
  if (hash.length > 1000 || !hash.startsWith(PREFIX + ".")) return null;
  const data = hash.slice(PREFIX.length + 1);
  if (!/^[\w-]+$/.test(data)) return null;
  try {
    const raw = atob(data.replaceAll("-", "+").replaceAll("_", "/"));
    const bytes = Uint8Array.from(raw, char => char.charCodeAt(0));
    const message: unknown = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
    if (typeof message !== "string" || message.length > POSTCARD_LIMIT || !message.trim()) return null;
    return message.trim();
  } catch {
    return null;
  }
}

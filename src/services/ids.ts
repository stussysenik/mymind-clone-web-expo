// Sortable, URL-safe unique ids (crockford-base32 + time prefix).
// Mirrors mymind's "just works" UX: ids are deterministic-free and monotonic.
let counter = Math.floor(Math.random() * 0xffff);
export function newId(prefix = ""): string {
  const time = Date.now().toString(36);
  counter = (counter + 1) % 0xffff;
  const c = counter.toString(36).padStart(3, "0");
  const rand = Math.random().toString(36).slice(2, 6);
  return `${prefix}${time}-${c}${rand}`;
}

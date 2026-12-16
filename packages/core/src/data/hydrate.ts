/** Marks a string that the build replaced with its index in the shared string table (see `tsup.dedupe.ts`). */
// A printable prefix avoids an escaped control character in every encoded reference.
export const MARK = "^";
export const TABLE_INDEX_RADIX = 36;

/**
 * Restores the strings the build moved into a shared table: every string value that starts with `MARK` is the index
 * of the original. Works in place on freshly parsed JSON and returns it.
 */
export function hydrate<T>(data: T, table: readonly string[]): T {
  const walk = (node: unknown): unknown => {
    if (typeof node === "string") {
      return node.startsWith(MARK) ? table[Number.parseInt(node.slice(1), TABLE_INDEX_RADIX)] : node;
    }
    if (Array.isArray(node)) {
      for (let i = 0; i < node.length; i++) {
        node[i] = walk(node[i]);
      }
    } else if (node && typeof node === "object") {
      const o = node as Record<string, unknown>;
      for (const k in o) {
        o[k] = walk(o[k]);
      }
    }
    return node;
  };
  return walk(data) as T;
}

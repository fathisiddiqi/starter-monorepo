/**
 * RFC 4122 v4 UUID generator (no native dependency).
 *
 * Uses `Math.random`, which is sufficient for local on-device row uniqueness
 * (collisions are negligible at local app data volumes) and works identically
 * in the React Native runtime and in Node test runs.
 */
export function randomUUID(): string {
  const hex = "0123456789abcdef";
  let uuid = "";

  for (let index = 0; index < 36; index += 1) {
    if (index === 8 || index === 13 || index === 18 || index === 23) {
      uuid += "-";
    } else if (index === 14) {
      uuid += "4";
    } else if (index === 19) {
      uuid += hex[(Math.random() * 4) | 8];
    } else {
      uuid += hex[(Math.random() * 16) | 0];
    }
  }

  return uuid;
}

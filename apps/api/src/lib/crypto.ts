import { createHash, randomBytes } from "node:crypto";

export const generateSecureToken = (length: number): string => {
  return randomBytes(length).toString("hex");
};

// Session and reset tokens are stored only as this hash, so a database leak
// does not leak usable tokens.
export const hashToken = (token: string): string =>
  createHash("sha256").update(token).digest("hex");

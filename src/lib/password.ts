import { randomBytes } from "node:crypto";

/** URL-safe random password for admin-invited users. */
export function generateTempPassword(): string {
  return randomBytes(16).toString("base64url");
}

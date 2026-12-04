import { createHash } from "node:crypto";

// Refresh tokens are stored only as a SHA-256 digest so a leaked database
// cannot be replayed into a live refresh token.
export const hashToken = (token) =>
    createHash("sha256").update(token).digest("hex");

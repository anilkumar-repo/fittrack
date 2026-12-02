/** Shown at the bottom of Settings; a test keeps it equal to package.json. */
export const APP_VERSION = "0.1.0";

/**
 * Who runs RozFit. The owner must fill in all three before Privacy and Terms may be shown to the public (and have them
 * checked by a lawyer). While one is empty, the live site says they are being prepared; only a local dev run shows the drafts.
 */
export const OWNER = { name: "", country: "", email: "" };
export const legalReady = Boolean(OWNER.name && OWNER.country && OWNER.email);

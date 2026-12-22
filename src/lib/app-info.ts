/** Shown at the bottom of Settings; a test keeps it equal to package.json. */
export const APP_VERSION = "0.1.0";

/**
 * Who runs RozFit. The owner must fill in all three before Privacy and Terms may be shown to the public (and have them
 * checked by a lawyer). While one is empty, the live site says they are being prepared; only a local dev run shows the drafts.
 */
export const OWNER = { name: "", country: "", email: "" };
export const legalReady = Boolean(OWNER.name && OWNER.country && OWNER.email);

/**
 * Google's app reviewers can't open our emails, so their one account signs in with a password (Supabase checks it).
 * Empty = off. The account is made in the Supabase dashboard; its password goes only into the Play Console, never here.
 */
export const REVIEWER_EMAIL = "";
export const isReviewer = (email: string, reviewer: string = REVIEWER_EMAIL) => Boolean(reviewer) && email.trim().toLowerCase() === reviewer.trim().toLowerCase();

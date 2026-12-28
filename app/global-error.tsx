"use client";

import AppError from "./error";
import "./globals.css";

/** The whole app failed to draw, layout included: the same message, in a page of its own. */
export default function GlobalError(props: { error: unknown; retry: () => void }) {
  return <html lang="en"><body style={{ fontFamily: "system-ui, sans-serif" }}><AppError {...props} /></body></html>;
}

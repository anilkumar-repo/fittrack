import { reportError } from "@/lib/error-report";

// Errors no page caught. The error pages (app/error.tsx, app/global-error.tsx) report the ones they show.
window.addEventListener("error", (event) => reportError(event.error));
window.addEventListener("unhandledrejection", (event) => reportError(event.reason));

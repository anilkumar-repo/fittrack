"use client";

import { useCallback, useEffect, useRef, useTransition } from "react";
import { useRouter } from "next/navigation";

/** No page after this long: load it the plain way (a connection that died while the app was in the background). */
const GIVE_UP_MS = 6000;

/**
 * For a button (not a link) that opens a page. The page is fetched in advance, again whenever the app comes back to the
 * screen, so the first tap opens it. `opening` is true while it loads: show it, and further taps do nothing. Without
 * this every extra tap started the download again (bug fixed 2026-12-03).
 */
export function useOpenPage(path: string): [open: (query?: string) => void, opening: boolean] {
  const router = useRouter();
  const [opening, start] = useTransition();
  const timer = useRef(0);
  useEffect(() => {
    const fetchAhead = () => { if (document.visibilityState === "visible") router.prefetch(path); };
    fetchAhead();
    document.addEventListener("visibilitychange", fetchAhead);
    return () => { document.removeEventListener("visibilitychange", fetchAhead); window.clearTimeout(timer.current); };
  }, [router, path]);
  const open = useCallback((query = "") => {
    if (opening) return;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => window.location.assign(path + query), GIVE_UP_MS);
    start(() => router.push(path + query));
  }, [opening, path, router]);
  return [open, opening];
}

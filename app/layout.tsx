import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { ServiceWorkerRegistration } from "@/components/app/service-worker-registration";
import "./globals.css";

// The app's own fonts (free, SIL Open Font License, texts in ./fonts). Served by us, never from Google.
const figtree = localFont({ src: "./fonts/figtree-latin.woff2", weight: "300 900", display: "swap", variable: "--font-figtree" });
// Accented letters in names (ā, ś, ₹). Only downloaded when a page shows one.
const figtreeExt = localFont({
  src: "./fonts/figtree-latin-ext.woff2", weight: "300 900", display: "swap", variable: "--font-figtree-ext", preload: false, adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF" }],
});
// Handwriting on the workout-done notebook.
const caveatBrush = localFont({ src: "./fonts/caveat-brush-latin.woff2", weight: "400", display: "swap", variable: "--font-hand", preload: false, adjustFontFallback: false });

export const metadata: Metadata = {
  title: "RozFit · Small steps, every day",
  description: "A simple, rule-based workout planner for steady beginner progress.",
  applicationName: "RozFit",
  appleWebApp: { capable: true, title: "RozFit", statusBarStyle: "default" },
  // The browser tab shows the simple "R" logo (Rozi's fur is lost at 16–32 px); home screens get Rozi's face.
  icons: {
    icon: [{ url: "/icons/favicon-32.png", sizes: "32x32", type: "image/png" }, { url: "/icons/logo-r-180.png", sizes: "180x180", type: "image/png" }],
    apple: "/icons/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // Behave like an installed app: no pinch or double-tap zoom. Zoom was allowed for one day (2026-12-28); the owner chose the lock.
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#0b0f12",
};

const APP_FEEL_SCRIPT = `try{var s=window.matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;if(s){document.documentElement.classList.add("standalone");document.addEventListener("gesturestart",function(e){e.preventDefault()},{passive:false});document.addEventListener("touchmove",function(e){if(e.touches&&e.touches.length>1)e.preventDefault()},{passive:false})}}catch(e){}`;

// iOS can't switch a Home Screen web app's icon with the system appearance: it copies the icon once, when the app is
// added. So the page offers the icon that matches the phone right now — dark Rozi when the phone is in dark mode —
// and iOS keeps whichever one is current at "Add to Home Screen". (Native-only: dark/tinted icons that change later.)
const ICON_SCRIPT = `try{var q=matchMedia("(prefers-color-scheme: dark)");var f=function(){var l=document.querySelector('link[rel="apple-touch-icon"]');if(l)l.href=q.matches?"/icons/apple-touch-icon-dark.png":"/icons/apple-touch-icon.png"};if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",f);else f();q.addEventListener("change",f)}catch(e){}`;

const THEME_SCRIPT = `try{var t=localStorage.getItem("fittrack-theme");if(t===null||t==="dark"||(t==="auto"&&matchMedia("(prefers-color-scheme: dark)").matches)){document.documentElement.dataset.theme="dark";var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute("content","#0b0f12")}}catch(e){}`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${figtree.variable} ${figtreeExt.variable} ${caveatBrush.variable}`} suppressHydrationWarning>
      <head>
        {/* Applies the saved theme before the first paint, so the page never flashes the other theme. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        {/* In the installed Home Screen app, block pinch zoom so it feels like a native app. */}
        <script dangerouslySetInnerHTML={{ __html: APP_FEEL_SCRIPT }} />
      </head>
      <body>{children}<ServiceWorkerRegistration /><script dangerouslySetInnerHTML={{ __html: ICON_SCRIPT }} /></body>
    </html>
  );
}

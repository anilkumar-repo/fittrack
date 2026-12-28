// RozFit offline cache. It keeps the app's own pages and files so the app still opens with a weak
// or missing connection. It never touches requests to other sites (such as the Supabase database).
// v7 (2026-12-28): every tab opens offline with its own page, files and main pictures; a page that isn't saved shows
// offline.html instead of Home.
const CACHE = "rozfit-v7";
const OFFLINE_PAGE = "/offline.html";
const PAGES = [
  "/", "/today", "/library", "/yoga", "/progress", "/friends", "/profile", "/settings", "/sign-in",
  "/rozi", "/streak", "/recovery", "/report", "/routines", "/mobility", "/chats",
];
/** The pictures those pages open with (about 1.5 MB, checked in rozi.test.ts); the rest are kept the first time they are seen. */
const PICTURES = [
  "/rozi/base.webp", "/rozi/hello.webp", "/rozi/cheer.webp", "/rozi/morning.webp", "/rozi/afternoon.webp",
  "/rozi/evening.webp", "/rozi/night.webp", "/rozi/v2/train-morning.webp", "/rozi/v2/train-afternoon.webp",
  "/rozi/v2/train-evening.webp", "/rozi/v2/rest-morning.webp", "/rozi/v2/rest-afternoon.webp",
  "/rozi/v2/rest-evening.webp", "/rozi/v2/done-day.webp", "/rozi/v2/done-night.webp", "/rozi/v2/trophy.webp",
  "/rozi/workout.webp", "/rozi/rest.webp", "/rozi/chat-hello.webp", "/rozi/point.webp", "/rozi/stretch.webp",
  "/rozi/full-body.webp", "/rozi/upper-body.webp", "/rozi/lower-body.webp", "/rozi/mobility.webp", "/rozi/water.webp",
  "/rozi/streak-risk.webp", "/rozi/report-card.webp", "/rozi/yoga-tree.webp", "/rozi/yoga-breathe-in.webp",
  "/rozi/yoga-done.webp", "/rozi/yoga-challenge.webp", "/rozi/yoga-bedtime.webp", "/rozi/faces/v1/happy.webp",
  "/icons/logo-r.webp",
];

/** Saves a page and the code and style files it needs, so it also opens when it was never visited. */
async function savePage(cache, page) {
  const response = await fetch(page, { cache: "no-cache" });
  if (!isCacheable(response)) return;
  const html = await response.clone().text();
  const files = [...new Set(html.match(/\/_next\/static\/[^"'\\\s)<>]+/g) || [])];
  await Promise.all(files.map(async (file) => { if (!(await cache.match(file))) await cache.add(file); }));
  await cache.put(page, response);
}

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll([OFFLINE_PAGE, "/rozi/care.webp"]);
    // Pages share most files: the first one brings them, the others only add their own.
    for (const page of PAGES) await savePage(cache, page).catch(() => undefined);
    if (!self.navigator.connection?.saveData) await Promise.allSettled(PICTURES.map((picture) => cache.add(picture)));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((names) => Promise.all(names.filter((name) => name !== CACHE).map((name) => caches.delete(name))))
      .then(() => self.clients.claim()),
  );
});

function isCacheable(response) {
  return response && response.ok && response.type === "basic";
}

async function networkFirst(request, fallbackUrl) {
  const cache = await caches.open(CACHE);
  try {
    const response = await fetch(request);
    if (isCacheable(response)) cache.put(request, response.clone());
    return response;
  } catch (error) {
    const cached = await cache.match(request, { ignoreSearch: request.mode === "navigate" });
    if (cached) return cached;
    if (fallbackUrl) {
      const fallback = await cache.match(fallbackUrl);
      if (fallback) return fallback;
    }
    throw error;
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;
  try {
    const response = await fetch(request);
    if (isCacheable(response)) cache.put(request, response.clone());
    return response;
  } catch (error) {
    // A resized picture this phone hasn't seen: the original does the job offline.
    const original = new URL(request.url).searchParams.get("url");
    const saved = original && await cache.match(original);
    if (saved) return saved;
    throw error;
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  // Sign-in must always reach the server.
  if (url.pathname.startsWith("/auth/")) return;
  // Exercise videos: Safari asks for byte ranges (206), which can't be cached; let the browser fetch them itself.
  // Their still pictures (.jpg) are kept once seen.
  if ((url.pathname.startsWith("/exercises/") && !url.pathname.endsWith(".jpg")) || request.headers.has("range")) return;

  // Page data for in-app navigation (React Server Components) belongs to one build only. Never cache it, so an
  // older build's data can't be mixed into a newer app (that showed the old Rozi chat).
  if (request.headers.get("RSC") === "1" || url.searchParams.has("_rsc")) return;

  if (request.mode === "navigate") {
    event.respondWith(networkFirst(request, OFFLINE_PAGE));
    return;
  }
  // Build files have unique names; pictures and resized images change rarely. Serve them from the phone first.
  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/_next/image") || url.pathname.startsWith("/icons/")
    || ["/rozi/", "/figures/", "/yoga/", "/stretches/", "/exercises/"].some((folder) => url.pathname.startsWith(folder))) {
    event.respondWith(cacheFirst(request));
    return;
  }
  event.respondWith(networkFirst(request));
});

// Notifications sent by the RozFit server: morning motivation, evening log reminder, friend nudges.
self.addEventListener("push", (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch { data = { body: event.data ? event.data.text() : "" }; }
  const title = data.title || "RozFit";
  event.waitUntil(self.registration.showNotification(title, {
    body: data.body || "",
    icon: "/icons/icon-192.png",
    badge: "/icons/favicon-32.png",
    tag: data.tag || "rozfit",
    data: { url: typeof data.url === "string" && data.url.startsWith("/") ? data.url : "/" },
  }));
});

// Tapping a notification opens (or focuses) the app on the right page.
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || "/", self.location.origin).href;
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const client of windows) {
      if (new URL(client.url).origin === self.location.origin) {
        await client.focus();
        if ("navigate" in client) await client.navigate(target).catch(() => undefined);
        return;
      }
    }
    await self.clients.openWindow(target);
  })());
});
